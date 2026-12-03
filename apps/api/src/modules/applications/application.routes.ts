import { Router } from "express";
import {
  createApplication,
  listApplications,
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
