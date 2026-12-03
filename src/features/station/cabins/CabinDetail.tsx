"use client"

import Image from "next/image"
import { CtaLink } from "@/components/ui/CtaLink"
import { Label } from "@/components/ui/Label"
import { Sheet } from "@/components/ui/Sheet"
import { useRetained } from "@/hooks/useRetained"
import { formatArea, formatCount, formatSupplement } from "@/lib/format"
import { type Cabin, viewLabels } from "./data"

/**
 * A cabin's sheet. Keeps showing the last cabin while it closes, so the
 * exit slides out with its content rather than an empty panel.
 */
export function CabinDetail({ cabin, onClose }: { readonly cabin: Cabin | null, readonly onClose: () => void }) {
  const shown = useRetained(cabin)

  const titleId = "cabin-detail-title"
  return (
    <Sheet open={cabin !== null} onClose={onClose} labelledBy={titleId}>
      {shown ? <CabinDetailBody cabin={shown} titleId={titleId} /> : null}
    </Sheet>
  )
}

function CabinDetailBody({ cabin, titleId }: { readonly cabin: Cabin, readonly titleId: string }) {
  const { specs } = cabin
  const figures = [
    { term: "Area", value: formatArea(specs.sizeM2) },
    { term: "View", value: viewLabels[specs.view] },
    { term: "Sleeps", value: formatCount(specs.maxGuests, "guest", "guests") },
    { term: "Suite supplement", value: formatSupplement(specs.priceModifierUsd) },
  ]

  return (
    <article className="flex min-h-full flex-col">
      <div className="relative aspect-[16/10] shrink-0 overflow-clip">
        <Image
          src={cabin.photo}
          alt={cabin.alt}
          fill
          sizes="(min-width: 48rem) 36rem, 100vw"
          placeholder="blur"
          className="object-cover"
          style={{ objectPosition: cabin.focus }}
        />
        <div aria-hidden className="absolute inset-0 bg-linear-to-t from-surface via-transparent to-transparent" />
      </div>

      <div className="flex flex-1 flex-col gap-8 px-6 pt-2 pb-8 md:px-10 md:pb-10">
        <div className="flex flex-col gap-4">
          <Label>Suite · {cabin.credit}</Label>
          <h2 id={titleId} className="text-display-md font-medium">
            {specs.name}
          </h2>
          <p className="max-w-[46ch] text-base leading-relaxed text-fg-muted">{cabin.summary}</p>
        </div>

        <dl className="grid grid-cols-2 border-t border-hairline">
          {figures.map((figure) => (
            <div key={figure.term} className="flex flex-col gap-1.5 border-b border-hairline py-4 pr-4">
              <dt>
                <Label>{figure.term}</Label>
              </dt>
              <dd className="text-lg font-medium tabular-nums">{figure.value}</dd>
            </div>
          ))}
        </dl>

        <ul className="flex flex-col gap-3">
          {cabin.features.map((feature) => (
            <li key={feature} className="flex items-baseline gap-3 text-sm text-fg-muted">
              <span aria-hidden className="size-1 shrink-0 translate-y-[-0.15em] rounded-full bg-accent" />
              {feature}
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-4">
          <CtaLink href="#booking">Reserve this suite</CtaLink>
        </div>
      </div>
    </article>
  )
}
