import path from "node:path";
import type { DiscoveryRun, Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import { runDiscovery } from "../modules/discovery/discovery.service.js";
import type { DiscoveredPageResult } from "../modules/discovery/discovery.types.js";

function toRelativeScreenshotPath(absolutePath: string | null): string | null {
  if (!absolutePath) return null;
  const relative = path.relative(process.cwd(), absolutePath);
  return relative.replace(/\\/g, "/");
}

function toJsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

async function persistDiscoveredPage(
  discoveryRunId: string,
  page: DiscoveredPageResult,
  pagesCount: number
): Promise<void> {
  const metadata = toJsonValue({
    statusCode: page.statusCode,
    classification: page.classification,
    internalLinks: page.internalLinks,
    buttons: page.buttons,
    forms: page.forms,
    accessibility: page.accessibility,
    loadDurationMs: page.loadDurationMs,
  });

  await prisma.$transaction([
    prisma.discoveredPage.create({
      data: {
        discoveryRunId,
        url: page.url,
        title: page.title || null,
        pageType: page.classification,
        depth: page.depth,
        metadata,
        screenshotPath: toRelativeScreenshotPath(page.screenshotPath),
      },
    }),
    prisma.discoveryRun.update({
      where: { id: discoveryRunId },
      data: { pagesCount },
    }),
  ]);
}

export async function executeDiscoveryRun(
  discoveryRunId: string,
  targetUrl: string
): Promise<void> {
  try {
    await prisma.discoveryRun.update({
      where: { id: discoveryRunId },
      data: {
        status: "RUNNING",
        startedAt: new Date(),
      },
    });

    const result = await runDiscovery(targetUrl, {
      onPageDiscovered: async (page, pagesCount) => {
        await persistDiscoveredPage(discoveryRunId, page, pagesCount);
      },
    });

    const brokenPagesCount = result.pages.filter(
      (page) => page.classification === "BROKEN_LINK"
    ).length;

    const summary = toJsonValue({
      targetUrl: result.targetUrl,
      normalizedOrigin: result.normalizedOrigin,
      blockedRequestsCount: result.blockedRequestsCount,
      brokenPagesCount,
      skippedResources: result.skippedResources,
      errors: result.errors,
    });

    await prisma.discoveryRun.update({
      where: { id: discoveryRunId },
      data: {
        status: "COMPLETED",
        completedAt: new Date(),
        pagesCount: result.pagesVisited,
        summary,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Fatal discovery failure";
    console.error(
      `[DiscoveryRun ${discoveryRunId}] failed:`,
      message
    );

    await prisma.discoveryRun
      .update({
        where: { id: discoveryRunId },
        data: {
          status: "FAILED",
          completedAt: new Date(),
          errorMessage: message,
        },
      })
      .catch((updateErr) => {
        console.error(
          `[DiscoveryRun ${discoveryRunId}] failed to persist FAILED status:`,
          updateErr
        );
      });
  }
}

export async function enqueueDiscoveryForApplication(
  applicationId: string,
  targetUrl: string
): Promise<DiscoveryRun> {
  const run = await prisma.discoveryRun.create({
    data: {
      applicationId,
      status: "PENDING",
    },
  });

  // Schedule execution asynchronously so HTTP registration returns immediately.
  setImmediate(() => {
    void executeDiscoveryRun(run.id, targetUrl);
  });

  return run;
}
