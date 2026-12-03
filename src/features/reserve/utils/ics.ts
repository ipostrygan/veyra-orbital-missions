import type { Reservation } from "@/contracts";
import { formatCount } from "@/lib/format";
import { site } from "@/lib/site";

/**
 * An iCalendar file (RFC 5545) for a held reservation: one event from
 * launch to splashdown, in UTC. Built in the browser from what the API
 * returned, so no server round trip and nothing private in it.
 */

/** 2031-09-05T06:00:00Z → 20310905T060000Z */
const stamp = (iso: string | Date): string =>
  new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Commas, semicolons, backslashes and newlines are escaped in TEXT values. */
const escapeText = (value: string): string =>
  value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Lines longer than 75 octets continue on the next line after a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  for (const char of line) {
    const limit = parts.length === 0 ? 75 : 74;
    if (encoder.encode(current + char).length > limit) {
      parts.push(current);
      current = char;
    } else {
      current += char;
    }
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function reservationCalendar(reservation: Reservation, origin: string): string {
  const { reference, departure, tier, cabin, guests } = reservation;
  const description = [
    `Reference ${reference}.`,
    `${tier.name} · ${tier.nights} nights · ${cabin.name} · ${formatCount(guests, "guest", "guests")}.`,
    "Your seat is held. The concierge will be in touch to confirm your flight.",
    `${origin}/reserve?held=${reference}`,
  ].join("\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${site.name}//Reserve//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${reference}@veyra-orbital`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(departure.launchDate)}`,
    `DTEND:${stamp(departure.returnDate)}`,
    `SUMMARY:${escapeText(`${site.name} · ${departure.code} to orbit`)}`,
    `LOCATION:${escapeText(departure.launchSite)}`,
    `DESCRIPTION:${escapeText(description)}`,
    "STATUS:TENTATIVE",
    "TRANSP:OPAQUE",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-P7D",
    `DESCRIPTION:${escapeText(`One week to launch · ${reference}`)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `${lines.map(fold).join("\r\n")}\r\n`;
}

/** Saves the reservation as VO-31-XXXX.ics. */
export function downloadCalendar(reservation: Reservation): void {
  const blob = new Blob([reservationCalendar(reservation, window.location.origin)], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${reservation.reference}.ics`;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the download a moment to start before the URL is released.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
