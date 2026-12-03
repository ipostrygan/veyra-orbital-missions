"use client"

import { type MouseEvent, type ReactNode, useEffect, useRef } from "react"
import { cn } from "@/lib/cn"

type SheetProps = {
  readonly open: boolean
  /** Called however the sheet closes: Escape, the close button, the backdrop or an in-page link. */
  readonly onClose: () => void
  /** Id of the sheet's heading. */
  readonly labelledBy: string
  readonly children: ReactNode
  /**
   * A lighter backdrop on wide screens, for when the thing the sheet
   * describes stays on show beside it.
   */
  readonly seeThrough?: boolean
  readonly className?: string
}

/**
 * A detail panel on a native modal <dialog>: the browser traps focus,
 * closes on Escape and returns focus to whatever opened it. It slides in
 * from the right on wide screens and up from the bottom on phones; the
 * motion is CSS (see `.sheet` in globals.css), so reduced motion gets
 * an instant swap.
 */
export function Sheet({ open, onClose, labelledBy, children, seeThrough = false, className }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    const dialog = event.currentTarget
    // The panel fills the dialog box, so a click on the dialog itself
    // landed on its backdrop.
    if (event.target === dialog) {
      dialog.close()
      return
    }
    // An in-page link (e.g. "Reserve") closes first, so the page under it can scroll.
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) dialog.close()
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      // Lenis ignores wheel events here, so the page behind stays still.
      data-lenis-prevent
      onClose={onClose}
      onClick={handleClick}
      data-see-through={seeThrough || undefined}
      className="sheet"
    >
      <div className={cn("sheet-panel", className)}>
        <form method="dialog" className="absolute top-4 right-4 z-10 md:top-6 md:right-6">
          <button
            type="submit"
            aria-label="Close"
            className={cn(
              "grid size-10 place-items-center rounded-sm border border-hairline-strong bg-bg/60 text-fg backdrop-blur-sm",
              "transition-[background-color,transform] duration-500 ease-out-expo hover:bg-surface-2 active:scale-95",
            )}
          >
            <svg aria-hidden viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        </form>
        {children}
      </div>
    </dialog>
  )
}
