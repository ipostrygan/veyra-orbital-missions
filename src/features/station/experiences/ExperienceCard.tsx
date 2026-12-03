import Image from "next/image"
import { cn } from "@/lib/cn"
import type { Experience } from "./data"

const pad = (value: number) => String(value).padStart(2, "0")

type ExperienceCardProps = {
  readonly experience: Experience
  readonly index: number
  readonly onOpen: () => void
}

/** One experience as a portrait card; opens its detail sheet. */
export function ExperienceCard({ experience, index, onOpen }: ExperienceCardProps) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onOpen}
      className="group block w-full rounded-xs text-left outline-offset-4 select-none"
    >
      <span
        className={cn(
          "relative block aspect-[4/5] overflow-clip rounded-xs border border-hairline bg-surface",
          "transition-[border-color,scale] duration-700 ease-out-expo",
          "group-hover:border-hairline-strong group-focus-visible:border-hairline-strong group-active:scale-[0.97]",
        )}
      >
        <Image
          src={experience.photo}
          alt=""
          fill
          sizes="(min-width: 48rem) 15rem, 72vw"
          placeholder="blur"
          className={cn(
            "object-cover opacity-60 transition-[opacity,scale] duration-1000 ease-out-expo",
            "group-hover:scale-105 group-hover:opacity-90 group-focus-visible:opacity-90",
          )}
        />
        <span aria-hidden className="absolute inset-0 bg-linear-to-t from-bg/90 via-bg/20 to-transparent" />
        <span aria-hidden className="absolute top-3 left-3 label-mono text-fg-muted tabular-nums">
          {pad(index + 1)}
        </span>
        <span
          aria-hidden
          className="absolute top-3 right-3 grid size-6 place-items-center rounded-sm border border-hairline-strong text-fg transition-[background-color,border-color,color] duration-500 ease-out-expo group-hover:border-accent group-hover:bg-accent group-hover:text-bg"
        >
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M8 3v10M3 8h10" />
          </svg>
        </span>
        <span className="absolute inset-x-3 bottom-3 flex flex-col gap-1.5">
          <span className="text-[0.9375rem] leading-tight font-medium tracking-[-0.01em] text-balance">
            {experience.title}
          </span>
          <span className="label-mono text-fg-subtle">
            {experience.when} · {experience.duration}
          </span>
        </span>
      </span>
    </button>
  )
}
