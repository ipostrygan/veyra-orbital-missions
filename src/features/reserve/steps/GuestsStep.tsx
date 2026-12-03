"use client"

import { useState } from "react"
import type { UseFormRegister } from "react-hook-form"
import { MIN_GUEST_AGE } from "@/contracts"
import { Label } from "@/components/ui/Label"
import { cn } from "@/lib/cn"
import { type PartyId, parties } from "@/domain/mission"
import { findCountry, listCountries } from "../utils/countries"
import { CheckField, describedBy, Field, FieldMessages, fieldControl, Select, SelectField } from "../Field"
import { type FormErrors, fieldId, type GuestDetails, type GuestField } from "../utils/form"

type GuestsStepProps = {
  /** The current details, for what the step reads back (the dialling code, the character count). */
  readonly guest: GuestDetails
  readonly register: UseFormRegister<GuestDetails>
  readonly party: PartyId
  readonly errors: FormErrors
  readonly onParty: (party: PartyId) => void
}

/** The latest birthday that is old enough today, for the date input's `max`. */
function latestBirthday(): string {
  const today = new Date()
  today.setUTCFullYear(today.getUTCFullYear() - MIN_GUEST_AGE)
  return today.toISOString().slice(0, 10)
}

/**
 * Step 3: how many are flying, and the lead guest. The party is part of the
 * trip; the lead guest's fields are registered with React Hook Form. Errors
 * show when a field is left (not while typing) and clear as soon as it is
 * fixed. The rules are the API's own (`reservationFields`).
 */
export function GuestsStep({ guest, register, party, errors, onParty }: GuestsStepProps) {
  const countries = listCountries()
  const [maxBirthday] = useState(latestBirthday)
  const dial = findCountry(guest.phoneCountry)
  /** What every control shares: its id, RHF's wiring, and its error. */
  const control = (field: GuestField) => ({ id: fieldId(field), ...register(field), error: errors[field] })

  return (
    <div className="flex flex-col gap-14">
      <fieldset aria-describedby={describedBy(fieldId("guests"), true, errors.guests)} className="flex flex-col gap-4">
        <legend className="mb-4">
          <Label tone="muted">Guests</Label>
        </legend>
        <div className="grid grid-cols-2 gap-3">
          {parties.map((option) => (
            <label key={option.id} className="group cursor-pointer">
              <input
                type="radio"
                name="party"
                id={party === option.id ? fieldId("guests") : undefined}
                value={option.id}
                checked={party === option.id}
                onChange={() => onParty(option.id)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex h-16 items-center justify-between rounded-md border border-hairline bg-surface px-5",
                  "transition-[background-color,border-color,scale] duration-700 ease-out-expo group-active:scale-[0.98]",
                  "group-hover:border-hairline-strong peer-checked:border-hairline-strong peer-checked:bg-surface-2",
                  errors.guests && party === option.id && "border-accent peer-checked:border-accent",
                  "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent",
                  "[&_[data-dot]]:scale-0 peer-checked:[&_[data-dot]]:scale-100",
                )}
              >
                <span className="text-lg capitalize">{option.phrase}</span>
                <span aria-hidden className="grid size-4 place-items-center rounded-full border border-hairline-strong">
                  <span data-dot className="size-2 rounded-full bg-accent transition-[scale] duration-500 ease-out-expo" />
                </span>
              </span>
            </label>
          ))}
        </div>
        <FieldMessages
          id={fieldId("guests")}
          hint="The lead guest books; the concierge takes the second guest's details"
          error={errors.guests}
        />
      </fieldset>

      <fieldset className="grid gap-x-8 gap-y-9 sm:grid-cols-2">
        <legend className="mb-6">
          <Label tone="muted">Lead guest</Label>
        </legend>
        <Field {...control("fullName")} label="Full name" autoComplete="name" required className="sm:col-span-2" />
        <Field
          {...control("email")}
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          required
          className="sm:col-span-2"
        />

        {/* Phone: a country code and the number, read together as one field. */}
        <div role="group" aria-labelledby="phone-label" className="flex flex-col gap-1.5 sm:col-span-2">
          <span id="phone-label" className="label-mono text-fg-muted">
            Phone
          </span>
          <div className="grid grid-cols-[7.25rem_minmax(0,1fr)] gap-4">
            <span className="relative">
              <Select
                id={fieldId("phoneCountry")}
                {...register("phoneCountry")}
                aria-label="Country code"
                invalid={Boolean(errors.phoneCountry)}
                describedBy={errors.phoneCountry ? `${fieldId("phoneCountry")}-error` : undefined}
                autoComplete="tel-country-code"
                // The closed select shows the short "GB +44" overlaid below; the list shows full names.
                className="[&_select]:text-transparent"
              >
                <option value="" disabled>
                  Code
                </option>
                {countries.map((country) => (
                  <option key={country.code} value={country.code}>
                    {country.name} (+{country.dial})
                  </option>
                ))}
              </Select>
              <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 flex items-center text-lg tabular-nums">
                {dial ? (
                  <>
                    +{dial.dial}
                    <span className="label-mono ml-2 text-fg-subtle">{dial.code}</span>
                  </>
                ) : (
                  <span className="text-fg-subtle">Code</span>
                )}
              </span>
            </span>
            <input
              id={fieldId("phoneNumber")}
              {...register("phoneNumber")}
              type="tel"
              inputMode="tel"
              autoComplete="tel-national"
              aria-label="Phone number"
              placeholder="20 7946 0958"
              required
              aria-invalid={errors.phoneNumber ? true : undefined}
              aria-describedby={describedBy(fieldId("phoneNumber"), true, errors.phoneNumber)}
              className={fieldControl}
            />
          </div>
          <FieldMessages id={fieldId("phoneCountry")} error={errors.phoneCountry} />
          <FieldMessages
            id={fieldId("phoneNumber")}
            hint="For launch-day calls only"
            error={errors.phoneNumber}
          />
        </div>

        <Field
          {...control("dateOfBirth")}
          label="Date of birth"
          type="date"
          autoComplete="bday"
          max={maxBirthday}
          min="1916-01-01"
          required
          hint={`Every guest is ${MIN_GUEST_AGE} or older`}
          className="[&_input]:[color-scheme:dark]"
        />
        <SelectField
          {...control("nationality")}
          label="Nationality"
          required
          hint="As on your passport"
        >
          <option value="" disabled>
            Choose
          </option>
          {countries.map((country) => (
            <option key={country.code} value={country.code}>
              {country.name}
            </option>
          ))}
        </SelectField>
      </fieldset>

      <fieldset className="flex flex-col gap-5 border-t border-hairline pt-8">
        <legend className="sr-only">Declarations</legend>
        <CheckField {...control("medicalDeclaration")} required>
          To my knowledge every guest is in good health, and each will complete medical clearance with our
          flight surgeons before launch. A guest who isn&apos;t cleared is refunded in full.
        </CheckField>
        <CheckField {...control("acceptTerms")} required>
          I accept the terms of carriage. Holding a seat is free; the deposit is refundable until 90 days
          before launch.
        </CheckField>
      </fieldset>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={fieldId("requests")} className="label-mono flex justify-between gap-4 text-fg-muted">
          Anything we should know
          <span className="text-fg-subtle">Optional</span>
        </label>
        <textarea
          id={fieldId("requests")}
          {...register("requests")}
          rows={3}
          maxLength={900}
          aria-invalid={errors.requests ? true : undefined}
          aria-describedby={describedBy(fieldId("requests"), true, errors.requests)}
          placeholder="Dietary needs, an occasion, a song for launch"
          className={cn(fieldControl, "resize-y")}
        />
        <FieldMessages id={fieldId("requests")} hint={`${guest.requests.length} / 900`} error={errors.requests} />
      </div>
    </div>
  )
}
