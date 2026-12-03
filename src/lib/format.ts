/**
 * How the site prints numbers, prices, dates and counts. Numbers and
 * prices in en-US, dates in en-GB ("05 Sep 2031"), always in UTC, so a
 * launch reads the same wherever the visitor is. The UTC clock and the
 * countdown live in `lib/time`.
 */

/* ------------------------------------------------------------------ */
/* Numbers                                                             */
/* ------------------------------------------------------------------ */

const whole = new Intl.NumberFormat("en-US");
const upToOneDecimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const fixedFormats = new Map<number, Intl.NumberFormat>();

/** Always `digits` decimals: `formatFixed(408.1234, 1)` is "408.1". */
export function formatFixed(value: number, digits: number): string {
  let format = fixedFormats.get(digits);
  if (!format) {
    format = new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
    fixedFormats.set(digits, format);
  }
  return format.format(value);
}

/** "12.5 m²", "18 m²". */
export const formatArea = (m2: number): string => `${upToOneDecimal.format(m2)} m²`;

/** "1 guest", "3 guests", "1,486 days". */
export const formatCount = (count: number, one: string, many: string): string =>
  `${whole.format(count)} ${count === 1 ? one : many}`;

/** "two guests" → "Two guests", for a value that starts a line. */
export const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);

const guestWords = ["one", "two", "three", "four"] as const;

/** "one guest", "two guests": a party in words, as the site writes it; past four, in figures. */
export const formatGuests = (count: number): string =>
  `${guestWords[count - 1] ?? whole.format(count)} ${count === 1 ? "guest" : "guests"}`;

/* ------------------------------------------------------------------ */
/* Prices                                                              */
/* ------------------------------------------------------------------ */

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCompact = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

/** "$2,400,000". */
export const formatUsd = (amount: number): string => usd.format(amount);

/** "$2.4M". */
export const formatUsdCompact = (amount: number): string => usdCompact.format(amount);

/** A price that may be on request. */
export const formatPrice = (amount: number | null): string => (amount === null ? "On request" : usd.format(amount));

/** The same, compact: "$2.4M" or "On request". */
export const formatPriceCompact = (amount: number | null): string =>
  amount === null ? "On request" : usdCompact.format(amount);

/** A line added on top of a price: "Included" when it costs nothing. */
export const formatSupplement = (amount: number): string => (amount === 0 ? "Included" : `+${usd.format(amount)}`);

/* ------------------------------------------------------------------ */
/* Dates, in UTC                                                       */
/* ------------------------------------------------------------------ */

type DateLike = Date | string;
const toDate = (value: DateLike): Date => (typeof value === "string" ? new Date(value) : value);

const utc = (options: Intl.DateTimeFormatOptions): ((value: DateLike) => string) => {
  const format = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
  return (value) => format.format(toDate(value));
};

/** "05 Sep 2031". */
export const formatDay = utc({ day: "2-digit", month: "short", year: "numeric" });

/** "05 Sep". */
export const formatShortDay = utc({ day: "2-digit", month: "short" });

/** "Fri". */
export const formatWeekday = utc({ weekday: "short" });

/** "Fri 05 Sep 2031". */
export const formatFullDay = utc({ weekday: "short", day: "2-digit", month: "short", year: "numeric" });

/** "5 September 1980", for a calendar date (YYYY-MM-DD) such as a birthday. */
const longDate = utc({ day: "numeric", month: "long", year: "numeric" });
export const formatCalendarDate = (isoDate: string): string => longDate(`${isoDate}T00:00:00Z`);
