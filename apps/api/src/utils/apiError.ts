export interface ValidationIssue {
  field: string;
  message: string;
}

export class ApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ValidationIssue[];

  constructor(
    statusCode: number,
    message: string,
    code = "INTERNAL_ERROR",
    details?: ValidationIssue[]
  ) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}
