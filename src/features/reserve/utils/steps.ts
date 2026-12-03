import { type Mission, missionQuery } from "@/domain/mission";

/**
 * The four steps of /reserve, in order. The id is what `?step=` holds, so
 * a reload, the back button or a shared link reopens the same step.
 */
export const steps = [
  { id: "date", title: "Date", heading: "Choose your departure.", summary: "Flight and launch site" },
  { id: "cabin", title: "Cabin", heading: "Your mission, your suite.", summary: "Tier, suite and experience" },
  { id: "guests", title: "Guests", heading: "Who is flying.", summary: "Lead guest and party" },
  { id: "confirm", title: "Confirm", heading: "Read it once more.", summary: "Review and hold" },
] as const;

export type Step = (typeof steps)[number];
export type StepId = Step["id"];

export const STEP_PARAM = "step";

export const stepIds: readonly StepId[] = steps.map((step) => step.id);

export const isStepId = (value: string | null): value is StepId =>
  value !== null && (stepIds as readonly string[]).includes(value);

/** `?step=` as a step; anything else opens the first. */
export const parseStep = (value: string | null): StepId => (isStepId(value) ? value : "date");

export const stepIndex = (id: StepId): number => stepIds.indexOf(id);

/** `?tier=…&suite=…&party=…&season=…&experience=…&step=…`: one step of this mission, as a link. */
export const stepHref = (mission: Mission, step: StepId): string =>
  `?${missionQuery(mission)}&${STEP_PARAM}=${step}`;

export const stepAt = (index: number): Step => steps[Math.min(Math.max(index, 0), steps.length - 1)] ?? steps[0];

/** "01/04". */
export const formatStepIndex = (id: StepId): string =>
  `${String(stepIndex(id) + 1).padStart(2, "0")}/${String(steps.length).padStart(2, "0")}`;
