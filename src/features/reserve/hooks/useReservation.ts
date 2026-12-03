"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react";
import type { Slot } from "@/domain/mission";
import type { Manifest } from "@/domain/useManifest";
import { prefersReducedMotion } from "@/lib/motion";
import {
  type FieldName,
  type FormErrors,
  fieldId,
  firstIncompleteStep,
  type GuestDetails,
  type GuestField,
  noContext,
  type ValidationContext,
  validateStep,
} from "../utils/form";
import { draftOf, initialState, type Live, reservationReducer } from "../utils/reservationState";
import { type Attempt, clearDraft, loadDraft, saveDraft } from "../utils/storage";
import { parseStep, STEP_PARAM, type StepId, stepAt, stepHref, stepIndex } from "../utils/steps";

/**
 * The reservation being filled in: the draft, its errors and the current
 * step. The URL holds the step (pushState, so Back walks the steps) and the
 * mission; the draft is mirrored to sessionStorage on every change. The
 * state itself is `reservationReducer`; the callbacks here only dispatch,
 * so typing in a field doesn't remake them.
 */
export function useReservation(manifest: Manifest) {
  const params = useSearchParams();
  const [state, dispatch] = useReducer(reservationReducer, params, (initial) => {
    const { draft, attempt } = loadDraft(initial);
    return initialState(draft, attempt);
  });
  const { attempt, errors, unavailable, focus } = state;

  const live: Live = useMemo(
    () => ({ departures: manifest.departures, ids: manifest.ids }),
    [manifest.departures, manifest.ids],
  );
  const draft = useMemo(() => draftOf(state, live.departures), [state, live.departures]);
  const context: ValidationContext = useMemo(() => ({ ...live, unavailable }), [live, unavailable]);

  // The step asked for, unless an earlier one is incomplete: a deep link to
  // ?step=confirm with an empty draft opens the first step that needs work.
  // Only the shape of the draft is checked here, so live seat counts
  // arriving never move the visitor; those are checked on Continue.
  const requested = parseStep(params.get(STEP_PARAM));
  const reachable = firstIncompleteStep(draft, { ...noContext, unavailable });
  const step = stepIndex(requested) <= stepIndex(reachable) ? requested : reachable;
  const held = params.has("held");

  // Keep the URL true to the step and mission without adding history entries.
  useEffect(() => {
    if (held) return;
    const query = stepHref(draft.mission, step);
    if (window.location.search !== query) window.history.replaceState(null, "", query);
  }, [draft.mission, step, held]);

  // Once the seat is held the draft is cleared, and must not be written back.
  const finished = useRef(false);
  useEffect(() => {
    if (!finished.current) saveDraft(draft, attempt);
  }, [draft, attempt]);

  /** The seat is held: forget the draft and its key for good. */
  const finish = useCallback(() => {
    finished.current = true;
    clearDraft();
  }, []);

  // Focus moves after the error has rendered, so it is announced with the
  // field. If the error is on another step, it waits for that step to mount.
  const focused = useRef<object | null>(null);
  useEffect(() => {
    if (!focus || focused.current === focus) return;
    const control = document.getElementById(fieldId(focus.field));
    if (!control) return;
    focused.current = focus;
    control.focus({ preventScroll: true });
    control.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [focus, step]);

  const goTo = useCallback(
    (target: StepId) => {
      if (target === step) return;
      window.history.pushState(null, "", stepHref(draft.mission, target));
    },
    [draft.mission, step],
  );

  const chooseSlot = useCallback((slot: Slot, id: string) => dispatch({ type: "chooseSlot", slot, id, live }), [live]);
  const chooseDeparture = useCallback((id: string) => dispatch({ type: "chooseDeparture", id, live }), [live]);
  const setGuest = useCallback(
    <K extends GuestField>(field: K, value: GuestDetails[K]) => dispatch({ type: "setGuest", field, value, live }),
    [live],
  );
  /** On blur: a field the visitor has typed into (or that already shows an error) is checked. */
  const blur = useCallback((field: FieldName) => dispatch({ type: "blur", field, live }), [live]);
  /** Shows errors and focuses the first. */
  const reveal = useCallback((found: FormErrors) => dispatch({ type: "reveal", errors: found }), []);
  /** A flight the API turned down: marked on step 1 and deselected. */
  const markUnavailable = useCallback(
    (id: string, reason: string) => dispatch({ type: "markUnavailable", id, reason }),
    [],
  );
  const setAttempt = useCallback((next: Attempt | null) => dispatch({ type: "setAttempt", attempt: next }), []);

  /** Validates the step; moves on if it's complete, otherwise shows its errors. */
  const next = useCallback(() => {
    const found = validateStep(step, draft, context);
    if (Object.keys(found).length > 0) {
      reveal(found);
      return;
    }
    goTo(stepAt(stepIndex(step) + 1).id);
  }, [step, draft, context, reveal, goTo]);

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
    setGuest,
    blur,
    reveal,
    markUnavailable,
    finish,
  } as const;
}

export type ReservationForm = ReturnType<typeof useReservation>;
