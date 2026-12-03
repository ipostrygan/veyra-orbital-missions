import type { ComponentPropsWithoutRef } from "react"
import { cn } from "@/lib/cn"
import { formatIndex } from "@/lib/time"

type LabelProps = ComponentPropsWithoutRef<"span"> & {
  readonly tone?: "muted" | "subtle" | "accent"
}

const tones = {
  muted: "text-fg-muted",
  subtle: "text-fg-subtle",
  accent: "text-accent",
} as const

/** Uppercase mono label: telemetry, coordinates, metadata. */
export function Label({ tone = "subtle", className, ...props }: LabelProps) {
  return <span {...props} className={cn("label-mono", tones[tone], className)} />
}

/** Chapter index like "001 / ’31". */
export function IndexLabel({ index, className }: { readonly index: number, readonly className?: string }) {
  return <Label className={cn("whitespace-nowrap tabular-nums", className)}>{formatIndex(index)}</Label>
}

/** Live-state marker: a small pulsing accent dot. */
export function LiveDot({ className }: { readonly className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex size-1.5", className)}>
      <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
      <span className="relative size-1.5 rounded-full bg-accent" />
    </span>
  )
}
