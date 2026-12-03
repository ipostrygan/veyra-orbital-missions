"use client"

import { useRef, useState } from "react"
import { useCountTo } from "@/hooks/useCountTo"

type CountToProps = {
  readonly value: number
  /** Must be stable (module scope). */
  readonly format: (value: number) => string
  readonly className?: string
}

/** A figure that rolls to each new value. React renders only the first one. */
export function CountTo({ value, format, className }: CountToProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const [initial] = useState(() => format(value))
  useCountTo(ref, value, format)
  return (
    <span ref={ref} className={className}>
      {initial}
    </span>
  )
}
