import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google"

/** Display + UI: neo-grotesk, huge sizes, tight tracking. */
export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
})

/** Editorial serif italic: pull quotes and chapter titles only. */
export const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
})

/** Mono: labels, telemetry, coordinates, indexes. */
export const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
})

export const fontVariables = [
  geist.variable,
  instrumentSerif.variable,
  geistMono.variable,
].join(" ")
