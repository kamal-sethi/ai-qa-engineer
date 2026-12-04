import { Router } from "express";
import {
  createApplication,
  getApplication,
  listApplications,
  triggerDiscovery,
} from "../../controllers/application.controller.js";
import { validateBody } from "../../middlewares/validateRequest.js";
import { createApplicationSchema } from "../../schemas/application.schema.js";

export const applicationRouter = Router();

applicationRouter.get("/", listApplications);
applicationRouter.post(
  "/",
  validateBody(createApplicationSchema),
  createApplication
);
applicationRouter.get("/:id", getApplication);
applicationRouter.post("/:id/discover", triggerDiscovery);
