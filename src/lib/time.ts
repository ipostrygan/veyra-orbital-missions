import { formatCount } from "./format"

const pad = (value: number, length = 2): string =>
  String(value).padStart(length, "0")

const MS_PER_DAY = 86_400_000

/** "19:45" in UTC. */
export function formatUtcTime(date: Date): string {
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`
}

/** "19:45:07" in UTC. */
export function formatUtcClock(date: Date): string {
  return `${formatUtcTime(date)}:${pad(date.getUTCSeconds())}`
}

/** Whole days left from `from` until `to`, never negative. */
export function daysUntil(from: Date, to: Date): number {
  return Math.max(0, Math.floor((to.getTime() - from.getTime()) / MS_PER_DAY))
}

/** "T-1,486 days". */
export function formatDaysToGo(days: number): string {
  return `T-${formatCount(days, "day", "days")}`
}

/** Index label like "001 / ’31". */
export function formatIndex(index: number, year = 31): string {
  return `${pad(index, 3)} / ’${pad(year)}`
}
