/**
 * Structured error classes for consistent API error responses.
 * Every error has a machine-readable `code`, human-readable `message`,
 * HTTP `statusCode`, and optional `details` object.
 *
 * Usage:
 *   throw new NotFoundError("User not found");
 *   throw new ConflictError("Email already registered");
 *   throw new ValidationError("Invalid input", { field: "email" });
 */

export class AppError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details: Record<string, unknown> | undefined;

  constructor(
    code: string,
    message: string,
    statusCode: number = 400,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;

    // Maintains proper stack trace in V8
    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found", details?: Record<string, unknown>) {
    super("NOT_FOUND", message, 404, details);
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", details?: Record<string, unknown>) {
    super("UNAUTHORIZED", message, 401, details);
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Access denied", details?: Record<string, unknown>) {
    super("FORBIDDEN", message, 403, details);
    this.name = "ForbiddenError";
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource already exists", details?: Record<string, unknown>) {
    super("CONFLICT", message, 409, details);
    this.name = "ConflictError";
  }
}

export class ValidationError extends AppError {
  constructor(message = "Validation failed", details?: Record<string, unknown>) {
    super("VALIDATION_ERROR", message, 422, details);
    this.name = "ValidationError";
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Too many requests", details?: Record<string, unknown>) {
    super("RATE_LIMITED", message, 429, details);
    this.name = "RateLimitError";
  }
}

export class InternalError extends AppError {
  constructor(message = "Something went wrong", details?: Record<string, unknown>) {
    super("INTERNAL_ERROR", message, 500, details);
    this.name = "InternalError";
  }
}
