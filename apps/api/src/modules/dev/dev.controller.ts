import { Request, Response } from "express";
import { env } from "../../config/env.js";
import { getEmailQueueMetrics } from "../../jobs/email.queue.js";
import { sendBatchEmails, sendEmail } from "../../lib/mail.js";
import { ForbiddenError, catchAsync, sendSuccess } from "../../lib/index.js";

function assertNonProduction() {
  if (env.NODE_ENV === "production") {
    throw new ForbiddenError("Dev mail test routes are disabled in production");
  }
}

export const sendSingleTestEmail = catchAsync(async (req: Request, res: Response) => {
  assertNonProduction();

  const to = Array.isArray(req.body?.to) && req.body.to.length > 0
    ? req.body.to
    : ["photofolderextended@gmail.com"];

  const from = req.body?.from || "Acme <onboarding@resend.dev>";
  const subject = req.body?.subject || "StagePass single email test";
  const html = req.body?.html || "<p>Single send works.</p>";

  const result = await sendEmail({ from, to, subject, html });

  sendSuccess(res, {
    mode: "single",
    result,
  });
});

export const sendBatchTestEmail = catchAsync(async (req: Request, res: Response) => {
  assertNonProduction();

  const emails = Array.isArray(req.body?.emails) && req.body.emails.length > 0
    ? req.body.emails
    : [
      {
        from: "Acme <onboarding@resend.dev>",
        to: ["delivered@resend.dev"],
        subject: "StagePass batch test 1",
        html: "<h1>Batch email 1</h1>",
      },
      {
        from: "Acme <onboarding@resend.dev>",
        to: ["delivered@resend.dev"],
        subject: "StagePass batch test 2",
        html: "<p>Batch email 2</p>",
      },
    ];

  const result = await sendBatchEmails(emails);

  sendSuccess(res, {
    mode: "batch",
    count: emails.length,
    result,
  });
});

export const getEmailQueueMetricsHandler = catchAsync(async (_req: Request, res: Response) => {
  assertNonProduction();

  const metrics = await getEmailQueueMetrics();

  sendSuccess(res, metrics);
});
