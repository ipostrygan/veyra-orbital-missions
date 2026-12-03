"use client";

import Image from "next/image";
import { CtaLink } from "@/components/ui/CtaLink";
import { Label } from "@/components/ui/Label";
import { Sheet } from "@/components/ui/Sheet";
import { useRetained } from "@/hooks/useRetained";
import type { Experience } from "./data";

type ExperienceDetailProps = {
  readonly experience: Experience | null;
  readonly onClose: () => void;
};

/** The focused experience's sheet: what it is, when, for how long, with whom. */
export function ExperienceDetail({ experience, onClose }: ExperienceDetailProps) {
  const shown = useRetained(experience);
  const titleId = "experience-detail-title";

  return (
    <Sheet open={experience !== null} onClose={onClose} labelledBy={titleId} seeThrough>
      {shown ? (
        <article className="flex min-h-full flex-col">
          {/* Phones only: on wide screens the focused card itself is the picture. */}
          <div className="relative aspect-[16/10] shrink-0 overflow-clip md:hidden">
            <Image src={shown.photo} alt={shown.alt} fill sizes="100vw" placeholder="blur" className="object-cover" />
            <div aria-hidden className="absolute inset-0 bg-linear-to-t from-surface to-transparent" />
          </div>

          <div className="flex flex-1 flex-col gap-8 px-6 pt-2 pb-8 md:justify-center md:px-12 md:py-24">
            <div className="flex flex-col gap-5">
              <Label>Experience · {shown.when}</Label>
              <h2 id={titleId} className="font-serif text-quote italic">
                {shown.title}
              </h2>
              <p className="max-w-[44ch] text-base leading-relaxed text-fg-muted">{shown.detail}</p>
            </div>

            <dl className="grid grid-cols-3 border-y border-hairline">
              {[
                { term: "When", value: shown.when },
                { term: "Length", value: shown.duration },
                { term: "With", value: shown.host },
              ].map((figure) => (
                <div key={figure.term} className="flex flex-col gap-1.5 py-4 pr-3">
                  <dt>
                    <Label>{figure.term}</Label>
                  </dt>
                  <dd className="text-sm font-medium">{figure.value}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-6">
              <Label>Included in every stay · Photo {shown.credit}</Label>
              <div>
                <CtaLink href="/reserve">Reserve a seat</CtaLink>
              </div>
            </div>
          </div>
        </article>
      ) : null}
    </Sheet>
  );
}
