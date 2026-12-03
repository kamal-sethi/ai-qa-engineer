import { Router } from "express";
import { applicationRouter } from "../modules/applications/application.routes.js";
import { healthRouter } from "../modules/health/health.routes.js";

export const apiV1Router = Router();

apiV1Router.use("/health", healthRouter);
apiV1Router.use("/applications", applicationRouter);
