/**
 * Normalizes a candidate URL against an optional base URL, stripping hash
 * fragments and rejecting non-HTTP(S) schemes.
 */
export function normalizeCrawlUrl(
  rawUrl: string,
  baseUrl?: string
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let parsed: URL;
  try {
    parsed = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  parsed.hash = "";

  // Normalize trailing slash on non-root paths to avoid duplicate visits
  if (parsed.pathname.length > 1 && parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }

  return parsed.toString();
}

export function isSameOrigin(candidateUrl: string, allowedOrigin: string): boolean {
  try {
    return new URL(candidateUrl).origin === allowedOrigin;
  } catch {
    return false;
  }
}

export function buildScreenshotFilename(index: number, pageUrl: string): string {
  let slug = "page";
  try {
    const parsed = new URL(pageUrl);
    const rawSlug = `${parsed.pathname}${parsed.search}`
      .replace(/^\/+/, "")
      .replace(/[^a-zA-Z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48);
    if (rawSlug) slug = rawSlug;
  } catch {
    // Keep default slug
  }

  return `${String(index).padStart(2, "0")}-${slug}.png`;
}
