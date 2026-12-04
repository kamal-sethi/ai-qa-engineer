export type DiscoveryRunStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";

export interface CreateApplicationPayload {
  name: string;
  url: string;
}

export interface ApiDiscoveredPageMetadata {
  statusCode?: number | null;
  classification?: "PAGE" | "BROKEN_LINK";
  internalLinks?: string[];
  buttons?: Array<{ text: string; type: string | null }>;
  forms?: Array<{ id: string | null; method: string; fields: unknown[] }>;
  loadDurationMs?: number;
}

export interface ApiDiscoveredPage {
  id: string;
  discoveryRunId: string;
  url: string;
  title: string | null;
  pageType: string | null;
  depth: number;
  metadata: ApiDiscoveredPageMetadata | null;
  screenshotPath: string | null;
  createdAt: string;
}

export interface ApiDiscoveryRunSummary {
  brokenPagesCount?: number;
  blockedRequestsCount?: number;
  skippedResources?: Array<{
    url: string;
    contentType: string | null;
    resourceType: string;
    reason: string;
  }>;
  errors?: Array<{
    url: string;
    depth: number;
    error: string;
  }>;
}

export interface ApiDiscoveryRun {
  id: string;
  applicationId: string;
  status: DiscoveryRunStatus;
  startedAt: string | null;
  completedAt: string | null;
  errorMessage: string | null;
  pagesCount: number;
  summary?: ApiDiscoveryRunSummary | null;
  createdAt: string;
  pages?: ApiDiscoveredPage[];
}

export interface ApiApplicationData {
  id: string;
  name: string;
  url: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  discoveryRuns?: ApiDiscoveryRun[];
}

export interface ApiValidationDetail {
  field: string;
  message: string;
}

interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  timestamp: string;
}

interface ApiErrorResponse {
  success: false;
  error?: {
    code?: string;
    message?: string;
    details?: ApiValidationDetail[];
  };
}

export class ApiClientError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiValidationDetail[];

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: ApiValidationDetail[]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");

async function requestJson<T>(
  path: string,
  init?: RequestInit
): Promise<ApiSuccessResponse<T>> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError(
      "Unable to reach the backend server. Please check that the API is running and try again.",
      0,
      "NETWORK_ERROR"
    );
  }

  let body: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
  try {
    body = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;
  } catch {
    body = null;
  }

  if (!response.ok || !body || !body.success) {
    const errBody = body && !body.success ? body.error : undefined;
    const fallbackMessage =
      response.status === 409
        ? "An application with this name or URL already exists."
        : response.status >= 500
          ? "The backend service encountered an error. Please try again."
          : "Request could not be completed. Please verify your inputs.";

    throw new ApiClientError(
      errBody?.message || fallbackMessage,
      response.status,
      errBody?.code || "API_ERROR",
      errBody?.details
    );
  }

  return body;
}

export function createApplicationRequest(
  payload: CreateApplicationPayload
): Promise<ApiSuccessResponse<ApiApplicationData>> {
  return requestJson<ApiApplicationData>("/api/v1/applications", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function fetchApplicationsRequest(): Promise<
  ApiSuccessResponse<ApiApplicationData[]>
> {
  return requestJson<ApiApplicationData[]>("/api/v1/applications", {
    method: "GET",
  });
}

export function fetchApplicationDetailRequest(
  id: string
): Promise<ApiSuccessResponse<ApiApplicationData>> {
  return requestJson<ApiApplicationData>(`/api/v1/applications/${id}`, {
    method: "GET",
  });
}

export function triggerDiscoveryRequest(
  id: string
): Promise<ApiSuccessResponse<ApiDiscoveryRun>> {
  return requestJson<ApiDiscoveryRun>(`/api/v1/applications/${id}/discover`, {
    method: "POST",
  });
}
