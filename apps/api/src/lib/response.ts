/**
 * Standardized API response helpers.
 * Enforces the consistent response shape defined in PROJECT_CONTEXT.md:
 *
 *   Success: { success: true, data: T, meta?: PaginationMeta }
 *   Error:   { success: false, error: { code, message, details? } }
 *
 * Error responses are handled by the error handler middleware.
 * These helpers handle the success path only.
 */

import type { Response } from "express";
import type { PaginationMeta } from "@stagepass/types";

/**
 * Send a success response with data.
 * Default status: 200
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  statusCode: number = 200,
  meta?: PaginationMeta,
): void {
  const body: { success: true; data: T; meta?: PaginationMeta } = {
    success: true,
    data,
  };

  if (meta) {
    body.meta = meta;
  }

  res.status(statusCode).json(body);
}

/**
 * Send a 201 Created response with the created resource.
 */
export function sendCreated<T>(res: Response, data: T): void {
  sendSuccess(res, data, 201);
}

/**
 * Send a 204 No Content response (e.g., after DELETE).
 */
export function sendNoContent(res: Response): void {
  res.status(204).send();
}
