import "../config/dotenv.js";

import { Worker } from "bullmq";
import { env } from "../config/env.js";
import {
  EMAIL_JOB_NAMES,
  EMAIL_QUEUE_NAME,
  type EmailJob,
} from "./email.queue.js";
import {
  sendEmailVerificationEmail,
  sendPasswordResetConfirmationEmail,
  sendPasswordResetEmail,
} from "../lib/mail.js";

const redisUrl = new URL(env.REDIS_URL);

const workerConnection = {
  host: redisUrl.hostname,
  port: Number.parseInt(redisUrl.port || "6379", 10),
  username: redisUrl.username || undefined,
  password: redisUrl.password || undefined,
  db: redisUrl.pathname ? Number.parseInt(redisUrl.pathname.replace("/", "") || "0", 10) : 0,
  tls: redisUrl.protocol === "rediss:" ? {} : undefined,
  maxRetriesPerRequest: null,
};

const emailWorker = new Worker(
  EMAIL_QUEUE_NAME,
  async (job) => {
    switch (job.name) {
      case EMAIL_JOB_NAMES.VERIFY_EMAIL: {
        const { email, token } = job.data as Extract<EmailJob, { name: "verify-email" }>['data'];
        await sendEmailVerificationEmail(email, token);
        return;
      }
      case EMAIL_JOB_NAMES.PASSWORD_RESET: {
        const { email, token } = job.data as Extract<EmailJob, { name: "password-reset" }>['data'];
        await sendPasswordResetEmail(email, token);
        return;
      }
      case EMAIL_JOB_NAMES.PASSWORD_RESET_CONFIRMATION: {
        const { email } = job.data as Extract<EmailJob, { name: "password-reset-confirmation" }>['data'];
        await sendPasswordResetConfirmationEmail(email);
        return;
      }
      default: {
        throw new Error(`Unhandled email job: ${String(job.name)}`);
      }
    }
  },
  { connection: workerConnection, concurrency: 10 },
);

emailWorker.on("ready", () => {
  console.log(`[Worker] Email worker is ready on queue ${EMAIL_QUEUE_NAME}`);
});

emailWorker.on("completed", (job) => {
  console.log(`[Worker] Completed job ${job.name} (${job.id})`);
});

emailWorker.on("failed", (job, err) => {
  console.error(`[Worker] Failed job ${job?.name} (${job?.id}):`, err);
});

const shutdown = async () => {
  console.log("[Worker] Shutting down email worker...");
  await emailWorker.close();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
