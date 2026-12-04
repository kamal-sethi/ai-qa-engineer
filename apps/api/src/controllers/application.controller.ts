import type { NextFunction, Request, Response } from "express";
import type { CreateApplicationInput } from "../schemas/application.schema.js";
import {
  createApplication as createApplicationRecord,
  getApplicationById,
  listApplications as listApplicationRecords,
  triggerApplicationDiscovery,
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
    sendSuccess(
      res,
      201,
      "Application created and discovery started",
      application
    );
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

export async function getApplication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const application = await getApplicationById(id);
    sendSuccess(res, 200, "Application retrieved", application);
  } catch (error) {
    next(error);
  }
}

export async function triggerDiscovery(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const { run, alreadyActive } = await triggerApplicationDiscovery(id);
    sendSuccess(
      res,
      alreadyActive ? 200 : 202,
      alreadyActive
        ? "Discovery run is already in progress"
        : "Discovery run started",
      run
    );
  } catch (error) {
    next(error);
  }
}
