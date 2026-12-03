import { randomUUID } from "node:crypto";
import type { CreateApplicationInput } from "../schemas/application.schema.js";
import { validateSafeNavigationUrl } from "../utils/urlSecurity.js";

export interface ApplicationMockRecord {
  id: string;
  name: string;
  url: string;
  status: "pending_validation";
  persisted: false;
  createdAt: string;
}

export async function createApplicationMock(
  input: CreateApplicationInput
): Promise<ApplicationMockRecord> {
  // Enforce DNS-level SSRF checks in addition to schema URL validation.
  // requireDnsResolution is false here so fictional staging URLs (e.g.
  // staging.example.com) work in pre-persistence API tests, while any host
  // resolving to private/internal IPs is still strictly rejected.
  const safeUrl = await validateSafeNavigationUrl(input.url, {
    requireDnsResolution: false,
  });

  return {
    id: `app_${randomUUID()}`,
    name: input.name,
    url: safeUrl.toString(),
    status: "pending_validation",
    persisted: false,
    createdAt: new Date().toISOString(),
  };
}

export async function listApplicationsMock(): Promise<ApplicationMockRecord[]> {
  return [];
}
