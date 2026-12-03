"use client"

import type { ElementType } from "react"
import { useWordReveal } from "@/hooks/useWordReveal"
import { SplitWords } from "./SplitWords"

type RevealWordsProps = {
  readonly as?: ElementType
  readonly text: string
  readonly className?: string
}

/** Paragraph whose words brighten from muted to full as it scrolls through. */
export function RevealWords({ as: Tag = "p", text, className }: RevealWordsProps) {
  const ref = useWordReveal<HTMLElement>()
  return (
    <Tag ref={ref} className={className}>
      <SplitWords text={text} />
    </Tag>
  )
}
