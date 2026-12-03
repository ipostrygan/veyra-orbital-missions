"use client";

import { type ReactNode, useEffect, useState } from "react";
import { type Reservation, referenceSchema } from "@/contracts";
import { CtaButton, CtaLink } from "@/components/ui/CtaLink";
import { Label } from "@/components/ui/Label";
import { getReservation } from "@/lib/api";
import { Success } from "./Success";

type State =
  | { readonly kind: "loading" }
  | { readonly kind: "found"; readonly reservation: Reservation }
  | { readonly kind: "missing" }
  | { readonly kind: "failed"; readonly message: string };

/**
 * /reserve?held=VO-31-XXXX: the held seat after a reload, a shared link or
 * the .ics link, fetched by reference from the public lookup.
 */
export function HeldReservation({ reference }: { readonly reference: string }) {
  const parsed = referenceSchema.safeParse(reference);
  const [state, setState] = useState<State>({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!parsed.success) return;
    let cancelled = false;
    const load = async (reference: string) => {
      const result = await getReservation(reference);
      if (cancelled) return;
      if (result.ok) setState({ kind: "found", reservation: result.data });
      else if (result.status === 404 || result.status === 422) setState({ kind: "missing" });
      else setState({ kind: "failed", message: result.error.message });
    };
    void load(parsed.data);
    return () => {
      cancelled = true;
    };
  }, [parsed.success, parsed.data, attempt]);

  if (!parsed.success || state.kind === "missing") {
    return (
      <Notice title="No reservation under that reference.">
        <p className="max-w-prose text-lg text-fg-muted">
          References look like VO-31-7KQ2. Check the one in your email, or start again.
        </p>
        <CtaLink href="/reserve">Start a reservation</CtaLink>
      </Notice>
    );
  }
  if (state.kind === "failed") {
    return (
      <Notice title="We couldn't reach the manifest.">
        <p className="max-w-prose text-lg text-fg-muted">{state.message}</p>
        <CtaButton
          variant="ghost"
          onClick={() => {
            setState({ kind: "loading" });
            setAttempt((current) => current + 1);
          }}
        >
          Try again
        </CtaButton>
      </Notice>
    );
  }
  if (state.kind === "loading") {
    return (
      <div aria-busy="true" className="flex flex-col gap-10">
        <span role="status" className="sr-only">
          Looking up {parsed.data}
        </span>
        <span className="skeleton h-3 w-56" />
        <span className="skeleton h-[clamp(5rem,14vw,16rem)] w-full max-w-3xl" />
        <span className="skeleton h-10 w-64" />
      </div>
    );
  }
  return <Success reservation={state.reservation} />;
}

function Notice({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section aria-labelledby="held-notice" className="flex flex-col items-start gap-8">
      <Label tone="accent">Reservation</Label>
      <h1 id="held-notice" className="max-w-[18ch] font-serif text-quote italic">
        {title}
      </h1>
      {children}
    </section>
  );
}
