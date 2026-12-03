import type { Departure } from "@/contracts";
import {
  canBoard,
  departuresIn,
  findDeparture,
  partyOf,
  seasonOf,
  seasonOfLaunch,
  type Slot,
  withChoice,
} from "@/domain/mission";
import {
  type Draft,
  type FieldName,
  type FormErrors,
  firstErrorField,
  type GuestDetails,
  type GuestField,
  type ValidationContext,
  validateField,
} from "./form";
import type { Attempt } from "./utils/storage";

/**
 * The reservation being filled in, as a pure reducer: every change the
 * visitor (or the API) makes is an action, so `useReservation` hands out
 * callbacks that never change and the rules here can be tested alone.
 */

export type ReservationState = {
  /** The draft as the visitor left it; `draftOf` adds the suggested flight. */
  readonly chosen: Draft;
  readonly attempt: Attempt | null;
  readonly errors: FormErrors;
  /** Flights the API refused while booking: marked on step 1, never offered again this visit. */
  readonly unavailable: Readonly<Record<string, string>>;
  /** The field to focus once its error has rendered; a new object each time, so the same field can be focused again. */
  readonly focus: { readonly field: FieldName } | null;
};

/** The live part of validation: departures and catalogue ids, as the manifest has them now. */
export type Live = Pick<ValidationContext, "departures" | "ids">;

export type ReservationAction =
  | { readonly type: "chooseSlot"; readonly slot: Slot; readonly id: string; readonly live: Live }
  | { readonly type: "chooseDeparture"; readonly id: string; readonly live: Live }
  | {
      readonly type: "setGuest";
      readonly field: GuestField;
      readonly value: GuestDetails[GuestField];
      readonly live: Live;
    }
  | { readonly type: "blur"; readonly field: FieldName; readonly live: Live }
  | { readonly type: "reveal"; readonly errors: FormErrors }
  | { readonly type: "markUnavailable"; readonly id: string; readonly reason: string }
  | { readonly type: "setAttempt"; readonly attempt: Attempt | null };

export const initialState = (draft: Draft, attempt: Attempt | null): ReservationState => ({
  chosen: draft,
  attempt,
  errors: {},
  unavailable: {},
  focus: null,
});

/**
 * Until the visitor picks a flight, the first one in the planned season
 * that can take the party is picked for them. Derived, not stored, so it
 * follows the season and the seats; once the API has refused a flight
 * nothing is picked silently again.
 */
export function suggestedDeparture(
  chosen: Draft,
  unavailable: ReservationState["unavailable"],
  departures: readonly Departure[] | null,
): string | null {
  if (chosen.departureId || Object.keys(unavailable).length > 0 || !departures) return null;
  const { guests } = partyOf(chosen.mission);
  return departuresIn(seasonOf(chosen.mission), departures).find((departure) => canBoard(departure, guests))?.id ?? null;
}

/** The draft the page shows: the visitor's, with the suggested flight filled in. */
export function draftOf(state: ReservationState, departures: readonly Departure[] | null): Draft {
  const suggested = suggestedDeparture(state.chosen, state.unavailable, departures);
  return suggested ? { ...state.chosen, departureId: suggested } : state.chosen;
}

const contextOf = (state: ReservationState, live: Live): ValidationContext => ({ ...live, unavailable: state.unavailable });

const isEmpty = (value: string | boolean): boolean => (typeof value === "string" ? value.trim() === "" : !value);

/**
 * A change to the draft. It starts from the draft as shown, so a suggested
 * flight becomes the visitor's own once they change anything; any field
 * already showing an error is checked again, so it clears once it's fixed.
 */
function edit(state: ReservationState, live: Live, change: (draft: Draft) => Draft): ReservationState {
  const next = change(draftOf(state, live.departures));
  const context = contextOf(state, live);
  const errors: FormErrors = {};
  for (const field of Object.keys(state.errors) as FieldName[]) {
    const error = validateField(field, next, context);
    if (error) errors[field] = error;
  }
  return { ...state, chosen: next, errors };
}

export function reservationReducer(state: ReservationState, action: ReservationAction): ReservationState {
  switch (action.type) {
    case "chooseSlot":
      return edit(state, action.live, (draft) => ({ ...draft, mission: withChoice(draft.mission, action.slot, action.id) }));

    case "chooseDeparture":
      return edit(state, action.live, (draft) => {
        // Choosing a date keeps the mission's season true to it.
        const departure = findDeparture(action.live.departures, action.id);
        const season = departure ? seasonOfLaunch(departure.launchDate)?.id : undefined;
        return {
          ...draft,
          departureId: action.id,
          mission: season ? withChoice(draft.mission, "season", season) : draft.mission,
        };
      });

    case "setGuest":
      return edit(state, action.live, (draft) => ({ ...draft, guest: { ...draft.guest, [action.field]: action.value } }));

    case "blur": {
      // A field the visitor has typed into (or that already shows an error) is checked.
      const draft = draftOf(state, action.live.departures);
      const value = action.field in draft.guest ? draft.guest[action.field as GuestField] : "";
      if (isEmpty(value) && !state.errors[action.field]) return state;
      const error = validateField(action.field, draft, contextOf(state, action.live));
      const rest = { ...state.errors };
      delete rest[action.field];
      return { ...state, errors: error ? { ...rest, [action.field]: error } : rest };
    }

    case "reveal": {
      const field = firstErrorField(action.errors);
      return {
        ...state,
        errors: { ...state.errors, ...action.errors },
        focus: field ? { field } : state.focus,
      };
    }

    case "markUnavailable":
      return {
        ...state,
        unavailable: { ...state.unavailable, [action.id]: action.reason },
        chosen: state.chosen.departureId === action.id ? { ...state.chosen, departureId: null } : state.chosen,
      };

    case "setAttempt":
      return { ...state, attempt: action.attempt };
  }
}
