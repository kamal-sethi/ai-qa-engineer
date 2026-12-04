import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";
import { ApiError } from "../utils/apiError.js";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // Express JSON syntax error
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // Prisma known request errors — never leak SQL, table names, or credentials
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(`[Prisma Error] code=${err.code}`);

    if (err.code === "P2002") {
      res.status(409).json({
        success: false,
        error: {
          code: "CONFLICT",
          message: "An application with these details already exists",
        },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    if (err.code === "P2025") {
      res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Requested resource was not found",
        },
        timestamp: new Date().toISOString(),
      });
      return;
    }

    res.status(400).json({
      success: false,
      error: {
        code: "DATABASE_REQUEST_ERROR",
        message: "Database request could not be completed",
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  if (
    err instanceof Prisma.PrismaClientInitializationError ||
    err instanceof Prisma.PrismaClientRustPanicError ||
    err instanceof Prisma.PrismaClientUnknownRequestError ||
    err instanceof Prisma.PrismaClientValidationError
  ) {
    console.error(`[Prisma Error] type=${err.name}`);
    res.status(503).json({
      success: false,
      error: {
        code: "DATABASE_UNAVAILABLE",
        message: "Database service is currently unavailable",
      },
      timestamp: new Date().toISOString(),
    });
    return;
  }

  const unexpectedMessage =
    err instanceof Error ? err.message : "An unexpected error occurred";

  console.error("[Unhandled Error]", err);

  res.status(500).json({
    success: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message:
        env.NODE_ENV === "production"
          ? "Internal server error"
          : unexpectedMessage,
      ...(env.NODE_ENV !== "production" && err instanceof Error
        ? { stack: err.stack }
        : {}),
    },
    timestamp: new Date().toISOString(),
  });
}
