"use client"

import type { ElementType } from "react"
import { useMaskReveal } from "@/hooks/useMaskReveal"

type MaskTextProps = {
  readonly as?: ElementType
  /** One entry per visual line; each is masked and revealed in turn. */
  readonly lines: readonly string[]
  readonly trigger?: "mount" | "scroll"
  readonly delay?: number
  readonly id?: string
  readonly className?: string
}

/**
 * Display text revealed line by line from behind a mask.
 * Lines are explicit rather than measured, so the layout is stable at SSR.
 */
export function MaskText({ as: Tag = "h2", lines, trigger, delay, id, className }: MaskTextProps) {
  const ref = useMaskReveal<HTMLElement>({ trigger, delay })
  return (
    <Tag ref={ref} id={id} className={className}>
      {lines.map((line, index) => (
        <span key={index} className="mask-line">
          <span className="block will-change-transform">{line}</span>
        </span>
      ))}
    </Tag>
  )
}
