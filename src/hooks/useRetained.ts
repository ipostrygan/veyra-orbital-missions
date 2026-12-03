"use client"

import { useState } from "react"

/**
 * The last non-null `value`. Lets a closing panel keep its content while
 * its exit plays, instead of emptying the moment its subject goes away.
 */
export function useRetained<T>(value: T | null): T | null {
  const [retained, setRetained] = useState<T | null>(value)
  // Adjusting state during render: React's pattern for state derived from props.
  if (value !== null && value !== retained) setRetained(value)
  return value ?? retained
}
