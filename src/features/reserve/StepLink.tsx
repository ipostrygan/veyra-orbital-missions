"use client";

import type { AnchorHTMLAttributes, MouseEvent } from "react";
import type { Mission } from "@/domain/mission";
import { type StepId, stepHref } from "./utils/steps";

type StepLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href" | "onClick"> & {
  readonly mission: Mission;
  readonly step: StepId;
  /** Called on a plain click, in place of a page load. */
  readonly onNavigate: (step: StepId) => void;
};

/**
 * A link to one step of the flow. It has a real href, so a modified or
 * middle click opens the step in a new tab and "Copy link" works; a plain
 * click moves within the flow instead.
 */
export function StepLink({ mission, step, onNavigate, ...rest }: StepLinkProps) {
  const navigate = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onNavigate(step);
  };
  return <a {...rest} href={stepHref(mission, step)} onClick={navigate} />;
}
