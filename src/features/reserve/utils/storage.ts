import { z } from "zod";
import { missionQuery, namesMission, parseMission, type SearchParamsLike } from "@/domain/mission";
import { guessCountry } from "./countries";
import { type Draft, emptyGuest, type GuestDetails } from "../form";

/**
 * The draft lives in sessionStorage: it survives a reload, a trip back to
 * the landing page and a failed request, and is gone when the tab closes.
 * It is the visitor's own data on their own device, and nothing in it
 * leaves the browser until they submit.
 */

const KEY = "veyra:reserve";

/** One booking attempt's idempotency key, and the body it was made for. */
export type Attempt = { readonly key: string; readonly fingerprint: string };

const text = z.string().max(2000).catch("");
const flag = z.boolean().catch(false);

const storedSchema = z.object({
  /** The mission as its /reserve query string, so it is parsed by the planner's own rules. */
  mission: z.string().max(500).catch(""),
  departureId: z.string().max(64).nullable().catch(null),
  guest: z
    .object({
      fullName: text,
      email: text,
      phoneCountry: text,
      phoneNumber: text,
      dateOfBirth: text,
      nationality: text,
      medicalDeclaration: flag,
      acceptTerms: flag,
      requests: text,
    } satisfies Record<keyof GuestDetails, z.ZodType>)
    .catch(emptyGuest),
  attempt: z.object({ key: z.string(), fingerprint: z.string() }).nullable().catch(null),
});

type Stored = z.infer<typeof storedSchema>;


function read(): Stored | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = storedSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    // Storage blocked or malformed JSON: start afresh.
    return null;
  }
}

/**
 * The draft to open with. A mission in the URL (from the planner or a
 * mission card) wins over the stored one; the stored guest details and
 * flight are kept either way.
 */
export function loadDraft(params: SearchParamsLike): { readonly draft: Draft; readonly attempt: Attempt | null } {
  const stored = read();
  const mission = namesMission(params) || !stored ? parseMission(params) : parseMission(new URLSearchParams(stored.mission));
  const guest = stored?.guest ?? emptyGuest;
  return {
    draft: {
      mission,
      departureId: stored?.departureId ?? null,
      guest: guest.phoneCountry ? guest : { ...guest, phoneCountry: guessCountry() },
    },
    attempt: stored?.attempt ?? null,
  };
}

export function saveDraft(draft: Draft, attempt: Attempt | null): void {
  const stored: Stored = {
    mission: missionQuery(draft.mission),
    departureId: draft.departureId,
    guest: draft.guest,
    attempt,
  };
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    // Private mode or a full quota: the flow still works, it just won't survive a reload.
  }
}

/** Called once a seat is held: the next visit starts clean. */
export function clearDraft(): void {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
