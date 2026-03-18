/**
 * Request logger middleware.
 * Logs: method, path, status code, and response time.
 *
 * Dev mode:  colored output with full details
 * Prod mode: compact JSON for log aggregation
 */

import type { Request, Response, NextFunction } from "express";

export function requestLogger(req: Request, res: Response, next: NextFunction): void {
  const start = Date.now();

  // Log after response finishes
  res.on("finish", () => {
    const duration = Date.now() - start;
    const { method, originalUrl } = req;
    const { statusCode } = res;

    if (process.env.NODE_ENV === "production") {
      // Compact JSON for log aggregation tools
      console.log(
        JSON.stringify({
          method,
          path: originalUrl,
          status: statusCode,
          ms: duration,
          ts: new Date().toISOString(),
        }),
      );
    } else {
      // Colored dev output
      const color = statusCode >= 500 ? "\x1b[31m" : // red
                    statusCode >= 400 ? "\x1b[33m" : // yellow
                    statusCode >= 300 ? "\x1b[36m" : // cyan
                    "\x1b[32m";                      // green
      const reset = "\x1b[0m";

      console.log(
        `${color}${method}${reset} ${originalUrl} ${color}${statusCode}${reset} ${duration}ms`,
      );
    }
  });

  next();
}
