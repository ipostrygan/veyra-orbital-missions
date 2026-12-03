"use client";

import { resetConsent } from "./hooks/useConsent";

/** Reopens the consent banner. */
export function ConsentLink({ className }: { readonly className?: string }) {
  return (
    <button type="button" onClick={resetConsent} className={className}>
      Cookie preferences
    </button>
  );
}
