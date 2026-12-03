"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { formatStepIndex, type StepId, stepIndex, steps } from "./utils/steps";

type StepRailProps = {
  readonly current: StepId;
  /** The furthest step the visitor can open: everything before it is complete. */
  readonly reachable: StepId;
  readonly onSelect: (step: StepId) => void;
  readonly className?: string;
};

/**
 * The four steps as large serif-italic titles with mono indexes, on a thin
 * line that fills as the reservation advances. Completed steps are links
 * back; steps not yet reached are shown but can't be opened. On phones it
 * collapses to the current step and a horizontal line.
 */
export function StepRail({ current, reachable, onSelect, className }: StepRailProps) {
  const at = stepIndex(current);
  const furthest = stepIndex(reachable);
  // Share of the line that is lit: up to the current step's marker.
  const progress = at / (steps.length - 1);

  return (
    <nav aria-label="Reservation steps" className={className}>
      {/* Phones and tablets: the current step, its index and a horizontal line. */}
      <div className="flex flex-col gap-4 lg:hidden">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-serif text-[clamp(2.5rem,11vw,4rem)] leading-none italic">{steps[at]?.title}</p>
          <span className="label-mono text-fg-muted tabular-nums">{formatStepIndex(current)}</span>
        </div>
        <div className="relative h-px bg-hairline">
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-full origin-left bg-accent transition-transform duration-[1200ms] ease-out-expo"
            style={{ transform: `scaleX(${(at + 1) / steps.length})` }}
          />
        </div>
        <ol className="grid grid-cols-4 gap-2">
          {steps.map((step, index) => (
            <li key={step.id}>
              <StepButton
                step={step.id}
                state={index === at ? "current" : index <= furthest ? "open" : "locked"}
                onSelect={onSelect}
                className="label-mono w-full py-2 text-left"
              >
                {step.title}
              </StepButton>
            </li>
          ))}
        </ol>
      </div>

      {/* Desktop: the full rail. */}
      <div className="relative hidden pl-8 lg:block">
        <span aria-hidden className="absolute top-3 bottom-3 left-0 w-px bg-hairline" />
        <span
          aria-hidden
          className="absolute top-3 bottom-3 left-0 w-px origin-top bg-accent transition-transform duration-[1200ms] ease-out-expo"
          style={{ transform: `scaleY(${progress})` }}
        />
        <ol className="flex flex-col gap-7 xl:gap-9">
          {steps.map((step, index) => {
            const state = index === at ? "current" : index <= furthest ? "open" : "locked";
            return (
              <li key={step.id} className="relative">
                {/* The marker on the line: a ring, filled once passed, orange when current. */}
                <span
                  aria-hidden
                  className={cn(
                    "absolute top-3 -left-8 size-[7px] -translate-x-[3px] rounded-full border transition-colors duration-700 ease-out-expo",
                    index < at && "border-fg-muted bg-fg-muted",
                    index === at && "border-accent bg-accent shadow-launch",
                    index > at && "border-hairline-strong bg-bg",
                  )}
                />
                <StepButton step={step.id} state={state} onSelect={onSelect} className="group flex flex-col items-start gap-2 text-left">
                  <span className="label-mono tabular-nums">{formatStepIndex(step.id)}</span>
                  <span className="font-serif text-[clamp(2.5rem,3.6vw,4.25rem)] leading-[0.95] italic">
                    {step.title}
                  </span>
                  <span className="label-mono text-fg-subtle">{step.summary}</span>
                </StepButton>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}

type StepButtonProps = {
  readonly step: StepId;
  readonly state: "current" | "open" | "locked";
  readonly onSelect: (step: StepId) => void;
  readonly className?: string;
  readonly children: ReactNode;
};

/** A step as a button: current is marked with aria-current, locked ones are disabled. */
function StepButton({ step, state, onSelect, className, children }: StepButtonProps) {
  return (
    <button
      type="button"
      onClick={() => onSelect(step)}
      disabled={state === "locked"}
      aria-current={state === "current" ? "step" : undefined}
      className={cn(
        "rounded-xs outline-offset-4 transition-[color,opacity,translate] duration-700 ease-out-expo",
        state === "current" && "text-fg",
        state === "open" && "cursor-pointer text-fg-muted hover:text-fg active:translate-x-0.5",
        state === "locked" && "cursor-not-allowed text-fg-subtle opacity-60",
        className,
      )}
    >
      {children}
    </button>
  );
}
