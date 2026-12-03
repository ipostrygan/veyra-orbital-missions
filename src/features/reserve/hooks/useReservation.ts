"use client"

import { useSearchParams } from "next/navigation"
import { useEffect, useMemo, useReducer, useRef, useState } from "react"
import { useForm, useFormState, useWatch } from "react-hook-form"
import type { Slot } from "@/domain/mission"
import type { Manifest } from "@/hooks/useManifest"
import { prefersReducedMotion } from "@/lib/motion"
import {
  type Draft,
  type FormErrors,
  fieldId,
  firstIncompleteStep,
  type GuestDetails,
  guestFields,
  guestMessages,
  guestResolver,
  noContext,
  type ValidationContext,
  validateStep,
} from "../utils/form"
import { initialState, type Live, reservationReducer, tripOf } from "../utils/reservationState"
import { type Attempt, clearDraft, loadDraft, saveDraft } from "../utils/storage"
import { parseStep, STEP_PARAM, type StepId, stepAt, stepHref, stepIndex } from "../utils/steps"

/**
 * The reservation being filled in: the draft, its errors and the current
 * step. The URL holds the step (pushState, so Back walks the steps) and the
 * mission; the draft is mirrored to sessionStorage on every change.
 *
 * The draft has two owners. The trip (mission, flight) is
 * `reservationReducer`'s. The lead guest's details are React Hook Form's:
 * registered, uncontrolled inputs checked by `guestResolver`, first when a
 * field is left and then on every change. Errors and focus are merged here,
 * so the steps see one set of errors.
 */
export function useReservation(manifest: Manifest) {
  const params = useSearchParams()
  const [saved] = useState(() => loadDraft(params))
  const [state, dispatch] = useReducer(reservationReducer, saved, ({ draft, attempt }) =>
    initialState({ mission: draft.mission, departureId: draft.departureId }, attempt),
  )
  const { attempt, unavailable, focus } = state

  const guestForm = useForm<GuestDetails>({
    defaultValues: saved.draft.guest,
    resolver: guestResolver,
    mode: "onTouched",
    reValidateMode: "onChange",
    // Focus is ours: the first error can be on a step that hasn't mounted yet.
    shouldFocusError: false,
  })
  const { control, register, setError, handleSubmit } = guestForm
  // A copy: RHF's values object is mutated in place, so returning it as is would never re-render.
  const guest = useWatch({ control, compute: (values) => ({ ...values }) })
  const { errors: guestErrors } = useFormState({ control })

  const live: Live = useMemo(
    () => ({ departures: manifest.departures, ids: manifest.ids }),
    [manifest.departures, manifest.ids],
  )
  const trip = useMemo(() => tripOf(state, live.departures), [state, live.departures])
  const draft: Draft = useMemo(() => ({ ...trip, guest }), [trip, guest])
  const errors: FormErrors = { ...state.errors, ...guestMessages(guestErrors) }
  const context: ValidationContext = useMemo(() => ({ ...live, unavailable }), [live, unavailable])

  // The step asked for, unless an earlier one is incomplete: a deep link to
  // ?step=confirm with an empty draft opens the first step that needs work.
  // Only the shape of the draft is checked here, so live seat counts
  // arriving never move the visitor; those are checked on Continue.
  const requested = parseStep(params.get(STEP_PARAM))
  const reachable = firstIncompleteStep(draft, { ...noContext, unavailable })
  const step = stepIndex(requested) <= stepIndex(reachable) ? requested : reachable
  const held = params.has("held")

  // Keep the URL true to the step and mission without adding history entries.
  useEffect(() => {
    if (held) return
    const query = stepHref(draft.mission, step)
    if (window.location.search !== query) window.history.replaceState(null, "", query)
  }, [draft.mission, step, held])

  // Once the seat is held the draft is cleared, and must not be written back.
  const finished = useRef(false)
  useEffect(() => {
    if (!finished.current) saveDraft(draft, attempt)
  }, [draft, attempt])

  /** The seat is held: forget the draft and its key for good. */
  const finish = () => {
    finished.current = true
    clearDraft()
  }

  // Focus moves after the error has rendered, so it is announced with the
  // field. If the error is on another step, it waits for that step to mount.
  const focused = useRef<object | null>(null)
  useEffect(() => {
    if (!focus || focused.current === focus) return
    const control = document.getElementById(fieldId(focus.field))
    if (!control) return
    focused.current = focus
    control.focus({ preventScroll: true })
    control.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" })
  }, [focus, step])

  const goTo = (target: StepId) => {
    if (target === step) return
    window.history.pushState(null, "", stepHref(draft.mission, target))
  }

  const chooseSlot = (slot: Slot, id: string) => dispatch({ type: "chooseSlot", slot, id, live })
  const chooseDeparture = (id: string) => dispatch({ type: "chooseDeparture", id, live })
  /** Shows errors (the lead guest's through RHF, so they clear as they are fixed) and focuses the first. */
  const reveal = (found: FormErrors) => {
    for (const field of guestFields) {
      const message = found[field]
      if (message) setError(field, { type: "validate", message })
    }
    dispatch({ type: "reveal", errors: found })
  }
  /** A flight the API turned down: marked on step 1 and deselected. */
  const markUnavailable = (id: string, reason: string) => dispatch({ type: "markUnavailable", id, reason })
  const setAttempt = (next: Attempt | null) => dispatch({ type: "setAttempt", attempt: next })

  /**
   * Every error on a step. Where the step holds the lead guest's details it
   * goes through RHF's submit first, so from then on each of those fields
   * is checked as it changes, not only when it is left.
   */
  const check = async (target: StepId): Promise<FormErrors> => {
    if (target === "guests" || target === "confirm") await handleSubmit(() => undefined)()
    return validateStep(target, draft, context)
  }

  /** Validates the step; moves on if it's complete, otherwise shows its errors. */
  const next = async () => {
    const found = await check(step)
    if (Object.keys(found).length > 0) {
      reveal(found)
      return
    }
    goTo(stepAt(stepIndex(step) + 1).id)
  }

  return {
    draft,
    errors,
    step,
    reachable,
    context,
    attempt,
    setAttempt,
    goTo,
    next,
    chooseSlot,
    chooseDeparture,
    register,
    check,
    reveal,
    markUnavailable,
    finish,
  } as const
}

export type ReservationForm = ReturnType<typeof useReservation>
