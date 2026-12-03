"use client"

import { useRef, useState } from "react"
import type { Reservation } from "@/contracts"
import type { Manifest } from "@/hooks/useManifest"
import { createReservation, unavailable } from "@/lib/api"
import { earliestStep, toReservationInput } from "../utils/form"
import { outcomeFor, type SoldOutNotice } from "../utils/holdOutcome"
import type { ReservationForm } from "./useReservation"

export type HoldStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "sending" }
  /** Nothing was lost: the draft and the idempotency key are kept, so a retry can't book twice. */
  | { readonly kind: "failed", readonly message: string }
  | { readonly kind: "held", readonly reservation: Reservation }

/** What holding a seat reads from the form, and the commands it may give it. */
export type HoldForm = Pick<
  ReservationForm,
  "draft" | "context" | "attempt" | "setAttempt" | "check" | "reveal" | "goTo" | "markUnavailable" | "finish"
>

/**
 * Submits the reservation. One idempotency key per body: a retry of the
 * same details (a double click, a dropped connection, a reload mid-request)
 * reuses it, so the server replays the first booking instead of making a
 * second. A changed body, or an answer that proves nothing was booked
 * (422, 409), gets a fresh key next time. What each refusal means for the
 * form is `outcomeFor`; this hook only carries it out.
 */
export function useHoldSeat(
  { draft, context, attempt, setAttempt, check, reveal, goTo, markUnavailable, finish }: HoldForm,
  { ids, reload }: Pick<Manifest, "ids" | "reload">,
) {
  const [status, setStatus] = useState<HoldStatus>({ kind: "idle" })
  const [notice, setNotice] = useState<SoldOutNotice | null>(null)
  const sending = useRef(false)

  const submit = async () => {
    // Locked from the first click, since checking the form is async too.
    if (sending.current) return
    sending.current = true
    try {
      await hold()
    } finally {
      // Always released, or the button would stay locked until a reload.
      sending.current = false
    }
  }

  const hold = async () => {
    const found = await check("confirm")
    const step = earliestStep(found)
    if (step) {
      goTo(step)
      reveal(found)
      return
    }
    const input = toReservationInput(draft, ids)
    if (!input) {
      reload()
      setStatus({ kind: "failed", message: unavailable.message })
      return
    }

    const fingerprint = JSON.stringify(input)
    const current = attempt?.fingerprint === fingerprint ? attempt : { key: crypto.randomUUID(), fingerprint }
    setAttempt(current)
    setNotice(null)
    setStatus({ kind: "sending" })
    let result: Awaited<ReturnType<typeof createReservation>>
    try {
      result = await createReservation(input, current.key)
    } catch {
      // createReservation answers failures as values; this is only for a bug
      // that throws. The key is kept, so a retry can't book twice.
      setStatus({ kind: "failed", message: unavailable.message })
      return
    }

    if (result.ok) {
      finish()
      setStatus({ kind: "held", reservation: result.data })
      // A reload now shows the held seat (fetched by reference), not an empty form.
      window.history.replaceState(null, "", `?held=${result.data.reference}`)
      return
    }

    const { outcome, keepKey } = outcomeFor(result.error, input, context.departures)
    if (!keepKey) setAttempt(null)
    switch (outcome.kind) {
      case "fix":
        setStatus({ kind: "idle" })
        goTo(outcome.step)
        reveal(outcome.errors)
        return
      case "flightLost":
        if (outcome.unavailable) markUnavailable(outcome.unavailable.id, outcome.unavailable.reason)
        reveal(outcome.errors)
        setNotice(outcome.notice)
        setStatus({ kind: "idle" })
        reload()
        goTo("date")
        return
      case "failed":
        setStatus({ kind: "failed", message: outcome.message })
    }
  }

  const dismiss = () => setStatus({ kind: "idle" })

  return { status, notice, submit, dismiss } as const
}
