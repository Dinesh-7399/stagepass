import { Request, Response } from "express";
import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { prisma } from "@stagepass/db";
import { env } from "../../config/env.js";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  catchAsync,
  sendCreated,
  sendSuccess
} from "../../lib/index.js";
import {
  generateAccessToken,
  generateRefreshToken,
  setTokenCookies,
  clearTokenCookies
} from "./auth.utils.js";
import { sendPasswordResetEmail } from "../../lib/mail.js";

export const register = catchAsync(async (req: Request, res: Response) => {
  const { name, email, phone, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const bcryptRounds = Number.parseInt(env.BCRYPT_ROUNDS, 10) || 12;

  // 1. MUST await database queries
  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new ConflictError("User already exists");
  }

  // 2. MUST await async crypto operations
  const hashedPassword = await bcryptjs.hash(password, bcryptRounds);

  // 3. Create the user
  const user = await prisma.user.create({
    data: {
      name,
      email: normalizedEmail,
      phone,
      passwordHash: hashedPassword,
      role: "USER",
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isVerified: true,
      createdAt: true,
    },
  });

  // 4. Use the helper to send 201 Created
  sendCreated(res, user);
});

export const login = catchAsync(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user || !user.passwordHash) {
    throw new UnauthorizedError(`Invalid credentials`);
  }

  const isPasswordValid = await bcryptjs.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    throw new UnauthorizedError(`Invalid credentials`);
  }

  if (!user.isActive) {
    throw new ForbiddenError("Account is deactivated");
  }

  // Generate tokens using utils
  const payload = { userId: user.id, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  // Store refresh token in Database (Session)
  const refreshDays = parseInt(env.JWT_REFRESH_EXPIRES_IN) || 7;
  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      expiresAt: new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000),
      userAgent: req.headers["user-agent"] || null,
      ipAddress: req.ip || null,
    },
  });

  // Set cookies for web clients
  setTokenCookies(res, accessToken, refreshToken);

  // Remove passwordHash before returning
  const { passwordHash, ...userWithoutPassword } = user;

  sendSuccess(res, {
    user: userWithoutPassword,
    tokens: { accessToken, refreshToken },
  });
});

/**
 * Token Refresh — Exchanges a valid Refresh Token for a new set of tokens.
 * Supports token rotation.
 */
export const refresh = catchAsync(async (req: Request, res: Response) => {
  // Mobile sends in body, Web sends in HttpOnly cookie
  const refreshToken = req.body.refreshToken || req.cookies.refreshToken;

  if (!refreshToken) {
    throw new UnauthorizedError("Refresh token missing");
  }

  try {
    // 1. Verify token signature
    const decoded = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as {
      userId: string;
      role: any;
    };

    // 2. Check if session exists in DB (not revoked)
    const session = await prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      throw new ForbiddenError("Session expired or revoked");
    }

    // 3. Optional: Token Rotation — Delete old session, create new one
    await prisma.session.delete({ where: { id: session.id } });

    const payload = { userId: session.user.id, role: session.user.role };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    const refreshDays = parseInt(env.JWT_REFRESH_EXPIRES_IN) || 7;
    await prisma.session.create({
      data: {
        userId: session.user.id,
        refreshToken: newRefreshToken,
        expiresAt: new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000),
        userAgent: req.headers["user-agent"] || null,
        ipAddress: req.ip || null,
      },
    });

    setTokenCookies(res, newAccessToken, newRefreshToken);

    sendSuccess(res, {
      tokens: {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
      },
    });
  } catch (err) {
    if (err instanceof ForbiddenError) {
      throw err;
    }
    throw new ForbiddenError("Invalid refresh token");
  }
});

/**
 * Logout — Revokes the session and clears cookies.
 */
export const logout = catchAsync(async (req: Request, res: Response) => {
  const refreshToken = req.body.refreshToken || req.cookies.refreshToken;

  if (refreshToken) {
    // Revoke from DB
    await prisma.session.deleteMany({
      where: { refreshToken },
    });
  }

  clearTokenCookies(res);
  sendSuccess(res, { message: "Logged out successfully" });
});

/**
 * Forgot Password — Generates a reset token and sends it via email.
 */
export const forgotPassword = catchAsync(async (req: Request, res: Response) => {
  const { email } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  // Security: Don't reveal if user exists or not
  if (!user) {
    sendSuccess(res, { message: "If an account with that email exists, a reset link has been sent." });
    return;
  }

  // Generate a random reset token
  const resetToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  // Save hashed token to DB (expires in 1 hour)
  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetPasswordToken: hashedToken,
      resetPasswordExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  // Send the UNHASHED token to the user
  await sendPasswordResetEmail(user.email, resetToken);

  sendSuccess(res, { message: "If an account with that email exists, a reset link has been sent." });
});

/**
 * Reset Password — Verifies the reset token and updates the password.
 */
export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const { token, password } = req.body;

  // Hash the incoming token to compare with DB
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await prisma.user.findFirst({
    where: {
      resetPasswordToken: hashedToken,
      resetPasswordExpiresAt: {
        gt: new Date(),
      },
    },
  });

  if (!user) {
    throw new ForbiddenError("Invalid or expired reset token");
  }

  // Update password and clear reset token fields
  const bcryptRounds = Number.parseInt(env.BCRYPT_ROUNDS, 10) || 12;
  const hashedPassword = await bcryptjs.hash(password, bcryptRounds);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpiresAt: null,
    },
  });

  // Optional: Revoke all existing sessions for security
  await prisma.session.deleteMany({
    where: { userId: user.id },
  });

  sendSuccess(res, { message: "Password reset successful. Please login with your new password." });
});

