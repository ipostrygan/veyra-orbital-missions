import type { ApiErrorDetail, Departure, ReservationInput } from "@/contracts";
import { findDeparture } from "@/domain/mission";
import { earliestStep, type FormErrors, fromServerFields } from "../form";
import type { StepId } from "../steps";

/** Shown on step 1 when the flight filled up between choosing it and submitting. */
export type SoldOutNotice = { readonly headline: string; readonly detail?: string };

/**
 * What the form does when the API refuses a booking. Pure, so each answer
 * the server can give is described (and testable) in one place, and
 * `useHoldSeat` only carries it out.
 */
export type HoldOutcome =
  /** Something the visitor can fix: open the step and show the errors. */
  | { readonly kind: "fix"; readonly step: StepId; readonly errors: FormErrors }
  /** The flight can't take the party any more: back to step 1, with a notice, and the manifest asked again. */
  | {
      readonly kind: "flightLost";
      readonly notice: SoldOutNotice;
      readonly errors: FormErrors;
      /** The flight to mark and deselect, with the reason; null when it is still bookable by a smaller party. */
      readonly unavailable: { readonly id: string; readonly reason: string } | null;
    }
  /** Nothing for the visitor to change: say so and offer a retry. */
  | { readonly kind: "failed"; readonly message: string };

export type HoldResponse = {
  readonly outcome: HoldOutcome;
  /**
   * Whether the idempotency key can be used again. Only when nothing proves
   * the booking wasn't made (offline, rate limited, a server error): then a
   * retry must replay it, not book twice.
   */
  readonly keepKey: boolean;
};

export function outcomeFor(
  error: ApiErrorDetail,
  input: ReservationInput,
  departures: readonly Departure[] | null,
): HoldResponse {
  const { code, message, fields } = error;
  switch (code) {
    case "VALIDATION_FAILED": {
      const errors = fromServerFields(fields ?? {});
      const step = earliestStep(errors);
      return { keepKey: false, outcome: step ? { kind: "fix", step, errors } : { kind: "failed", message } };
    }
    case "SOLD_OUT":
    case "DEPARTURE_CLOSED":
    case "INSUFFICIENT_SEATS": {
      const name = findDeparture(departures, input.departureId)?.code ?? "Your flight";
      const outcome: HoldOutcome =
        code === "INSUFFICIENT_SEATS"
          ? {
              kind: "flightLost",
              notice: { headline: `${name} no longer has room for your party.`, detail: message },
              errors: { departureId: message },
              unavailable: null,
            }
          : code === "SOLD_OUT"
            ? {
                kind: "flightLost",
                notice: { headline: `${name} sold out while you were booking.` },
                errors: {},
                unavailable: { id: input.departureId, reason: "Sold out while you were booking." },
              }
            : {
                kind: "flightLost",
                notice: { headline: `${name} stopped taking reservations while you were booking.` },
                errors: {},
                unavailable: { id: input.departureId, reason: message },
              };
      return { keepKey: false, outcome };
    }
    case "IDEMPOTENCY_KEY_REUSED":
      // Our key met a different body: the next try gets a new one.
      return { keepKey: false, outcome: { kind: "failed", message: "Something changed while we were saving. Try again." } };
    default:
      // Offline, rate limited or a server error: keep everything, including the key.
      return { keepKey: true, outcome: { kind: "failed", message } };
  }
}
