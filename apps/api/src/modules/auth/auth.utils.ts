import jwt from "jsonwebtoken";
import { Response } from "express";
import { env } from "../../config/env.js";
import { UserRole } from "@stagepass/types";

export interface TokenPayload {
  userId: string;
  role: UserRole;
}

/**
 * Generates an Access Token (short-lived)
 */
export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as any,
  });
};

/**
 * Generates a Refresh Token (long-lived)
 */
export const generateRefreshToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_EXPIRES_IN as any,
  });
};

/**
 * Sets JWT tokens in HttpOnly cookies for web clients.
 * Mobile clients will ignore these and use the JSON response body.
 */
export const setTokenCookies = (
  res: Response,
  accessToken: string,
  refreshToken: string
) => {
  const isProd = env.NODE_ENV === "production";

  // Access Token Cookie (15m)
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "strict" : "lax",
    maxAge: 15 * 60 * 1000, // Matches JWT_ACCESS_EXPIRES_IN
  });

  // Refresh Token Cookie (7d)
  const refreshDays = parseInt(env.JWT_REFRESH_EXPIRES_IN) || 7;
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? "strict" : "lax",
    maxAge: refreshDays * 24 * 60 * 60 * 1000,
  });
};

/**
 * Clears auth cookies on logout
 */
export const clearTokenCookies = (res: Response) => {
  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");
};
