import { Resend } from "resend";
import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const resend = new Resend(env.RESEND_API_KEY);

type EmailInput = {
  from: string;
  to: string[];
  subject: string;
  html: string;
};

const mailProvider = env.MAIL_PROVIDER;

function createSmtpTransport() {
  const smtpUser = env.SMTP_USER || env.EMAIL_FROM;
  const smtpPass = env.SMTP_PASS || process.env.G_PASS;

  if (!smtpPass) {
    return null;
  }

  if (env.SMTP_HOST) {
    return nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });
}

const smtpTransport = createSmtpTransport();

export const sendEmail = async (input: EmailInput) => {
  if (mailProvider === "smtp") {
    if (!smtpTransport) {
      const error = {
        statusCode: 500,
        message: "SMTP is selected but SMTP credentials are missing",
        name: "smtp_configuration_error",
      };
      console.error("[Mail] SMTP send failed:", error);
      return { ok: false as const, error };
    }

    try {
      const info = await smtpTransport.sendMail({
        from: input.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
      });

      return { ok: true as const, id: info.messageId ?? "unknown-id" };
    } catch (error) {
      console.error("[Mail] SMTP send failed:", error);
      return {
        ok: false as const,
        error: {
          statusCode: 500,
          message: error instanceof Error ? error.message : "SMTP send failed",
          name: "smtp_error",
        },
      };
    }
  }

  const result = await resend.emails.send({
    from: input.from,
    to: input.to,
    subject: input.subject,
    html: input.html,
  });

  if (result.error) {
    console.error("[Mail] Resend send failed:", result.error);
    return { ok: false as const, error: result.error };
  }

  return { ok: true as const, id: result.data?.id ?? "unknown-id" };
};

export const sendBatchEmails = async (emails: EmailInput[]) => {
  if (mailProvider === "smtp") {
    const results: Array<{ id?: string; error?: unknown }> = [];

    for (const email of emails) {
      const result = await sendEmail(email);
      if (result.ok) {
        results.push({ id: result.id });
      } else {
        results.push({ error: result.error });
      }
    }

    const failed = results.some((result) => Boolean(result.error));
    if (failed) {
      return {
        ok: false as const,
        error: {
          statusCode: 500,
          message: "One or more SMTP batch emails failed",
          name: "smtp_batch_error",
        },
      };
    }

    return {
      ok: true as const,
      data: {
        data: results.filter((result) => result.id).map((result) => ({ id: result.id as string })),
      },
    };
  }

  const result = await resend.batch.send(
    emails.map((email) => ({
      from: email.from,
      to: email.to,
      subject: email.subject,
      html: email.html,
    })),
  );

  if (result.error) {
    console.error("[Mail] Resend batch send failed:", result.error);
    return { ok: false as const, error: result.error };
  }

  return { ok: true as const, data: result.data };
};

export const sendPasswordResetEmail = async (email: string, token: string) => {
  const resetUrl = `${env.CLIENT_URL}/auth/reset-password?token=${token}`;

  // In development, we also log the link to the console for easy testing
  if (env.NODE_ENV === "development") {
    console.log("-----------------------------------------");
    console.log(`PASSWORD RESET URL: ${resetUrl}`);
    console.log("-----------------------------------------");
  }

  if (mailProvider === "resend" && (!env.RESEND_API_KEY || env.RESEND_API_KEY === "re_123")) {
    console.warn("[Mail] Resend is selected but RESEND_API_KEY is missing");
    return;
  }

  try {
    const result = await sendEmail({
      from: env.EMAIL_FROM,
      to: [email],
      subject: "Reset your StagePass password",
      html: `
        <h1>Reset your password</h1>
        <p>Click the link below to reset your password. This link will expire in 1 hour.</p>
        <a href="${resetUrl}" style="display: inline-block; padding: 10px 20px; background-color: #000; color: #fff; text-decoration: none; border-radius: 5px;">Reset Password</a>
        <p>If you didn't request this, you can safely ignore this email.</p>
      `,
    });

    if (!result.ok) {
      if (env.NODE_ENV === "development") {
        console.warn("[Mail] Reset URL fallback:", resetUrl);
      }
      return;
    }

    if (env.NODE_ENV === "development") {
      console.log("[Mail] Password reset email queued:", result.id);
    }
  } catch (error) {
    console.error("Error sending email:", error);
    // We don't throw here to avoid failing the API request just because email failed
  }
};

export const sendEmailVerificationEmail = async (email: string, token: string) => {
  const verifyUrl = `${env.CLIENT_URL}/auth/verify-email/${token}`;

  if (env.NODE_ENV === "development") {
    console.log("-----------------------------------------");
    console.log(`EMAIL VERIFICATION URL: ${verifyUrl}`);
    console.log("-----------------------------------------");
  }

  const result = await sendEmail({
    from: env.EMAIL_FROM,
    to: [email],
    subject: "Verify your StagePass account",
    html: `
      <h1>Verify your email</h1>
      <p>Click the link below to verify your account. This link expires in 24 hours.</p>
      <a href="${verifyUrl}" style="display: inline-block; padding: 10px 20px; background-color: #000; color: #fff; text-decoration: none; border-radius: 5px;">Verify Email</a>
    `,
  });

  if (!result.ok) {
    console.warn("[Mail] Verification email failed. Fallback URL:", verifyUrl);
    return;
  }

  if (env.NODE_ENV === "development") {
    console.log("[Mail] Verification email sent:", result.id);
  }
};

export const sendPasswordResetConfirmationEmail = async (email: string) => {
  const result = await sendEmail({
    from: env.EMAIL_FROM,
    to: [email],
    subject: "Your StagePass password was changed",
    html: `
      <h1>Password updated</h1>
      <p>Your password has been changed successfully.</p>
      <p>If this was not you, please contact support immediately.</p>
    `,
  });

  if (!result.ok) {
    console.warn("[Mail] Failed to send password reset confirmation email");
    return;
  }

  if (env.NODE_ENV === "development") {
    console.log("[Mail] Password reset confirmation email sent:", result.id);
  }
};
