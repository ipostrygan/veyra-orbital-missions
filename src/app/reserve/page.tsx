import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { BackgroundWord } from "@/components/ui/BackgroundWord"
import { LiveTelemetry } from "@/features/header/LiveTelemetry"
import { ReserveFlow } from "@/features/reserve/ReserveFlow"
import { ReserveSkeleton } from "@/features/reserve/ReserveSkeleton"
import { site } from "@/lib/site"

export const metadata: Metadata = {
  title: `Reserve your seat · ${site.name}`,
  description: "Choose your flight, your suite and who is flying, and hold your seat. Nothing is charged today.",
}

/**
 * /reserve?tier=…&suite=…&party=…&season=…&experience=…&step=…, opened
 * from the planner or a mission card; /reserve?held=VO-31-XXXX once booked.
 * The shell is static; the flow reads the query in the browser, inside
 * Suspense, so the page still prerenders with a skeleton in its place.
 */
export default function ReservePage() {
  return (
    <>
      <header className="fixed inset-x-0 top-0 z-40 border-b border-hairline bg-bg/70 backdrop-blur-md">
        <div className="container-page flex h-(--header-h) items-center justify-between gap-4 sm:gap-6">
          <Link
            href="/#plan"
            className="label-mono whitespace-nowrap text-fg transition-colors duration-300 hover:text-fg-muted"
          >
            <span aria-hidden>← </span>
            <span className="sr-only">Back to </span>
            {/* "ORBITAL" gives way on the narrowest phones, so the telemetry keeps its line. */}
            VEYRA<span className="max-sm:sr-only"> ORBITAL</span>
          </Link>
          <LiveTelemetry />
        </div>
      </header>
      <main
        id="main"
        // isolate: the layers behind the flow (the word, the success planet) sit at -z-10
        // inside main, above the body's background rather than under it.
        className="relative isolate min-h-svh overflow-x-clip container-page pt-[calc(var(--header-h)+2.5rem)] pb-40 md:pt-[calc(var(--header-h)+4rem)] lg:pb-32"
      >
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[70svh] overflow-hidden">
          <BackgroundWord className="top-[calc(var(--header-h)+1rem)] -right-[3vw] [--bg-word-size:clamp(7rem,22vw,26rem)]">
            Manifest
          </BackgroundWord>
        </div>
        <Suspense fallback={<ReserveSkeleton />}>
          <ReserveFlow />
        </Suspense>
      </main>
    </>
  )
}
