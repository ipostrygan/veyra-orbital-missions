import type { CSSProperties, Ref } from "react"
import { cn } from "@/lib/cn"

type MapLabelProps = {
  readonly title: string
  readonly detail: string
  readonly ref?: Ref<HTMLDivElement>
  /** Which side of its point the tag sits on; neighbours take opposite sides. */
  readonly side?: "left" | "right" | "below"
  readonly style?: CSSProperties
  readonly className?: string
}

/**
 * A mono tag beside a point on the globe: "LAUNCH · MOJAVE" over its
 * coordinates, beside or below its point. The static chart places
 * it with `left`/`top`; the 3D scene writes `transform` every frame, which
 * composes with the CSS `translate` used here.
 */
export function MapLabel({ title, detail, side = "right", ref, style, className }: MapLabelProps) {
  return (
    <div
      ref={ref}
      style={style}
      className={cn(
        "label-mono pointer-events-none absolute top-0 left-0 flex flex-col whitespace-nowrap text-[0.625rem] sm:text-label",
        side === "right" && "translate-x-3 -translate-y-1/2",
        side === "left" && "-translate-x-[calc(100%+0.75rem)] -translate-y-1/2 items-end text-right",
        side === "below" && "-translate-x-1/2 translate-y-3 items-center text-center",
        className,
      )}
    >
      <span className="text-fg">{title}</span>
      <span className="text-fg-subtle tabular-nums">{detail}</span>
    </div>
  )
}
