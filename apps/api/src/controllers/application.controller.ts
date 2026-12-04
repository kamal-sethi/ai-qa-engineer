import type { NextFunction, Request, Response } from "express";
import type { CreateApplicationInput } from "../schemas/application.schema.js";
import {
  createApplication as createApplicationRecord,
  listApplications as listApplicationRecords,
} from "../services/application.service.js";
import { sendSuccess } from "../utils/apiResponse.js";

export async function createApplication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const payload = req.body as CreateApplicationInput;
    const application = await createApplicationRecord(payload);
    sendSuccess(res, 201, "Application created successfully", application);
  } catch (error) {
    next(error);
  }
}

export async function listApplications(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const applications = await listApplicationRecords();
    sendSuccess(res, 200, "Applications retrieved", applications);
  } catch (error) {
    next(error);
  }
}
