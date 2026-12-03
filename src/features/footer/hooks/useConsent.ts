"use client";

import { useSyncExternalStore } from "react";

/**
 * The visitor's answer to the consent banner, kept in localStorage.
 * "unknown" on the server and before hydration, so the banner never
 * renders into static HTML; null once read and not yet answered.
 * Nothing is loaded on "granted" yet: this is the switch analytics will read.
 */
export type Consent = "granted" | "denied";
type Snapshot = Consent | null | "unknown";

const KEY = "veyra:consent";
const listeners = new Set<() => void>();

function read(): Consent | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

function write(value: Consent | null): void {
  try {
    if (value) localStorage.setItem(KEY, value);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable (privacy mode): the banner asks again next visit.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab answered.
  const onStorage = (event: StorageEvent) => event.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useConsent(): Snapshot {
  return useSyncExternalStore(subscribe, read, () => "unknown" as const);
}

export const setConsent = (value: Consent): void => write(value);

/** Forget the answer, so the banner shows again ("Cookie preferences"). */
export const resetConsent = (): void => write(null);
