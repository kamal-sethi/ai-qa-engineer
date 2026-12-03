export interface CreateApplicationPayload {
  name: string;
  url: string;
}

export interface ApiApplicationData {
  id: string;
  name: string;
  url: string;
  status: string;
  persisted: boolean;
  createdAt: string;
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

export async function createApplicationRequest(
  payload: CreateApplicationPayload
): Promise<ApiSuccessResponse<ApiApplicationData>> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}/api/v1/applications`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new ApiClientError(
      "Unable to reach the backend server. Please check that the API is running and try again.",
      0,
      "NETWORK_ERROR"
    );
  }

  let body: ApiSuccessResponse<ApiApplicationData> | ApiErrorResponse | null = null;
  try {
    body = (await response.json()) as
      | ApiSuccessResponse<ApiApplicationData>
      | ApiErrorResponse;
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
          : "Unable to connect application. Please verify your inputs.";

    throw new ApiClientError(
      errBody?.message || fallbackMessage,
      response.status,
      errBody?.code || "API_ERROR",
      errBody?.details
    );
  }

  return body;
}
