/**
 * Zod validation middleware with support for body, params, and query.
 *
 * Usage:
 *   router.post("/users", validate({ body: CreateUserSchema }), handler);
 *   router.get("/users/:id", validate({ params: UuidParamSchema }), handler);
 *   router.get("/users", validate({ query: PaginationSchema }), handler);
 */

import type { Request, Response, NextFunction } from "express";
import type { ZodSchema } from "zod";

interface ValidationSchemas {
  body?: ZodSchema;
  params?: ZodSchema;
  query?: ZodSchema;
}

export function validate(schemas: ValidationSchemas | ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    // Backward-compatible: if a single schema is passed, validate body
    if ("safeParse" in schemas) {
      const result = (schemas as ZodSchema).safeParse(req.body);
      if (!result.success) {
        next(result.error);
        return;
      }
      req.body = result.data;
      next();
      return;
    }

    const { body, params, query } = schemas as ValidationSchemas;

    if (params) {
      const result = params.safeParse(req.params);
      if (!result.success) {
        next(result.error);
        return;
      }
      // Prisma/Express params are always strings, but Zod may coerce
      Object.assign(req.params, result.data);
    }

    if (query) {
      const result = query.safeParse(req.query);
      if (!result.success) {
        next(result.error);
        return;
      }
      req.query = result.data;
    }

    if (body) {
      const result = body.safeParse(req.body);
      if (!result.success) {
        next(result.error);
        return;
      }
      req.body = result.data;
    }

    next();
  };
}
