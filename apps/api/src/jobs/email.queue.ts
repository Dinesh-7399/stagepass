import { Queue } from "bullmq";
import { env } from "../config/env.js";

export const EMAIL_QUEUE_NAME = "stagepass-emails";

export const EMAIL_JOB_NAMES = {
  VERIFY_EMAIL: "verify-email",
  PASSWORD_RESET: "password-reset",
  PASSWORD_RESET_CONFIRMATION: "password-reset-confirmation",
} as const;

type VerifyEmailJob = {
  name: typeof EMAIL_JOB_NAMES.VERIFY_EMAIL;
  data: {
    email: string;
    token: string;
  };
};

type PasswordResetJob = {
  name: typeof EMAIL_JOB_NAMES.PASSWORD_RESET;
  data: {
    email: string;
    token: string;
  };
};

type PasswordResetConfirmationJob = {
  name: typeof EMAIL_JOB_NAMES.PASSWORD_RESET_CONFIRMATION;
  data: {
    email: string;
  };
};

export type EmailJob = VerifyEmailJob | PasswordResetJob | PasswordResetConfirmationJob;

const redisUrl = new URL(env.REDIS_URL);

const queueConnection = {
  host: redisUrl.hostname,
  port: Number.parseInt(redisUrl.port || "6379", 10),
  username: redisUrl.username || undefined,
  password: redisUrl.password || undefined,
  db: redisUrl.pathname ? Number.parseInt(redisUrl.pathname.replace("/", "") || "0", 10) : 0,
  tls: redisUrl.protocol === "rediss:" ? {} : undefined,
  maxRetriesPerRequest: null,
};

export const emailQueue = new Queue(EMAIL_QUEUE_NAME, {
  connection: queueConnection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: 1000,
    removeOnFail: 5000,
  },
});

export const enqueueVerifyEmailJob = async (email: string, token: string) => {
  await emailQueue.add(EMAIL_JOB_NAMES.VERIFY_EMAIL, {
    email,
    token,
  });
};

export const enqueuePasswordResetJob = async (email: string, token: string) => {
  await emailQueue.add(EMAIL_JOB_NAMES.PASSWORD_RESET, {
    email,
    token,
  });
};

export const enqueuePasswordResetConfirmationJob = async (email: string) => {
  await emailQueue.add(EMAIL_JOB_NAMES.PASSWORD_RESET_CONFIRMATION, {
    email,
  });
};

export const closeEmailQueue = async () => {
  await emailQueue.close();
};

export const getEmailQueueMetrics = async () => {
  const counts = await emailQueue.getJobCounts(
    "waiting",
    "active",
    "completed",
    "failed",
    "delayed",
    "paused",
  );

  const failedJobs = await emailQueue.getJobs(["failed"], 0, 9, false);

  return {
    queueName: EMAIL_QUEUE_NAME,
    timestamp: new Date().toISOString(),
    counts,
    recentFailedJobs: failedJobs.map((job) => ({
      id: job.id,
      name: job.name,
      failedReason: job.failedReason,
      attemptsMade: job.attemptsMade,
      timestamp: job.timestamp,
      finishedOn: job.finishedOn,
    })),
  };
};
