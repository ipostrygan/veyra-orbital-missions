"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { Label } from "@/components/ui/Label";
import { cn } from "@/lib/cn";
import {
  experiences,
  type Mission,
  partyOf,
  type Rates,
  type Slot,
  suites,
  tierOf,
  tiers,
} from "@/domain/mission";
import { formatArea, formatPriceCompact, formatUsdCompact } from "@/lib/format";
import type { CatalogIds } from "@/domain/useManifest";
import { missionStories } from "@/domain/missionStories";
import { type Picture, suiteSpecs, tierPictures } from "../catalog";
import { FieldMessages } from "../Field";
import { type FormErrors, fieldId } from "../utils/form";

type CabinStepProps = {
  readonly mission: Mission;
  readonly rates: Rates;
  readonly ids: CatalogIds | null;
  readonly errors: FormErrors;
  readonly onChoose: (slot: Slot, id: string) => void;
};

/**
 * Step 2: the mission tier, the suite and an experience, each a radio
 * group of cards. Prefilled from /reserve?tier=…&suite=… (a mission card
 * or the planner). A tier that includes a suite or an experience marks it
 * "Included" and costs nothing extra for it, as the API charges.
 */
export function CabinStep({ mission, rates, ids, errors, onChoose }: CabinStepProps) {
  const tier = tierOf(mission);
  const { guests } = partyOf(mission);

  return (
    <div className="flex flex-col gap-14">
      <fieldset aria-describedby={errors.tier ? `${fieldId("tier")}-error` : undefined} className="flex flex-col gap-4">
        <legend className="mb-4 flex w-full items-baseline justify-between gap-4">
          <Label tone="muted">Mission</Label>
          <Label>Per guest</Label>
        </legend>
        <div className="flex flex-col gap-3">
          {tiers.map((option, index) => {
            const story = missionStories.find((candidate) => candidate.id === option.id);
            const picture = tierPictures[option.id];
            const price = rates.tierPerGuestUsd[option.id];
            const includes = [
              option.suite ? suites.find((suite) => suite.id === option.suite)?.name : null,
              option.experience ? experiences.find((experience) => experience.id === option.experience)?.name : null,
            ].filter(Boolean);
            return (
              <ChoiceCard
                key={option.id}
                name="tier"
                value={option.id}
                checked={mission.tier === option.id}
                onChange={() => onChoose("tier", option.id)}
                controlId={index === 0 ? fieldId("tier") : undefined}
                invalid={Boolean(errors.tier) && mission.tier === option.id}
                className="grid grid-cols-[5.5rem_minmax(0,1fr)] gap-4 p-3 pr-4 sm:grid-cols-[7.5rem_minmax(0,1fr)_auto] sm:gap-5"
              >
                <Photo picture={picture} sizes="120px" className="aspect-square" />
                <span className="flex min-w-0 flex-col justify-center gap-1.5">
                  <span className="flex items-baseline gap-3">
                    <span className="text-2xl font-medium tracking-tight">{option.name}</span>
                    <span className="label-mono text-fg-subtle">{option.nights} nights</span>
                  </span>
                  <span className="text-[0.9375rem] leading-snug text-fg-muted">{story?.summary}</span>
                  {includes.length > 0 ? (
                    <span className="label-mono text-fg-subtle">Includes {includes.join(" + ")}</span>
                  ) : null}
                  <span className="text-lg font-medium tabular-nums sm:hidden">
                    {formatPriceCompact(price)}
                  </span>
                </span>
                <span className="hidden self-center text-right text-xl font-medium tracking-tight tabular-nums sm:block">
                  {formatPriceCompact(price)}
                </span>
              </ChoiceCard>
            );
          })}
        </div>
        <FieldMessages id={fieldId("tier")} error={errors.tier} />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4 flex w-full items-baseline justify-between gap-4">
          <Label tone="muted">Suite</Label>
          <Label>Once per stay</Label>
        </legend>
        <div className="grid gap-3 sm:grid-cols-3">
          {suites.map((suite, index) => {
            const specs = suiteSpecs[suite.id];
            const sleeps = ids?.maxGuests[suite.cabinSlug] ?? specs.maxGuests;
            const included = tier.suite === suite.id;
            const supplement = rates.suiteSupplementUsd[suite.cabinSlug];
            return (
              <ChoiceCard
                key={suite.id}
                name="suite"
                value={suite.id}
                checked={mission.suite === suite.id}
                onChange={() => onChoose("suite", suite.id)}
                controlId={index === 0 ? fieldId("suite") : undefined}
                className="flex flex-row gap-4 p-3 sm:flex-col sm:gap-0 sm:p-0"
              >
                <Photo
                  picture={specs}
                  sizes="(min-width: 1024px) 14vw, (min-width: 640px) 30vw, 96px"
                  className="aspect-square w-24 shrink-0 sm:aspect-[4/5] sm:w-full sm:rounded-b-none"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1.5 sm:p-4">
                  <span className="text-lg font-medium tracking-tight">{suite.name}</span>
                  <span className="text-sm leading-snug text-fg-muted">{specs.line}</span>
                  <span className="label-mono mt-1 text-fg-subtle tabular-nums">
                    {suite.facing} · {formatArea(specs.sizeM2)} · sleeps {sleeps}
                  </span>
                  <span className={cn("label-mono tabular-nums", included ? "text-fg" : "text-fg-muted")}>
                    {included ? `Included with ${tier.name}` : `+${formatUsdCompact(supplement)}`}
                  </span>
                  {guests > sleeps ? (
                    <span className="label-mono text-accent">Too small for {guests}</span>
                  ) : null}
                </span>
              </ChoiceCard>
            );
          })}
        </div>
        <FieldMessages id={fieldId("suite")} error={errors.suite} />
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-4">
          <Label tone="muted">Experience</Label>
        </legend>
        <div className="flex flex-wrap gap-2">
          {experiences.map((experience) => {
            const included = tier.experience === experience.id;
            const price = included || experience.priceUsd === 0
              ? "Included"
              : `+${formatUsdCompact(experience.priceUsd)}${experience.perGuest ? " pp" : ""}`;
            return (
              <label key={experience.id} className="cursor-pointer">
                <input
                  type="radio"
                  name="experience"
                  value={experience.id}
                  checked={mission.experience === experience.id}
                  onChange={() => onChoose("experience", experience.id)}
                  className="peer sr-only"
                />
                <span
                  className={cn(
                    "inline-flex h-10 items-center gap-2 rounded-full border border-hairline px-4 text-sm text-fg-muted",
                    "transition-[color,border-color,background-color,scale] duration-500 ease-out-expo",
                    "hover:border-hairline-strong hover:text-fg active:scale-[0.97]",
                    "peer-checked:border-hairline-strong peer-checked:bg-surface-2 peer-checked:text-fg",
                    "peer-focus-visible:outline peer-focus-visible:outline-1 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-accent",
                  )}
                >
                  {experience.name}
                  <span className="label-mono text-fg-subtle">{price}</span>
                </span>
              </label>
            );
          })}
        </div>
        <p className="label-mono text-fg-subtle">Arranged by the concierge, settled after confirmation</p>
      </fieldset>
    </div>
  );
}

type ChoiceCardProps = {
  readonly name: string;
  readonly value: string;
  readonly checked: boolean;
  readonly onChange: () => void;
  readonly controlId?: string;
  readonly invalid?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
};

/**
 * A card that is one option of a radio group: the native radio is hidden
 * but keeps the keyboard (one tab stop, arrows). The chosen card lifts to
 * the second surface and its marker fills with orange.
 */
function ChoiceCard({ name, value, checked, onChange, controlId, invalid, className, children }: ChoiceCardProps) {
  return (
    <label
      className={cn(
        "group relative cursor-pointer overflow-hidden rounded-md border bg-surface",
        "transition-[background-color,border-color,scale] duration-700 ease-out-expo active:scale-[0.99]",
        checked ? "border-hairline-strong bg-surface-2" : "border-hairline hover:border-hairline-strong",
        "has-[:focus-visible]:outline has-[:focus-visible]:outline-1 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-accent",
        invalid && "border-accent",
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        id={controlId}
        value={value}
        checked={checked}
        onChange={onChange}
        className="sr-only"
      />
      {children}
      <span
        aria-hidden
        className={cn(
          "absolute top-3 right-3 z-10 grid size-5 place-items-center rounded-full border bg-bg/60 backdrop-blur-sm transition-colors duration-500",
          checked ? "border-accent" : "border-hairline-strong",
        )}
      >
        <span
          className={cn(
            "size-2.5 rounded-full bg-accent transition-[scale] duration-500 ease-out-expo",
            checked ? "scale-100" : "scale-0",
          )}
        />
      </span>
    </label>
  );
}

function Photo({
  picture,
  sizes,
  className,
}: {
  readonly picture: Picture;
  readonly sizes: string;
  readonly className?: string;
}) {
  return (
    <span className={cn("relative block overflow-hidden rounded-sm bg-surface-2", className)}>
      <Image
        src={picture.photo}
        alt={picture.alt}
        fill
        sizes={sizes}
        placeholder="blur"
        className="object-cover opacity-80 transition-[scale,opacity] duration-[1400ms] ease-out-expo group-hover:scale-[1.04] group-hover:opacity-100 group-has-[:checked]:opacity-100"
        style={{ objectPosition: picture.focus }}
      />
    </span>
  );
}
