import { Request, Response } from "express";
import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { prisma } from "@stagepass/db";
import type { UserRole } from "@stagepass/types";
import { env } from "../../config/env.js";
import { redis } from "../../config/redis.js";
import {
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  catchAsync,
  sendSuccess
} from "../../lib/index.js";
import {
  generateAccessToken,
  generateRefreshToken,
  setTokenCookies,
  clearTokenCookies
} from "./auth.utils.js";
import {
  enqueuePasswordResetConfirmationJob,
  enqueuePasswordResetJob,
  enqueueVerifyEmailJob,
} from "../../jobs/email.queue.js";

type AuthUserPayload = {
  id: string;
  role: UserRole;
  isVerified: boolean;
};

const getBcryptRounds = () => Number.parseInt(env.BCRYPT_ROUNDS, 10) || 12;

const getRefreshExpiryDate = () => {
  const refreshDays = Number.parseInt(env.JWT_REFRESH_EXPIRES_IN, 10) || 7;
  return new Date(Date.now() + refreshDays * 24 * 60 * 60 * 1000);
};

const isMobileClient = (req: Request) => {
  const platform = req.headers["x-client-platform"];
  const clientType = req.headers["x-client-type"];
  const userAgent = req.headers["user-agent"];

  const normalized = [platform, clientType, userAgent]
    .flat()
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  return normalized.includes("mobile") || normalized.includes("android") || normalized.includes("ios");
};

const getOAuthStateToken = (provider: "google" | "facebook", isMobile: boolean) =>
  jwt.sign(
    { purpose: "oauth-state", provider, isMobile },
    env.JWT_SECRET,
    { expiresIn: "10m" },
  );

const verifyOAuthStateToken = (state: string, provider: "google" | "facebook") => {
  const decoded = jwt.verify(state, env.JWT_SECRET) as jwt.JwtPayload;
  const purpose = typeof decoded.purpose === "string" ? decoded.purpose : "";
  const decodedProvider = typeof decoded.provider === "string" ? decoded.provider : "";
  const mobile = Boolean(decoded.isMobile);

  if (purpose !== "oauth-state" || decodedProvider !== provider) {
    throw new ForbiddenError("Invalid OAuth state");
  }

  return { mobile };
};

const ensureLoyaltyAccount = async (userId: string) => {
  await prisma.loyaltyAccount.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
};

const completeOAuthLogin = async (
  req: Request,
  res: Response,
  provider: "GOOGLE" | "FACEBOOK",
  providerUserId: string,
  email: string,
  name: string,
  providerAccessToken: string,
  mobileClient: boolean,
) => {
  const normalizedEmail = email.trim().toLowerCase();

  let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: name || "StagePass User",
        email: normalizedEmail,
        role: "USER",
        isVerified: true,
      },
    });
  } else if (!user.isVerified) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { isVerified: true },
    });
  }

  await ensureLoyaltyAccount(user.id);

  await prisma.oAuthAccount.upsert({
    where: {
      provider_providerUserId: {
        provider,
        providerUserId,
      },
    },
    update: {
      userId: user.id,
      accessToken: providerAccessToken || null,
    },
    create: {
      userId: user.id,
      provider,
      providerUserId,
      accessToken: providerAccessToken || null,
    },
  });

  if (!user.isActive) {
    throw new ForbiddenError("Account is deactivated");
  }

  const { accessToken, refreshToken } = await issueSessionAndTokens(req, {
    id: user.id,
    role: user.role,
    isVerified: user.isVerified,
  });

  if (!mobileClient) {
    setTokenCookies(res, accessToken, refreshToken);
    const providerSlug = provider.toLowerCase();
    const redirectUrl = new URL("/auth/login", env.CLIENT_URL);
    redirectUrl.searchParams.set("oauth", "success");
    redirectUrl.searchParams.set("provider", providerSlug);
    res.redirect(302, redirectUrl.toString());
    return;
  }

  sendSuccess(res, {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      isActive: user.isActive,
    },
    tokens: {
      accessToken,
      ...(mobileClient ? { refreshToken } : {}),
    },
    provider,
  });
};

const issueSessionAndTokens = async (req: Request, user: AuthUserPayload) => {
  const payload = { userId: user.id, role: user.role };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken,
      expiresAt: getRefreshExpiryDate(),
      userAgent: req.headers["user-agent"] || null,
      ipAddress: req.ip || null,
    },
  });

  return { accessToken, refreshToken };
};

const signEmailVerificationToken = async (userId: string) => {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    { sub: userId, purpose: "email-verify", jti },
    env.JWT_SECRET,
    { expiresIn: "24h" },
  );

  await redis.set(`email-verify:${jti}`, userId, "EX", 24 * 60 * 60);
  return token;
};

const enqueueEmailJobSafely = async (jobName: string, fn: () => Promise<void>) => {
  try {
    await fn();
  } catch (error) {
    console.error(`[Auth] Failed to enqueue ${jobName}:`, error);
  }
};

export const register = catchAsync(async (req: Request, res: Response) => {
  const { name, email, phone, password } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();
  const bcryptRounds = getBcryptRounds();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (existingUser) {
    throw new ConflictError("User already exists");
  }

  const hashedPassword = await bcryptjs.hash(password, bcryptRounds);

  const user = await prisma.$transaction(async (tx) => {
    const createdUser = await tx.user.create({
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
        isActive: true,
        createdAt: true,
      },
    });

    await tx.loyaltyAccount.create({
      data: {
        userId: createdUser.id,
      },
    });

    return createdUser;
  });

  const verificationToken = await signEmailVerificationToken(user.id);
  await enqueueEmailJobSafely("verify-email", async () => {
    await enqueueVerifyEmailJob(user.email, verificationToken);
  });

  const { accessToken, refreshToken } = await issueSessionAndTokens(req, {
    id: user.id,
    role: user.role,
    isVerified: user.isVerified,
  });

  const mobileClient = isMobileClient(req);
  if (!mobileClient) {
    setTokenCookies(res, accessToken, refreshToken);
  }

  res.status(201).json({
    success: true,
    data: {
      user,
      tokens: {
        accessToken,
        ...(mobileClient ? { refreshToken } : {}),
      },
      verificationEmailQueued: true,
    },
  });
});

export const verifyEmail = catchAsync(async (req: Request, res: Response) => {
  const token = String(req.params.token || "");

  let decoded: jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
  } catch {
    throw new ForbiddenError("Invalid or expired email verification token");
  }

  const userId = typeof decoded.sub === "string" ? decoded.sub : null;
  const jti = typeof decoded.jti === "string" ? decoded.jti : null;
  const purpose = typeof decoded.purpose === "string" ? decoded.purpose : null;

  if (!userId || !jti || purpose !== "email-verify") {
    throw new ForbiddenError("Invalid email verification token");
  }

  const key = `email-verify:${jti}`;
  const linkedUserId = await redis.get(key);

  if (!linkedUserId || linkedUserId !== userId) {
    throw new ForbiddenError("Email verification token already used or invalid");
  }

  const deleted = await redis.del(key);
  if (deleted === 0) {
    throw new ForbiddenError("Email verification token already used or invalid");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { isVerified: true },
  });

  sendSuccess(res, { message: "Email verified successfully" });
});

export const resendVerificationEmail = catchAsync(async (req: Request, res: Response) => {
  const { email } = req.body;
  const normalizedEmail = String(email).trim().toLowerCase();

  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

  if (!user || user.isVerified === true) {
    sendSuccess(res, { message: "If the account exists and is unverified, a verification email has been sent." });
    return;
  }

  const verificationToken = await signEmailVerificationToken(user.id);
  await enqueueEmailJobSafely("verify-email", async () => {
    await enqueueVerifyEmailJob(user.email, verificationToken);
  });

  sendSuccess(res, { message: "If the account exists and is unverified, a verification email has been sent." });
});

export const registerDeviceToken = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new UnauthorizedError("Authentication required");
  }

  const { token, platform } = req.body;

  const deviceToken = await prisma.deviceToken.upsert({
    where: { token },
    update: {
      userId,
      platform,
      isActive: true,
    },
    create: {
      userId,
      token,
      platform,
      isActive: true,
    },
  });

  sendSuccess(res, {
    message: "Device token registered",
    deviceToken,
  });
});

export const removeDeviceToken = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new UnauthorizedError("Authentication required");
  }

  const { token } = req.body;

  await prisma.deviceToken.updateMany({
    where: {
      userId,
      token,
    },
    data: {
      isActive: false,
    },
  });

  sendSuccess(res, { message: "Device token removed" });
});

export const googleAuth = catchAsync(async (req: Request, res: Response) => {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    throw new ForbiddenError("Google OAuth is not configured");
  }

  const mobileClient = isMobileClient(req);
  const state = getOAuthStateToken("google", mobileClient);

  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: env.GOOGLE_REDIRECT_URI,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
});

export const googleAuthCallback = catchAsync(async (req: Request, res: Response) => {
  const code = String(req.query.code || "");
  const state = String(req.query.state || "");

  if (!code || !state) {
    throw new ForbiddenError("Invalid Google OAuth callback payload");
  }

  const { mobile } = verifyOAuthStateToken(state, "google");

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: env.GOOGLE_REDIRECT_URI,
      grant_type: "authorization_code",
    }).toString(),
  });

  if (!tokenResponse.ok) {
    throw new ForbiddenError("Failed to exchange Google OAuth code");
  }

  const tokenData = (await tokenResponse.json()) as {
    access_token: string;
    id_token?: string;
  };

  const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });

  if (!profileResponse.ok) {
    throw new ForbiddenError("Failed to fetch Google profile");
  }

  const profile = (await profileResponse.json()) as {
    id: string;
    email?: string;
    name?: string;
  };

  if (!profile.id || !profile.email) {
    throw new ForbiddenError("Google account did not return a valid email");
  }

  await completeOAuthLogin(
    req,
    res,
    "GOOGLE",
    profile.id,
    profile.email,
    profile.name ?? "Google User",
    tokenData.access_token,
    mobile,
  );
});

export const facebookAuth = catchAsync(async (req: Request, res: Response) => {
  if (!env.FACEBOOK_CLIENT_ID || !env.FACEBOOK_CLIENT_SECRET) {
    throw new ForbiddenError("Facebook OAuth is not configured");
  }

  const mobileClient = isMobileClient(req);
  const state = getOAuthStateToken("facebook", mobileClient);

  const params = new URLSearchParams({
    client_id: env.FACEBOOK_CLIENT_ID,
    redirect_uri: env.FACEBOOK_REDIRECT_URI,
    response_type: "code",
    scope: "email,public_profile",
    state,
  });

  res.redirect(`https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`);
});

export const facebookAuthCallback = catchAsync(async (req: Request, res: Response) => {
  const code = String(req.query.code || "");
  const state = String(req.query.state || "");

  if (!code || !state) {
    throw new ForbiddenError("Invalid Facebook OAuth callback payload");
  }

  const { mobile } = verifyOAuthStateToken(state, "facebook");

  const tokenParams = new URLSearchParams({
    client_id: env.FACEBOOK_CLIENT_ID,
    client_secret: env.FACEBOOK_CLIENT_SECRET,
    redirect_uri: env.FACEBOOK_REDIRECT_URI,
    code,
  });

  const tokenResponse = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${tokenParams.toString()}`);
  if (!tokenResponse.ok) {
    throw new ForbiddenError("Failed to exchange Facebook OAuth code");
  }

  const tokenData = (await tokenResponse.json()) as { access_token: string };

  const profileResponse = await fetch(
    `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(tokenData.access_token)}`,
  );

  if (!profileResponse.ok) {
    throw new ForbiddenError("Failed to fetch Facebook profile");
  }

  const profile = (await profileResponse.json()) as {
    id: string;
    email?: string;
    name?: string;
  };

  if (!profile.id || !profile.email) {
    throw new ForbiddenError("Facebook account did not return a valid email");
  }

  await completeOAuthLogin(
    req,
    res,
    "FACEBOOK",
    profile.id,
    profile.email,
    profile.name ?? "Facebook User",
    tokenData.access_token,
    mobile,
  );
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

  if (!user.isVerified) {
    throw new ForbiddenError("Please verify your email before logging in");
  }

  const { accessToken, refreshToken } = await issueSessionAndTokens(req, {
    id: user.id,
    role: user.role,
    isVerified: user.isVerified,
  });

  const mobileClient = isMobileClient(req);
  if (!mobileClient) {
    setTokenCookies(res, accessToken, refreshToken);
  }

  const { passwordHash, ...userWithoutPassword } = user;

  sendSuccess(res, {
    user: userWithoutPassword,
    tokens: {
      accessToken,
      ...(mobileClient ? { refreshToken } : {}),
    },
  });
});

/**
 * Token Refresh — Exchanges a valid Refresh Token for a new set of tokens.
 * Supports token rotation.
 */
export const refresh = catchAsync(async (req: Request, res: Response) => {
  const refreshToken = req.body.refreshToken || req.cookies.refreshToken;

  if (!refreshToken) {
    throw new UnauthorizedError("Refresh token missing");
  }

  try {
    jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);

    const session = await prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      if (session) await prisma.session.delete({ where: { id: session.id } });
      clearTokenCookies(res);
      throw new UnauthorizedError("Session expired or revoked. Please login again.");
    }

    await prisma.session.delete({ where: { id: session.id } });

    const payload = { userId: session.user.id, role: session.user.role };
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken(payload);

    await prisma.session.create({
      data: {
        userId: session.user.id,
        refreshToken: newRefreshToken,
        expiresAt: getRefreshExpiryDate(),
        userAgent: req.headers["user-agent"] || null,
        ipAddress: req.ip || null,
      },
    });

    const mobileClient = isMobileClient(req);
    if (!mobileClient) {
      setTokenCookies(res, newAccessToken, newRefreshToken);
    }

    sendSuccess(res, {
      tokens: {
        accessToken: newAccessToken,
        ...(mobileClient ? { refreshToken: newRefreshToken } : {}),
      },
    });
  } catch (err) {
    if (err instanceof UnauthorizedError) {
      throw err;
    }
    clearTokenCookies(res);
    throw new UnauthorizedError("Invalid refresh token");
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

  if (!user) {
    sendSuccess(res, { message: "If an account with that email exists, a reset link has been sent." });
    return;
  }

  const resetToken = jwt.sign(
    {
      sub: user.id,
      purpose: "password-reset",
      jti: crypto.randomUUID(),
    },
    env.JWT_SECRET,
    { expiresIn: "1h" },
  );
  const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

  await prisma.user.update({
    where: { id: user.id },
    data: {
      resetPasswordToken: hashedToken,
      resetPasswordExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    },
  });

  await enqueueEmailJobSafely("password-reset", async () => {
    await enqueuePasswordResetJob(user.email, resetToken);
  });

  sendSuccess(res, { message: "If an account with that email exists, a reset link has been sent." });
});

/**
 * Reset Password — Verifies the reset token and updates the password.
 */
export const resetPassword = catchAsync(async (req: Request, res: Response) => {
  const { token: rawToken, password } = req.body;
  const token = String(rawToken || "");

  let decoded: jwt.JwtPayload;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload;
  } catch {
    throw new ForbiddenError("Invalid or expired reset token");
  }

  const userId = typeof decoded.sub === "string" ? decoded.sub : null;
  const purpose = typeof decoded.purpose === "string" ? decoded.purpose : null;

  if (!userId || purpose !== "password-reset") {
    throw new ForbiddenError("Invalid or expired reset token");
  }

  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      resetPasswordToken: hashedToken,
      resetPasswordExpiresAt: {
        gt: new Date(),
      },
    },
  });

  if (!user) {
    throw new ForbiddenError("Invalid or expired reset token");
  }

  const bcryptRounds = getBcryptRounds();
  const hashedPassword = await bcryptjs.hash(password, bcryptRounds);

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: hashedPassword,
      resetPasswordToken: null,
      resetPasswordExpiresAt: null,
    },
  });

  await prisma.session.deleteMany({
    where: { userId: user.id },
  });

  await enqueueEmailJobSafely("password-reset-confirmation", async () => {
    await enqueuePasswordResetConfirmationJob(user.email);
  });

  sendSuccess(res, { message: "Password reset successful. Please login with your new password." });
});

