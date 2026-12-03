import "server-only"
import { unstable_rethrow } from "next/navigation"
import type { z } from "zod"
import {
  type ApiErrorBody,
  type ErrorCode,
  type FieldErrors,
  toFieldErrors,
} from "@/contracts"
import { ConfigError } from "./env"

/** An expected failure, rendered as `{ error: { code, message, fields? } }`. */
export class ApiError extends Error {
  override name = "ApiError"

  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
    readonly fields?: FieldErrors,
    readonly headers?: HeadersInit,
  ) {
    super(message)
  }
}

function errorResponse(error: ApiError): Response {
  const body: ApiErrorBody = {
    error: {
      code: error.code,
      message: error.message,
      ...(error.fields ? { fields: error.fields } : {}),
    },
  }
  const headers = new Headers(error.headers)
  headers.set("Cache-Control", "no-store")
  return Response.json(body, { status: error.status, headers })
}

/**
 * Wraps a route handler so every failure leaves in the one error shape.
 * Expected failures are `ApiError`s; anything else is logged and becomes a 500.
 */
export function route<Ctx>(handler: (request: Request, context: Ctx) => Promise<Response>) {
  return async (request: Request, context: Ctx): Promise<Response> => {
    try {
      return await handler(request, context)
    } catch (error) {
      // Let Next's own control-flow errors through (e.g. `connection()` ending a prerender).
      unstable_rethrow(error)
      if (error instanceof ApiError) return errorResponse(error)
      if (error instanceof ConfigError) {
        console.error(error.message)
        return errorResponse(
          new ApiError(503, "UNAVAILABLE", "Reservations are offline for a moment. Please try again shortly."),
        )
      }
      console.error(error)
      return errorResponse(
        new ApiError(500, "INTERNAL", "Something went wrong on our side. Please try again."),
      )
    }
  }
}

const MAX_BODY_BYTES = 16 * 1024

/** Reads a JSON body, refusing anything over 16 KB or not valid JSON. */
export async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get("content-length") ?? 0)
  if (declared > MAX_BODY_BYTES) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.")
  }
  const text = await request.text()
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "Request body is too large.")
  }
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new ApiError(400, "BAD_REQUEST", "Request body must be valid JSON.")
  }
}

/** Parses input with a contract schema, or throws a 422 with one message per field. */
export function parseInput<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw new ApiError(
      422,
      "VALIDATION_FAILED",
      "Some details need another look.",
      toFieldErrors(result.error),
    )
  }
  return result.data
}

/** Best-effort client address. On Vercel the platform sets `x-forwarded-for`. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
  return forwarded || request.headers.get("x-real-ip") || "unknown"
}
