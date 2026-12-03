import type { FieldError, FieldErrors, Resolver } from "react-hook-form"
import type { z } from "zod"
import { type Departure, type ReservationInput, reservationFields } from "@/contracts"
import { findDeparture, type Mission, partyOf, suiteOf, tierOf } from "@/domain/mission"
import type { CatalogIds } from "@/domain/manifest"
import { formatCount } from "@/lib/format"
import { findCountry } from "./countries"
import { type StepId, stepIds } from "./steps"

/**
 * The reservation as the visitor fills it in. Every value is a plain string
 * or boolean, exactly as the controls hold it; `toReservationInput` turns
 * it into the API's body. Validation uses the API's own field schemas
 * (`reservationFields`), so the form and the server can never disagree.
 *
 * Two parts, each with one owner: the trip (mission and flight) is the
 * reservation reducer's, and the lead guest's details are React Hook
 * Form's, checked by `guestResolver` with the same rules.
 */

export type GuestDetails = {
  readonly fullName: string
  readonly email: string
  /** ISO code of the dialling country, e.g. "GB". */
  readonly phoneCountry: string
  /** The number without the country code. */
  readonly phoneNumber: string
  /** YYYY-MM-DD, as a date input gives it. */
  readonly dateOfBirth: string
  readonly nationality: string
  readonly medicalDeclaration: boolean
  readonly acceptTerms: boolean
  readonly requests: string
}

export type GuestField = keyof GuestDetails

export type Trip = {
  /** Tier, suite, party (the guest count), season and experience: the planner's model. */
  readonly mission: Mission
  readonly departureId: string | null
}

export type Draft = Trip & {
  readonly guest: GuestDetails
}

/** Everything that can carry an error, and the id of the control that gets focus for it. */
export type TripField = "departureId" | "tier" | "suite" | "guests"
export type FieldName = TripField | GuestField
export type FormErrors = Partial<Record<FieldName, string>>
export type TripErrors = Partial<Record<TripField, string>>

export const fieldId = (name: FieldName): string => `field-${name}`

export const emptyGuest: GuestDetails = {
  fullName: "",
  email: "",
  phoneCountry: "",
  phoneNumber: "",
  dateOfBirth: "",
  nationality: "",
  medicalDeclaration: false,
  acceptTerms: false,
  requests: "",
}

export const guestFields = Object.keys(emptyGuest) as readonly GuestField[]

export const isGuestField = (name: FieldName): name is GuestField => name in emptyGuest

/** Each step's fields, in the order they appear, so the first invalid one is focused. */
export const stepFields: Readonly<Record<StepId, readonly FieldName[]>> = {
  date: ["departureId"],
  cabin: ["tier", "suite"],
  guests: [
    "guests",
    "fullName",
    "email",
    "phoneCountry",
    "phoneNumber",
    "dateOfBirth",
    "nationality",
    "medicalDeclaration",
    "acceptTerms",
    "requests",
  ],
  confirm: [],
}

export const fieldStep = Object.fromEntries(
  stepIds.flatMap((step) => stepFields[step].map((field) => [field, step])),
) as Readonly<Record<FieldName, StepId>>

/** What validation knows beyond the draft: live seats, catalogue ids, and flights the API just refused. */
export type ValidationContext = {
  readonly departures: readonly Departure[] | null
  readonly ids: CatalogIds | null
  /** Departures the API turned down while booking, by id, with the reason. */
  readonly unavailable: Readonly<Record<string, string>>
}

export const noContext: ValidationContext = { departures: null, ids: null, unavailable: {} }

/* ------------------------------------------------------------------ */
/* Phone                                                               */
/* ------------------------------------------------------------------ */

/**
 * "+44" and "07946 0958" → "+4479460958". A number typed with its own
 * "+" wins over the chosen country. The national trunk zero is dropped,
 * except in Italy, where it is part of the number.
 */
export function fullPhone(guest: Pick<GuestDetails, "phoneCountry" | "phoneNumber">): string {
  const typed = guest.phoneNumber.trim()
  if (typed.startsWith("+")) return `+${typed.replace(/\D/g, "")}`
  const country = findCountry(guest.phoneCountry)
  let digits = typed.replace(/\D/g, "")
  if (guest.phoneCountry !== "IT") digits = digits.replace(/^0+/, "")
  return `+${country?.dial ?? ""}${digits}`
}

/**
 * The full number spaced for reading back: "+44 7946 0958". The country
 * code is split off by the chosen country's own dialling code; a number
 * typed with a different "+" code is shown unspaced rather than guessed at.
 */
export function formatPhone(guest: Pick<GuestDetails, "phoneCountry" | "phoneNumber">): string {
  const full = fullPhone(guest)
  const dial = findCountry(guest.phoneCountry)?.dial
  if (!dial || !full.startsWith(`+${dial}`)) return full
  const national = full.slice(dial.length + 1).replace(/^(\d{3,4})(\d+)$/, "$1 $2")
  return `+${dial} ${national}`
}

/* ------------------------------------------------------------------ */
/* Validation                                                          */
/* ------------------------------------------------------------------ */

const firstIssue = <T>(schema: z.ZodType<T>, value: unknown): string | undefined => {
  const result = schema.safeParse(value)
  return result.success ? undefined : result.error.issues[0]?.message
}

/** Plain words for an empty required control, before the format rules have anything to say. */
const whenEmpty: Partial<Record<GuestField, string>> = {
  fullName: "Enter your full name.",
  email: "Enter your email address.",
  phoneNumber: "Enter your phone number.",
  dateOfBirth: "Enter your date of birth.",
  nationality: "Choose your nationality.",
}

const guestRules: Readonly<Record<Exclude<GuestField, "phoneCountry" | "phoneNumber">, z.ZodType>> = {
  fullName: reservationFields.fullName,
  email: reservationFields.email,
  dateOfBirth: reservationFields.dateOfBirth,
  nationality: reservationFields.nationality,
  medicalDeclaration: reservationFields.medicalDeclaration,
  acceptTerms: reservationFields.acceptTerms,
  requests: reservationFields.requests,
}

const departureOf = (trip: Trip, context: ValidationContext): Departure | undefined =>
  findDeparture(context.departures, trip.departureId)

const seats = (count: number): string => formatCount(count, "seat", "seats")

/** One trip field's error, or undefined. Pure: the same trip and context always give the same answer. */
export function validateTrip(name: TripField, trip: Trip, context: ValidationContext): string | undefined {
  switch (name) {
    case "departureId": {
      const shape = firstIssue(reservationFields.departureId, trip.departureId ?? "")
      if (shape) return shape
      const refused = trip.departureId ? context.unavailable[trip.departureId] : undefined
      if (refused) return refused
      if (!context.departures) return undefined
      const departure = departureOf(trip, context)
      if (!departure) return "This flight is no longer listed. Choose another date."
      if (departure.status === "closed") return `${departure.code} is no longer taking reservations. Choose another date.`
      if (departure.status === "sold_out" || departure.seatsRemaining === 0)
        return `${departure.code} is sold out. Choose another date.`
      return undefined
    }
    case "tier": {
      const tier = tierOf(trip.mission)
      return context.ids && !context.ids.tierIds[tier.id]
        ? `${tier.name} isn't on the manifest yet. Choose another mission.`
        : undefined
    }
    case "suite":
      return undefined
    case "guests": {
      const { guests } = partyOf(trip.mission)
      const shape = firstIssue(reservationFields.guests, guests)
      if (shape) return shape
      const suite = suiteOf(trip.mission)
      const maxGuests = context.ids?.maxGuests[suite.cabinSlug]
      if (maxGuests !== undefined && guests > maxGuests)
        return `The ${suite.name.toLowerCase()} sleeps ${maxGuests}. Travel as one, or choose another suite.`
      const departure = departureOf(trip, context)
      if (departure && departure.status === "open" && departure.seatsRemaining < guests)
        return `${departure.code} has ${seats(departure.seatsRemaining)} left. Travel as one, or choose another date.`
      return undefined
    }
  }
}

/** One of the lead guest's fields: its error, or undefined. Needs nothing beyond the details themselves. */
export function validateGuest(name: GuestField, guest: GuestDetails): string | undefined {
  switch (name) {
    case "phoneCountry":
      return findCountry(guest.phoneCountry) ? undefined : "Choose a country code."
    case "phoneNumber": {
      if (!guest.phoneNumber.trim()) return whenEmpty.phoneNumber
      return firstIssue(reservationFields.phone, fullPhone(guest)) === undefined
        ? undefined
        : "Check the number: 6 to 14 digits, without the country code."
    }
    default: {
      const value = guest[name]
      const empty = whenEmpty[name]
      if (empty && typeof value === "string" && !value.trim()) return empty
      return firstIssue(guestRules[name], value)
    }
  }
}

/** One field's error, whichever part of the draft it belongs to. */
export function validateField(name: FieldName, draft: Draft, context: ValidationContext): string | undefined {
  return isGuestField(name) ? validateGuest(name, draft.guest) : validateTrip(name, draft, context)
}

/**
 * React Hook Form's resolver for the lead guest: `validateGuest` over every
 * field, so a blur, a change and a submit give the same answers as the API.
 */
export const guestResolver: Resolver<GuestDetails> = (values) => {
  const errors: Partial<Record<GuestField, FieldError>> = {}
  for (const field of guestFields) {
    const message = validateGuest(field, values)
    if (message) errors[field] = { type: "validate", message }
  }
  return Object.keys(errors).length > 0 ? { values: {}, errors } : { values, errors: {} }
}

/** RHF's errors as the form shows them: a message per field. */
export function guestMessages(errors: FieldErrors<GuestDetails>): FormErrors {
  const messages: FormErrors = {}
  for (const field of guestFields) {
    const message = errors[field]?.message
    if (message) messages[field] = message
  }
  return messages
}

/** Every error on one step. The confirm step checks all of them. */
export function validateStep(step: StepId, draft: Draft, context: ValidationContext): FormErrors {
  const fields = step === "confirm" ? (Object.keys(fieldStep) as FieldName[]) : stepFields[step]
  const errors: FormErrors = {}
  for (const field of fields) {
    const error = validateField(field, draft, context)
    if (error) errors[field] = error
  }
  return errors
}

/** The first step with an error, or "confirm" when the first three are complete. */
export function firstIncompleteStep(draft: Draft, context: ValidationContext): StepId {
  return (
    stepIds.find((step) => step !== "confirm" && Object.keys(validateStep(step, draft, context)).length > 0) ??
    "confirm"
  )
}

/** The first field of a set of errors in page order, for focus. */
export function firstErrorField(errors: FormErrors): FieldName | undefined {
  return (Object.keys(fieldStep) as FieldName[]).find((field) => errors[field])
}

/* ------------------------------------------------------------------ */
/* To and from the API                                                 */
/* ------------------------------------------------------------------ */

/** The API's body, or null while something it can't do without is missing. */
export function toReservationInput(draft: Draft, ids: CatalogIds | null): ReservationInput | null {
  const tierId = ids?.tierIds[draft.mission.tier]
  const { guest } = draft
  if (!ids || !tierId || !draft.departureId || !guest.medicalDeclaration || !guest.acceptTerms) return null
  return {
    departureId: draft.departureId,
    cabinTypeId: ids.cabinIds[suiteOf(draft.mission).cabinSlug],
    tierId,
    guests: partyOf(draft.mission).guests,
    fullName: guest.fullName,
    email: guest.email,
    phone: fullPhone(guest),
    dateOfBirth: guest.dateOfBirth,
    nationality: guest.nationality,
    medicalDeclaration: guest.medicalDeclaration,
    acceptTerms: guest.acceptTerms,
    requests: guest.requests,
  }
}

/** The API names fields after its body; the form after its controls. */
const fromServer: Readonly<Record<string, FieldName>> = {
  departureId: "departureId",
  cabinTypeId: "suite",
  tierId: "tier",
  guests: "guests",
  fullName: "fullName",
  email: "email",
  phone: "phoneNumber",
  dateOfBirth: "dateOfBirth",
  nationality: "nationality",
  medicalDeclaration: "medicalDeclaration",
  acceptTerms: "acceptTerms",
  requests: "requests",
}

/** A 422's `fields`, keyed by the form's controls. Fields the form doesn't know are dropped. */
export function fromServerFields(fields: Readonly<Record<string, string>>): FormErrors {
  const errors: FormErrors = {}
  for (const [key, message] of Object.entries(fields)) {
    const field = fromServer[key]
    if (field) errors[field] ??= message
  }
  return errors
}

/** The earliest step that holds any of these errors. */
export function earliestStep(errors: FormErrors): StepId | undefined {
  const field = firstErrorField(errors)
  return field ? fieldStep[field] : undefined
}
