import fs from "node:fs/promises";
import path from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import {
  assertSafeDnsResolution,
  parseAndValidateUrlString,
  validateSafeNavigationUrl,
} from "../../utils/urlSecurity.js";
import type {
  DiscoveredAccessibility,
  DiscoveredButton,
  DiscoveredForm,
  DiscoveredPageResult,
  DiscoveryPageError,
  DiscoveryResult,
  PageClassification,
  RunDiscoveryOptions,
  SkippedResource,
} from "./discovery.types.js";
import {
  buildScreenshotFilename,
  isSameOrigin,
  normalizeCrawlUrl,
} from "./discovery.utils.js";

const DEFAULT_MAX_PAGES = 20;
const DEFAULT_MAX_DEPTH = 3;
const DEFAULT_NAV_TIMEOUT_MS = 15_000;

interface CrawlQueueItem {
  url: string;
  depth: number;
}

interface ExtractedDomPayload {
  title: string;
  rawLinks: string[];
  buttons: DiscoveredButton[];
  forms: DiscoveredForm[];
  accessibility: DiscoveredAccessibility;
}

function isHtmlContentType(contentType: string | null): boolean {
  if (!contentType) return false;
  return /\btext\/html\b/i.test(contentType);
}

function deriveResourceType(contentType: string | null): string {
  if (!contentType) return "unknown";
  return contentType.split(";")[0].trim().toLowerCase() || "unknown";
}

/**
 * Validates every outgoing browser request (documents, redirects, subresources)
 * against SSRF rules. Fails closed if validation cannot be completed.
 */
async function validateBrowserRequest(
  requestUrl: string,
  isNavigation: boolean,
  allowedOrigin: string,
  dnsCache: Map<string, Promise<void>>
): Promise<boolean> {
  try {
    const parsed = parseAndValidateUrlString(requestUrl);

    // Prevent top-level / frame navigations from leaving the target origin
    if (isNavigation && parsed.origin !== allowedOrigin) {
      return false;
    }

    let check = dnsCache.get(parsed.hostname);
    if (!check) {
      check = assertSafeDnsResolution(parsed.hostname, true).then(() => undefined);
      dnsCache.set(parsed.hostname, check);
    }

    await check;
    return true;
  } catch {
    return false;
  }
}

// Executed as a plain string inside the browser context so esbuild/tsx
// keepNames helpers (e.g. __name) are never injected into page.evaluate.
const EXTRACT_PAGE_DOM_SCRIPT = `(() => {
  const doc = document;
  const title = typeof doc.title === "string" ? doc.title.trim() : "";

  const rawLinks = [];
  for (const anchor of doc.querySelectorAll("a[href]")) {
    const href = anchor.getAttribute("href");
    if (href) rawLinks.push(href);
  }

  const buttons = [];
  for (const btn of doc.querySelectorAll(
    'button, [role="button"], input[type="button"], input[type="submit"], input[type="reset"]'
  )) {
    const tag = String(btn.tagName || "").toLowerCase();
    const rawText =
      tag === "input"
        ? btn.getAttribute("value") || ""
        : btn.innerText || btn.textContent || "";
    buttons.push({
      text: String(rawText).replace(/\\s+/g, " ").trim(),
      type: btn.getAttribute("type"),
      disabled: Boolean(btn.disabled || btn.getAttribute("aria-disabled") === "true"),
      ariaLabel: btn.getAttribute("aria-label"),
    });
  }

  function getLabelText(el) {
    const id = el.getAttribute("id");
    if (id) {
      const labelEl = doc.querySelector('label[for="' + id.replace(/"/g, '\\\\"') + '"]');
      if (labelEl) {
        const text = String(labelEl.innerText || labelEl.textContent || "")
          .replace(/\\s+/g, " ")
          .trim();
        if (text) return text;
      }
    }
    if (typeof el.closest === "function") {
      const wrappingLabel = el.closest("label");
      if (wrappingLabel) {
        const text = String(wrappingLabel.innerText || wrappingLabel.textContent || "")
          .replace(/\\s+/g, " ")
          .trim();
        if (text) return text;
      }
    }
    return null;
  }

  const forms = [];
  for (const form of doc.querySelectorAll("form")) {
    const fields = [];
    for (const field of form.querySelectorAll("input, select, textarea")) {
      const tag = String(field.tagName || "").toLowerCase();
      fields.push({
        tag,
        type: field.getAttribute("type"),
        name: field.getAttribute("name"),
        id: field.getAttribute("id"),
        placeholder: field.getAttribute("placeholder"),
        label: getLabelText(field),
        ariaLabel: field.getAttribute("aria-label"),
        required: Boolean(field.required || field.hasAttribute("required")),
      });
    }

    forms.push({
      id: form.getAttribute("id"),
      action: form.getAttribute("action"),
      method: String(form.getAttribute("method") || "GET").toUpperCase(),
      fields,
    });
  }

  const lang = doc.documentElement ? doc.documentElement.getAttribute("lang") : null;
  const h1Count = doc.querySelectorAll("h1").length;
  const hasMainLandmark = Boolean(doc.querySelector('main, [role="main"]'));

  let imagesWithoutAlt = 0;
  for (const img of doc.querySelectorAll("img")) {
    if (!img.hasAttribute("alt")) {
      imagesWithoutAlt++;
    }
  }

  let inputsWithoutLabel = 0;
  for (const input of doc.querySelectorAll(
    'input:not([type="hidden"]):not([type="submit"]):not([type="button"]):not([type="reset"]), select, textarea'
  )) {
    const hasAria =
      Boolean(input.getAttribute("aria-label")) ||
      Boolean(input.getAttribute("aria-labelledby"));
    if (!hasAria && !getLabelText(input)) {
      inputsWithoutLabel++;
    }
  }

  return {
    title,
    rawLinks,
    buttons,
    forms,
    accessibility: {
      hasTitle: title.length > 0,
      hasLangAttribute: Boolean(lang && lang.trim().length > 0),
      lang,
      hasMainLandmark,
      h1Count,
      imagesWithoutAlt,
      inputsWithoutLabel,
    },
  };
})()`;

async function extractPageDom(page: Page): Promise<ExtractedDomPayload> {
  return page.evaluate(EXTRACT_PAGE_DOM_SCRIPT) as Promise<ExtractedDomPayload>;
}

/**
 * Standalone Playwright discovery crawler. Validates initial URL, DNS,
 * redirects, and every outgoing browser request before returning structured
 * page evidence.
 */
export async function runDiscovery(
  url: string,
  options: RunDiscoveryOptions = {}
): Promise<DiscoveryResult> {
  const maxPages = Math.min(Math.max(options.maxPages ?? DEFAULT_MAX_PAGES, 1), DEFAULT_MAX_PAGES);
  const maxDepth = Math.min(Math.max(options.maxDepth ?? DEFAULT_MAX_DEPTH, 0), DEFAULT_MAX_DEPTH);
  const navigationTimeoutMs = options.navigationTimeoutMs ?? DEFAULT_NAV_TIMEOUT_MS;

  const startedAt = new Date().toISOString();

  // Validate initial URL with strict DNS resolution and redirect hop checks
  const safeInitialUrl = await validateSafeNavigationUrl(url, {
    requireDnsResolution: true,
    verifyRedirects: true,
    timeoutMs: 8000,
  });

  const normalizedStartUrl = normalizeCrawlUrl(safeInitialUrl.toString());
  if (!normalizedStartUrl) {
    throw new Error("Failed to normalize initial URL");
  }

  const allowedOrigin = safeInitialUrl.origin;
  const runSlug = new Date().toISOString().replace(/[:.]/g, "-");
  const screenshotDir =
    options.screenshotDir ??
    path.resolve(process.cwd(), "screenshots", `discovery-${runSlug}`);

  await fs.mkdir(screenshotDir, { recursive: true });

  const pages: DiscoveredPageResult[] = [];
  const skippedResources: SkippedResource[] = [];
  const errors: DiscoveryPageError[] = [];
  const visited = new Set<string>();
  const queue: CrawlQueueItem[] = [{ url: normalizedStartUrl, depth: 0 }];
  const dnsCache = new Map<string, Promise<void>>();
  let blockedRequestsCount = 0;

  let browser: Browser | null = null;
  let context: BrowserContext | null = null;

  try {
    browser = await chromium.launch({
      headless: true,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
    });

    context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      ignoreHTTPSErrors: false,
      javaScriptEnabled: true,
    });

    context.setDefaultTimeout(navigationTimeoutMs);
    context.setDefaultNavigationTimeout(navigationTimeoutMs);

    await context.route("**/*", async (route) => {
      const request = route.request();
      const allowed = await validateBrowserRequest(
        request.url(),
        request.isNavigationRequest(),
        allowedOrigin,
        dnsCache
      );

      if (!allowed) {
        blockedRequestsCount++;
        await route.abort("blockedbyclient");
        return;
      }

      await route.continue();
    });

    while (queue.length > 0 && pages.length < maxPages) {
      const current = queue.shift()!;
      if (visited.has(current.url) || current.depth > maxDepth) {
        continue;
      }
      visited.add(current.url);

      let page: Page | null = null;
      const pageStartMs = Date.now();
      let downloadTriggered = false;

      try {
        page = await context.newPage();
        page.on("download", (download) => {
          downloadTriggered = true;
          void download.cancel().catch(() => undefined);
        });

        const response = await page.goto(current.url, {
          waitUntil: "domcontentloaded",
          timeout: navigationTimeoutMs,
        });

        if (downloadTriggered) {
          skippedResources.push({
            url: current.url,
            contentType: response?.headers()["content-type"] ?? null,
            resourceType: "download",
            reason: "Navigation triggered a file download",
          });
          continue;
        }

        const finalUrl = normalizeCrawlUrl(page.url());
        if (!finalUrl || !isSameOrigin(finalUrl, allowedOrigin)) {
          errors.push({
            url: current.url,
            depth: current.depth,
            error: "Navigation resolved outside the allowed origin",
          });
          continue;
        }

        const contentType = response?.headers()["content-type"] ?? null;
        if (!isHtmlContentType(contentType)) {
          skippedResources.push({
            url: finalUrl,
            contentType,
            resourceType: deriveResourceType(contentType),
            reason: contentType
              ? "Non-HTML Content-Type"
              : "Missing Content-Type header",
          });
          continue;
        }

        await page
          .waitForLoadState("networkidle", { timeout: 3000 })
          .catch(() => undefined);

        const dom = await extractPageDom(page);

        const internalLinksSet = new Set<string>();
        for (const rawLink of dom.rawLinks) {
          const normalizedLink = normalizeCrawlUrl(rawLink, finalUrl);
          if (normalizedLink && isSameOrigin(normalizedLink, allowedOrigin)) {
            internalLinksSet.add(normalizedLink);
          }
        }
        const internalLinks = Array.from(internalLinksSet);

        const screenshotFile = buildScreenshotFilename(pages.length + 1, finalUrl);
        const screenshotPath = path.join(screenshotDir, screenshotFile);
        await page.screenshot({ path: screenshotPath, fullPage: false });

        const statusCode = response ? response.status() : null;
        const classification: PageClassification =
          statusCode !== null && statusCode >= 400 ? "BROKEN_LINK" : "PAGE";

        const pageResult: DiscoveredPageResult = {
          url: finalUrl,
          title: dom.title,
          depth: current.depth,
          statusCode,
          classification,
          internalLinks,
          buttons: dom.buttons,
          forms: dom.forms,
          accessibility: dom.accessibility,
          screenshotPath,
          loadDurationMs: Date.now() - pageStartMs,
        };

        pages.push(pageResult);

        if (options.onPageDiscovered) {
          await options.onPageDiscovered(pageResult, pages.length);
        }

        if (current.depth < maxDepth) {
          for (const nextUrl of internalLinks) {
            if (!visited.has(nextUrl)) {
              queue.push({ url: nextUrl, depth: current.depth + 1 });
            }
          }
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to inspect page";
        if (downloadTriggered || message.includes("Download is starting")) {
          skippedResources.push({
            url: current.url,
            contentType: null,
            resourceType: "download",
            reason: "Navigation triggered a file download",
          });
        } else {
          errors.push({
            url: current.url,
            depth: current.depth,
            error: message,
          });
        }
      } finally {
        if (page) {
          await page.close().catch(() => undefined);
        }
      }
    }
  } finally {
    if (context) {
      await context.close().catch(() => undefined);
    }
    if (browser) {
      await browser.close().catch(() => undefined);
    }
  }

  return {
    targetUrl: normalizedStartUrl,
    normalizedOrigin: allowedOrigin,
    startedAt,
    completedAt: new Date().toISOString(),
    pagesVisited: pages.length,
    maxPages,
    maxDepth,
    blockedRequestsCount,
    pages,
    skippedResources,
    errors,
  };
}
