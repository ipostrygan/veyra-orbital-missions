import type { ComponentPropsWithoutRef, ReactNode } from "react"
import { cn } from "@/lib/cn"

type CtaStyle = {
  readonly variant?: "accent" | "ghost"
  readonly size?: "md" | "sm"
  /** The square arrow button. Off for a quiet secondary link. */
  readonly arrow?: boolean
}

type CtaLinkProps = ComponentPropsWithoutRef<"a"> & CtaStyle
type CtaButtonProps = ComponentPropsWithoutRef<"button"> & CtaStyle

const sizes = {
  md: { pill: "h-12 px-6 text-sm", square: "size-12" },
  sm: { pill: "h-9 px-4 text-[0.8125rem]", square: "size-9" },
} as const

const root = "group inline-flex items-stretch gap-1 rounded-full outline-offset-4 select-none"

/**
 * Pill CTA with its square arrow button. One link, one focus target:
 * the arrow is decorative and moves with the pill on hover and press.
 */
export function CtaLink({ variant, size, arrow, className, children, ...props }: CtaLinkProps) {
  return (
    <a {...props} className={cn(root, className)}>
      <CtaFace variant={variant} size={size} arrow={arrow}>
        {children}
      </CtaFace>
    </a>
  )
}

/** The same CTA as a button, for submitting a form. */
export function CtaButton({ variant, size, arrow, className, children, type = "button", ...props }: CtaButtonProps) {
  return (
    <button {...props} type={type} className={cn(root, "cursor-pointer disabled:cursor-wait", className)}>
      <CtaFace variant={variant} size={size} arrow={arrow}>
        {children}
      </CtaFace>
    </button>
  )
}

function CtaFace({
  variant = "accent",
  size = "md",
  arrow = true,
  children,
}: CtaStyle & { readonly children: ReactNode }) {
  const accent = variant === "accent"
  const dims = sizes[size]
  return (
    <>
      <span
        className={cn(
          "inline-flex items-center rounded-full font-medium tracking-tight whitespace-nowrap",
          dims.pill,
          "transition-[background-color,color,transform] duration-500 ease-out-expo",
          "group-active:scale-[0.98]",
          accent
            ? "bg-accent text-bg group-hover:bg-accent-hover"
            : "border border-hairline-strong text-fg group-hover:bg-surface-2",
        )}
      >
        {children}
      </span>
      {arrow ? (
        <span
          aria-hidden
          className={cn(
            "grid place-items-center overflow-hidden rounded-sm",
            dims.square,
            "transition-[background-color,transform] duration-500 ease-out-expo",
            "group-active:scale-[0.96]",
            accent
              ? "bg-accent text-bg group-hover:bg-accent-hover"
              : "border border-hairline-strong text-fg group-hover:bg-surface-2",
          )}
        >
          <ArrowIcon />
        </span>
      ) : null}
    </>
  )
}

function ArrowIcon() {
  return (
    <span className="relative block size-4 overflow-hidden">
      {[0, 1].map((copy) => (
        <svg
          key={copy}
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className={cn(
            "absolute inset-0 size-4 transition-transform duration-700 ease-out-expo",
            copy === 0
              ? "group-hover:translate-x-full group-hover:-translate-y-full"
              : "-translate-x-full translate-y-full group-hover:translate-0",
          )}
        >
          <path d="M4 12 12 4M5.5 4H12v6.5" />
        </svg>
      ))}
    </span>
  )
}
