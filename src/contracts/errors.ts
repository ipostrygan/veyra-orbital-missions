import { z } from "zod"

/**
 * Every non-2xx API response has exactly this shape:
 * `{ error: { code, message, fields? } }`.
 * `fields` maps an input path (e.g. "email") to one human-readable message.
 */
export const errorCodes = [
  "BAD_REQUEST",
  "PAYLOAD_TOO_LARGE",
  "VALIDATION_FAILED",
  "NOT_FOUND",
  "SOLD_OUT",
  "INSUFFICIENT_SEATS",
  "DEPARTURE_CLOSED",
  "IDEMPOTENCY_KEY_REQUIRED",
  "IDEMPOTENCY_KEY_REUSED",
  "RATE_LIMITED",
  "INTERNAL",
  "UNAVAILABLE",
] as const

export const errorCodeSchema = z.enum(errorCodes)
export type ErrorCode = z.infer<typeof errorCodeSchema>

export const fieldErrorsSchema = z.record(z.string(), z.string())
export type FieldErrors = z.infer<typeof fieldErrorsSchema>

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: errorCodeSchema,
    message: z.string(),
    fields: fieldErrorsSchema.optional(),
  }),
})
export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>
export type ApiErrorDetail = ApiErrorBody["error"]

/** Flattens Zod issues to one message per field, keeping the first issue for each path. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fields: FieldErrors = {}
  for (const issue of error.issues) {
    const key = issue.path.map(String).join(".") || "_root"
    fields[key] ??= issue.message
  }
  return fields
}
