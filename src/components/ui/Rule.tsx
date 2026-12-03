import { cn } from "@/lib/cn"

/** Hairline rule. Decorative, so hidden from assistive tech. */
export function Rule({ className }: { readonly className?: string }) {
  return <hr aria-hidden className={cn("h-px border-0 bg-hairline", className)} />
}
