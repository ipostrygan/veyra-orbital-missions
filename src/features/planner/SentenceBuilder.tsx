"use client"

import { Fragment, type ReactNode } from "react"
import { cn } from "@/lib/cn"
import { experiences, type Mission, parties, seasons, type Slot, suites } from "@/domain/mission"

type Option = { readonly id: string, readonly phrase: string }

type SentenceBuilderProps = {
  readonly mission: Mission
  readonly onChange: (slot: Slot, id: string) => void
  readonly className?: string
}

/**
 * "I'd like [a dome suite | a window suite | the top deck] for [one | two]
 * in [spring 2031 | autumn 2031 | 2032], with [a spacewalk | a sunrise
 * ritual | total silence]." Every option is on the page: the chosen ones
 * read at full white, the rest stay muted, so the sentence you built is
 * the one that stands out.
 *
 * Each slot is a group of native radio buttons styled as words: one tab
 * stop per slot, arrow keys to choose, and the field names are the
 * /reserve query keys, so the form also works before JavaScript.
 */
export function SentenceBuilder({ mission, onChange, className }: SentenceBuilderProps) {
  const slot = (name: Slot, label: string, options: readonly Option[]): ReactNode => (
    <Choice name={name} label={label} options={options} value={mission[name]} onChange={onChange} />
  )

  return (
    <p
      className={cn(
        "text-[clamp(1.625rem,2.6vw,3rem)] leading-[1.2] font-medium tracking-[-0.03em] text-fg-muted text-pretty",
        className,
      )}
    >
      I’d like {slot("suite", "Suite", suites)} for {slot("party", "Guests", parties)} in{" "}
      {slot("season", "Launch window", seasons)}, with {slot("experience", "Experience", experiences)}.
    </p>
  )
}

type ChoiceProps = {
  readonly name: Slot
  readonly label: string
  readonly options: readonly Option[]
  readonly value: string
  readonly onChange: (slot: Slot, id: string) => void
}

function Choice({ name, label, options, value, onChange }: ChoiceProps) {
  return (
    <span role="radiogroup" aria-label={label}>
      {options.map((option, index) => (
        <Fragment key={option.id}>
          {/* Spaces around the slash are where a long line may wrap. */}
          {index > 0 ? (
            <>
              {" "}
              <span aria-hidden className="font-light text-fg-subtle/50">
                /
              </span>{" "}
            </>
          ) : null}
          <label className="relative cursor-pointer whitespace-nowrap">
            <input
              type="radio"
              name={name}
              value={option.id}
              checked={value === option.id}
              onChange={() => onChange(name, option.id)}
              className="peer sr-only"
            />
            <span
              className={cn(
                "rounded-[0.12em] text-fg-subtle",
                "underline decoration-transparent decoration-1 underline-offset-[0.16em]",
                "transition-[color,text-decoration-color] duration-700 ease-out-expo",
                "hover:text-fg-muted active:text-fg/80",
                "peer-checked:text-fg peer-checked:decoration-fg/35",
                "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent",
              )}
            >
              {option.phrase}
            </span>
          </label>
        </Fragment>
      ))}
    </span>
  )
}
