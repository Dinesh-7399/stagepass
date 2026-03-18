/**
 * Authentication & authorization middleware.
 *
 * authenticate() — Verifies JWT access token from cookie or Authorization header.
 *                  Attaches decoded user payload to req.user.
 *
 * requireRole(...roles) — Checks that req.user.role is one of the allowed roles.
 *                         Must be used after authenticate().
 *
 * Token resolution order (per PROJECT_CONTEXT.md):
 *   1. Cookie (web — httpOnly, SameSite=Strict)
 *   2. Authorization: Bearer <token> (mobile)
 */

import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { UnauthorizedError, ForbiddenError } from "../lib/errors.js";

// Extend Express Request to carry authenticated user
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export interface JwtPayload {
  userId: string;
  role: string;
  sessionId: string;
}

/**
 * Extract access token from cookie or Authorization header.
 */
function extractToken(req: Request): string | null {
  // 1. Check cookie first (web clients)
  const cookieToken = req.cookies?.accessToken as string | undefined;
  if (cookieToken) return cookieToken;

  // 2. Check Authorization header (mobile clients)
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice(7);
  }

  return null;
}

/**
 * Verify JWT and attach user payload to request.
 * Throws UnauthorizedError if token is missing or invalid.
 */
export function authenticate(req: Request, _res: Response, next: NextFunction): void {
  const token = extractToken(req);

  if (!token) {
    next(new UnauthorizedError("Access token is required"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = decoded;
    next();
  } catch {
    next(new UnauthorizedError("Invalid or expired access token"));
  }
}

/**
 * Role-based authorization guard.
 * Must be used after authenticate().
 *
 * Usage:
 *   router.get("/admin/stats", authenticate, requireRole("ADMIN"), handler);
 *   router.post("/shows", authenticate, requireRole("ADMIN", "PARTNER"), handler);
 */
export function requireRole(...roles: string[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError("Authentication required"));
      return;
    }

    if (!roles.includes(req.user.role)) {
      next(new ForbiddenError(`Role '${req.user.role}' is not authorized for this action`));
      return;
    }

    next();
  };
}
