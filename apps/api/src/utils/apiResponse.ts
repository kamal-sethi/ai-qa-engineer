import type { Response } from "express";

export interface ApiSuccessBody<T> {
  success: true;
  message: string;
  data?: T;
  timestamp: string;
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data?: T
): Response<ApiSuccessBody<T>> {
  const body: ApiSuccessBody<T> = {
    success: true,
    message,
    ...(data !== undefined ? { data } : {}),
    timestamp: new Date().toISOString(),
  };

  return res.status(statusCode).json(body);
}
