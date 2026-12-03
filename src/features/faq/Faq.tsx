"use client"

import { useState } from "react"
import { IndexLabel, Label } from "@/components/ui/Label"
import { MaskText } from "@/components/ui/MaskText"
import { useFadeUp } from "@/hooks/useFadeUp"
import { cn } from "@/lib/cn"
import { faqJsonLd, questions } from "./data"

const pad = (value: number) => String(value).padStart(2, "0")

/** `<` escaped, so the JSON can never close its script tag. */
const jsonLd = JSON.stringify(faqJsonLd).replace(/</g, "\\u003c")

/**
 * Chapter six, questions: one list of large questions, the open one at
 * full white and the rest muted. One open at a time; the answer's height
 * eases open with a grid-rows transition (instant with reduced motion).
 * Closed answers are inert, so focus never lands in a hidden one.
 */
export function Faq() {
  const [open, setOpen] = useState<string | null>(questions[0]?.id ?? null)
  const reveal = useFadeUp<HTMLOListElement>({ stagger: 0.06 })

  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-hairline py-24 md:py-36">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
      <div className="container-page">
        <header className="flex items-center gap-4">
          <IndexLabel index={6} />
          <Label tone="muted">Questions</Label>
        </header>

        <MaskText
          id="faq-title"
          lines={["Before you fly."]}
          className="mt-10 font-serif text-quote italic md:mt-14"
        />

        <ol ref={reveal} className="mt-14 border-t border-hairline md:mt-20">
          {questions.map((item, index) => {
            const isOpen = open === item.id
            const buttonId = `faq-q-${item.id}`
            const panelId = `faq-a-${item.id}`
            return (
              <li key={item.id} data-reveal className="border-b border-hairline">
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? null : item.id)}
                    className={cn(
                      "group grid w-full cursor-pointer grid-cols-[2.25rem_1fr_auto] items-baseline gap-x-3 py-6 text-left outline-offset-4 md:grid-cols-[5rem_1fr_auto] md:py-8",
                      "transition-colors duration-700 ease-out-expo",
                      isOpen ? "text-fg" : "text-fg-subtle hover:text-fg-muted active:text-fg/80",
                    )}
                  >
                    <span className="label-mono tabular-nums">{pad(index + 1)}</span>
                    <span className="text-[clamp(1.5rem,3.4vw,3.25rem)] leading-[1.05] font-medium tracking-[-0.035em] text-balance">
                      {item.question}
                    </span>
                    <PlusMinus open={isOpen} />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  inert={!isOpen}
                  className={cn(
                    "grid transition-[grid-template-rows] duration-1000 ease-out-expo",
                    isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                  )}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div
                      className={cn(
                        "grid gap-4 pb-8 pl-[calc(2.25rem+0.75rem)] md:grid-cols-[1fr_auto] md:gap-x-16 md:pb-10 md:pl-[calc(5rem+0.75rem)]",
                        "transition-[opacity,translate] duration-1000 ease-out-expo",
                        isOpen ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0",
                      )}
                    >
                      <p className="max-w-[60ch] leading-relaxed text-fg-muted md:text-lg">{item.answer}</p>
                      <Label className="md:pt-1.5 md:text-right">{item.facts}</Label>
                    </div>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

/** A plus whose vertical stroke folds away into a minus. */
function PlusMinus({ open }: { readonly open: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-9 place-items-center self-center rounded-sm border transition-[border-color,background-color,color] duration-500 ease-out-expo md:size-11",
        open ? "border-hairline-strong bg-surface-2 text-fg" : "border-hairline group-hover:border-hairline-strong",
      )}
    >
      <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M3 8h10" />
        <path
          d="M8 3v10"
          className={cn("origin-center transition-[scale] duration-700 ease-out-expo", open && "scale-y-0")}
          style={{ transformBox: "fill-box" }}
        />
      </svg>
    </span>
  )
}
