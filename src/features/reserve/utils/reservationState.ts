import type { Departure } from "@/contracts"
import {
  canBoard,
  departuresIn,
  findDeparture,
  partyOf,
  seasonOf,
  seasonOfLaunch,
  type Slot,
  withChoice,
} from "@/domain/mission"
import {
  type FieldName,
  type FormErrors,
  firstErrorField,
  isGuestField,
  type Trip,
  type TripErrors,
  type TripField,
  type ValidationContext,
  validateTrip,
} from "./form"
import type { Attempt } from "./storage"

/**
 * The trip being booked, as a pure reducer: every change the visitor (or
 * the API) makes to the mission or the flight is an action, so the rules
 * here can be tested alone. The lead guest's details are React Hook Form's
 * (see `useReservation`), and so are their errors.
 */

export type ReservationState = {
  /** The trip as the visitor left it; `tripOf` adds the suggested flight. */
  readonly chosen: Trip
  readonly attempt: Attempt | null
  /** Errors on the trip's own fields. */
  readonly errors: TripErrors
  /** Flights the API refused while booking: marked on step 1, never offered again this visit. */
  readonly unavailable: Readonly<Record<string, string>>
  /** The field to focus once its error has rendered; a new object each time, so the same field can be focused again. */
  readonly focus: { readonly field: FieldName } | null
}

/** The live part of validation: departures and catalogue ids, as the manifest has them now. */
export type Live = Pick<ValidationContext, "departures" | "ids">

export type ReservationAction =
  | { readonly type: "chooseSlot", readonly slot: Slot, readonly id: string, readonly live: Live }
  | { readonly type: "chooseDeparture", readonly id: string, readonly live: Live }
  /** Errors to show and focus; the reducer keeps the trip's, RHF the lead guest's. */
  | { readonly type: "reveal", readonly errors: FormErrors }
  | { readonly type: "markUnavailable", readonly id: string, readonly reason: string }
  | { readonly type: "setAttempt", readonly attempt: Attempt | null }

export const initialState = (trip: Trip, attempt: Attempt | null): ReservationState => ({
  chosen: trip,
  attempt,
  errors: {},
  unavailable: {},
  focus: null,
})

/**
 * Until the visitor picks a flight, the first one in the planned season
 * that can take the party is picked for them. Derived, not stored, so it
 * follows the season and the seats; once the API has refused a flight
 * nothing is picked silently again.
 */
export function suggestedDeparture(
  chosen: Trip,
  unavailable: ReservationState["unavailable"],
  departures: readonly Departure[] | null,
): string | null {
  if (chosen.departureId || Object.keys(unavailable).length > 0 || !departures) return null
  const { guests } = partyOf(chosen.mission)
  return departuresIn(seasonOf(chosen.mission), departures).find((departure) => canBoard(departure, guests))?.id ?? null
}

/** The trip the page shows: the visitor's, with the suggested flight filled in. */
export function tripOf(state: ReservationState, departures: readonly Departure[] | null): Trip {
  const suggested = suggestedDeparture(state.chosen, state.unavailable, departures)
  return suggested ? { ...state.chosen, departureId: suggested } : state.chosen
}

const contextOf = (state: ReservationState, live: Live): ValidationContext => ({ ...live, unavailable: state.unavailable })

/**
 * A change to the trip. It starts from the trip as shown, so a suggested
 * flight becomes the visitor's own once they change anything; any field
 * already showing an error is checked again, so it clears once it's fixed.
 */
function edit(state: ReservationState, live: Live, change: (trip: Trip) => Trip): ReservationState {
  const next = change(tripOf(state, live.departures))
  const context = contextOf(state, live)
  const errors: TripErrors = {}
  for (const field of Object.keys(state.errors) as TripField[]) {
    const error = validateTrip(field, next, context)
    if (error) errors[field] = error
  }
  return { ...state, chosen: next, errors }
}

/** The trip's share of a set of errors. */
function tripErrorsOf(errors: FormErrors): TripErrors {
  const trip: TripErrors = {}
  for (const [field, message] of Object.entries(errors) as [FieldName, string][]) {
    if (!isGuestField(field)) trip[field] = message
  }
  return trip
}

export function reservationReducer(state: ReservationState, action: ReservationAction): ReservationState {
  switch (action.type) {
    case "chooseSlot":
      return edit(state, action.live, (trip) => ({ ...trip, mission: withChoice(trip.mission, action.slot, action.id) }))

    case "chooseDeparture":
      return edit(state, action.live, (trip) => {
        // Choosing a date keeps the mission's season true to it.
        const departure = findDeparture(action.live.departures, action.id)
        const season = departure ? seasonOfLaunch(departure.launchDate)?.id : undefined
        return {
          ...trip,
          departureId: action.id,
          mission: season ? withChoice(trip.mission, "season", season) : trip.mission,
        }
      })

    case "reveal": {
      const field = firstErrorField(action.errors)
      return {
        ...state,
        errors: { ...state.errors, ...tripErrorsOf(action.errors) },
        focus: field ? { field } : state.focus,
      }
    }

    case "markUnavailable":
      return {
        ...state,
        unavailable: { ...state.unavailable, [action.id]: action.reason },
        chosen: state.chosen.departureId === action.id ? { ...state.chosen, departureId: null } : state.chosen,
      }

    case "setAttempt":
      return { ...state, attempt: action.attempt }
  }
}
