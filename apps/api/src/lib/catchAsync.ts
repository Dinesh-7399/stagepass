/**
 * Wraps an async Express route handler so that any thrown error is
 * automatically forwarded to Express error-handling middleware via next().
 *
 * Eliminates the need for try/catch in every controller function.
 *
 * Usage:
 *   router.get("/users/:id", catchAsync(async (req, res) => {
 *     const user = await userService.findById(req.params.id);
 *     if (!user) throw new NotFoundError("User not found");
 *     sendSuccess(res, user);
 *   }));
 */

import type { Request, Response, NextFunction } from "express";

type AsyncHandler = (
  req: Request,
  res: Response,
  next: NextFunction,
) => Promise<void>;

export function catchAsync(fn: AsyncHandler) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res, next).catch(next);
  };
}
