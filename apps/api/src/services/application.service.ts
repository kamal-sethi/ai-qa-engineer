import type { Application } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import type { CreateApplicationInput } from "../schemas/application.schema.js";
import { validateSafeNavigationUrl } from "../utils/urlSecurity.js";

export async function createApplication(
  input: CreateApplicationInput
): Promise<Application> {
  // Enforce DNS-level SSRF checks in addition to schema URL validation.
  // requireDnsResolution is false here so staging URLs without public DNS
  // can still be registered, while any host resolving to private/internal IPs
  // is strictly rejected.
  const safeUrl = await validateSafeNavigationUrl(input.url, {
    requireDnsResolution: false,
  });

  return prisma.application.create({
    data: {
      name: input.name,
      url: safeUrl.toString(),
    },
  });
}

export async function listApplications(): Promise<Application[]> {
  return prisma.application.findMany({
    orderBy: { createdAt: "desc" },
  });
}
