import type { Application, DiscoveryRun } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import type { CreateApplicationInput } from "../schemas/application.schema.js";
import { ApiError } from "../utils/apiError.js";
import { validateSafeNavigationUrl } from "../utils/urlSecurity.js";
import { enqueueDiscoveryForApplication } from "./discoveryOrchestrator.service.js";

export type ApplicationWithLatestRun = Application & {
  discoveryRuns: DiscoveryRun[];
};

export async function createApplication(
  input: CreateApplicationInput
): Promise<ApplicationWithLatestRun> {
  // Enforce DNS-level SSRF checks in addition to schema URL validation.
  const safeUrl = await validateSafeNavigationUrl(input.url, {
    requireDnsResolution: false,
  });

  const application = await prisma.application.create({
    data: {
      name: input.name,
      url: safeUrl.toString(),
    },
  });

  const initialRun = await enqueueDiscoveryForApplication(
    application.id,
    application.url
  );

  return {
    ...application,
    discoveryRuns: [initialRun],
  };
}

export async function listApplications(): Promise<ApplicationWithLatestRun[]> {
  return prisma.application.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      discoveryRuns: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });
}

export async function getApplicationById(id: string) {
  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      discoveryRuns: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          pages: {
            orderBy: [{ depth: "asc" }, { createdAt: "asc" }],
          },
        },
      },
    },
  });

  if (!application) {
    throw new ApiError(404, "Application not found", "NOT_FOUND");
  }

  return application;
}

export async function triggerApplicationDiscovery(
  id: string
): Promise<{ run: DiscoveryRun; alreadyActive: boolean }> {
  const application = await prisma.application.findUnique({
    where: { id },
    include: {
      discoveryRuns: {
        where: { status: { in: ["PENDING", "RUNNING"] } },
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  if (!application) {
    throw new ApiError(404, "Application not found", "NOT_FOUND");
  }

  const activeRun = application.discoveryRuns[0];
  if (activeRun) {
    return { run: activeRun, alreadyActive: true };
  }

  const run = await enqueueDiscoveryForApplication(
    application.id,
    application.url
  );
  return { run, alreadyActive: false };
}
