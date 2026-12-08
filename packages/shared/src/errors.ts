import { z } from "zod";

/** Machine-readable error codes used by the API. */
export const ErrorCode = z.enum([
  "VALIDATION_ERROR", // 400: the body, query or params failed a schema
  "UNAUTHORIZED", // 401: not logged in, or bad credentials
  "FORBIDDEN", // 403: logged in but not allowed
  "NOT_FOUND", // 404
  "CONFLICT", // 409: duplicate email, product already owned, ...
  "INTERNAL_ERROR", // 500
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

/** One failed field, included with VALIDATION_ERROR responses. */
export const ValidationIssue = z.object({
  path: z.string(),
  message: z.string(),
});
export type ValidationIssue = z.infer<typeof ValidationIssue>;

/** Every API error response has this shape. */
export const ApiError = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    issues: z.array(ValidationIssue).optional(),
  }),
});
export type ApiError = z.infer<typeof ApiError>;
