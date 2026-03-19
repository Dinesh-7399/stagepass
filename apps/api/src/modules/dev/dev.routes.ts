import { Router } from "express";
import { rateLimiter } from "../../middleware/rateLimiter.middleware.js";
import {
  getEmailQueueMetricsHandler,
  sendBatchTestEmail,
  sendSingleTestEmail,
} from "./dev.controller.js";

export const devRouter: Router = Router();

const devMailLimiter = rateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  keyPrefix: "rl:dev:mail:",
});

devRouter.post("/mail-test/single", devMailLimiter, sendSingleTestEmail);
devRouter.post("/mail-test/batch", devMailLimiter, sendBatchTestEmail);
devRouter.get("/metrics/email-queue", devMailLimiter, getEmailQueueMetricsHandler);
