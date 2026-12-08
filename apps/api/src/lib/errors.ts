import type { ApiError, ErrorCode, ValidationIssue } from "@sellingnotes/shared";
import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError } from "zod";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_ERROR: 500,
};

/** Throw this from a route to send `{ error: { code, message } }` with the matching status. */
export class AppError extends Error {
  readonly status: number;

  constructor(
    readonly code: ErrorCode,
    message: string,
    readonly issues?: ValidationIssue[],
  ) {
    super(message);
    this.name = "AppError";
    this.status = STATUS_BY_CODE[code];
  }

  static badRequest(message: string, issues?: ValidationIssue[]) {
    return new AppError("VALIDATION_ERROR", message, issues);
  }
  static unauthorized(message = "Please log in") {
    return new AppError("UNAUTHORIZED", message);
  }
  static forbidden(message = "You don't have access to this") {
    return new AppError("FORBIDDEN", message);
  }
  static notFound(message = "Not found") {
    return new AppError("NOT_FOUND", message);
  }
  static conflict(message: string) {
    return new AppError("CONFLICT", message);
  }
}

function toIssues(error: ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({ path: issue.path.join("."), message: issue.message }));
}

function send(res: Parameters<RequestHandler>[1], status: number, error: ApiError["error"]) {
  const body: ApiError = { error };
  res.status(status).json(body);
}

/** Unknown routes. Mount after all routers. */
export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(AppError.notFound("Route not found"));
};

/** Turns thrown errors into the JSON error shape. Mount last. */
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    return send(res, err.status, { code: err.code, message: err.message, issues: err.issues });
  }

  if (err instanceof ZodError) {
    return send(res, 400, {
      code: "VALIDATION_ERROR",
      message: "Please check the highlighted fields",
      issues: toIssues(err),
    });
  }

  // Malformed JSON body from express.json().
  if (isBodyParserError(err)) {
    return send(res, 400, {
      code: "VALIDATION_ERROR",
      message: "The request body is not valid JSON",
    });
  }

  console.error(err);
  return send(res, 500, { code: "INTERNAL_ERROR", message: "Something went wrong" });
};

function isBodyParserError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    (err as { type: unknown }).type === "entity.parse.failed"
  );
}
