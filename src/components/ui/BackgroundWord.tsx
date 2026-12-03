import type { Ref } from "react"
import { cn } from "@/lib/cn"

/**
 * Giant, faint word behind a chapter. Purely decorative. A long word can
 * set a smaller size with `[--bg-word-size:…]` in its className.
 */
export function BackgroundWord({
  children,
  className,
  ref,
}: {
  readonly children: string
  readonly className?: string
  /** For a scroll effect such as `useParallax`. */
  readonly ref?: Ref<HTMLSpanElement>
}) {
  return (
    <span
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute select-none whitespace-nowrap font-sans font-semibold",
        "text-[length:var(--bg-word-size,clamp(8rem,32vw,36rem))] leading-none tracking-[-0.06em] text-fg/[0.03]",
        className,
      )}
    >
      {children}
    </span>
  )
}
