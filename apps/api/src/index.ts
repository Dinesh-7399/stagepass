import "./config/dotenv.js";

import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { requestLogger } from "./middleware/logger.middleware.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { devRouter } from "./modules/dev/dev.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { notFound } from "./middleware/notFound.middleware.js";
import { sendSuccess } from "./lib/response.js";

const app: express.Express = express();

// Security
app.use(helmet());
app.use(cors({
  origin: env.CORS_ORIGINS.split(","),
  credentials: true,
}));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Request logging
app.use(requestLogger);

// Health check
app.get("/health", (_req, res) => {
  sendSuccess(res, { status: "ok", timestamp: new Date().toISOString() });
});

// ── Routes ──────────────────────────────────────────────
app.use("/api/v1/auth", authRouter);

if (env.NODE_ENV !== "production") {
  app.use("/api/v1/dev", devRouter);
}

// ── Error handling — must be last ───────────────────────
app.use(notFound);
app.use(errorHandler);

app.listen(env.PORT, () => {
  console.log(`\n  🎬 StagePass API running on http://localhost:${env.PORT}\n`);
});

export default app;
