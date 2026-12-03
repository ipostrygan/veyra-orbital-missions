import type { z } from "zod";
import {
  type ApiErrorDetail,
  type CabinType,
  type Departure,
  IDEMPOTENCY_HEADER,
  type Reservation,
  type ReservationInput,
  type Tier,
  apiErrorBodySchema,
  cabinTypeListSchema,
  departureListSchema,
  reservationEnvelopeSchema,
  reservationInputSchema,
  tierListSchema,
  toFieldErrors,
} from "@/contracts";

/**
 * Browser client for /api. Every response is parsed with the same schemas the
 * route handlers use, so a contract drift fails loudly here, not in the UI.
 */

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; error: ApiErrorDetail };

/** The error for any answer we can't use: no connection, or a body that breaks the contract. */
export const unavailable: ApiErrorDetail = {
  code: "UNAVAILABLE",
  message: "We couldn't reach the manifest. Check your connection and try again.",
};

async function request<S extends z.ZodType<{ data: unknown }>>(
  path: string,
  schema: S,
  init?: RequestInit,
): Promise<ApiResult<z.output<S>["data"]>> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...init,
      headers: { Accept: "application/json", ...init?.headers },
    });
  } catch {
    return { ok: false, status: 0, error: unavailable };
  }

  const body = await readJson(response);
  if (response.ok) {
    const parsed = schema.safeParse(body);
    if (parsed.success) return { ok: true, data: parsed.data.data };
    console.error("API response did not match the contract", path, parsed.error);
    return { ok: false, status: response.status, error: unavailable };
  }

  const parsedError = apiErrorBodySchema.safeParse(body);
  return {
    ok: false,
    status: response.status,
    error: parsedError.success ? parsedError.data.error : unavailable,
  };
}

/** The response body as JSON, or null when it isn't JSON (an HTML error page, an empty 204). */
async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

export const getTiers = (): Promise<ApiResult<Tier[]>> => request("/tiers", tierListSchema);

export const getCabinTypes = (): Promise<ApiResult<CabinType[]>> =>
  request("/cabins", cabinTypeListSchema);

export const getDepartures = (): Promise<ApiResult<Departure[]>> =>
  request("/departures", departureListSchema);

export const getReservation = (reference: string): Promise<ApiResult<Reservation>> =>
  request(`/reservations/${encodeURIComponent(reference)}`, reservationEnvelopeSchema);

/**
 * Validates with the shared schema first (no round trip for obvious mistakes),
 * then posts. Create one `idempotencyKey` per form submission attempt with
 * `crypto.randomUUID()` and reuse it on retries, so a double click or a flaky
 * network can never book twice.
 */
export async function createReservation(
  input: ReservationInput,
  idempotencyKey: string,
): Promise<ApiResult<Reservation>> {
  const local = reservationInputSchema.safeParse(input);
  if (!local.success) {
    return {
      ok: false,
      status: 422,
      error: {
        code: "VALIDATION_FAILED",
        message: "Some details need another look.",
        fields: toFieldErrors(local.error),
      },
    };
  }
  return request("/reservations", reservationEnvelopeSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json", [IDEMPOTENCY_HEADER]: idempotencyKey },
    body: JSON.stringify(input),
  });
}
