import type { ReactNode } from "react"
import { CtaLink } from "@/components/ui/CtaLink"
import { IndexLabel, Label, LiveDot } from "@/components/ui/Label"
import { MaskText } from "@/components/ui/MaskText"
import { tiers } from "@/domain/mission"
import { cn } from "@/lib/cn"
import { site } from "@/lib/site"
import { ConsentBanner } from "./ConsentBanner"
import { ConsentLink } from "./ConsentLink"
import { FooterClock } from "./FooterClock"
import { Wordmark } from "./Wordmark"

const link =
  "label-mono text-fg-muted transition-colors duration-300 hover:text-fg active:text-fg/70 cursor-pointer text-left"

const explore = [
  { href: "#journey", label: "Journey" },
  { href: "#station", label: "Station" },
  { href: "#missions", label: "Missions" },
  { href: "#plan", label: "Plan your orbit" },
  { href: "#faq", label: "Questions" },
] as const

/**
 * The close: one last invitation to book, the site in mono columns (with a
 * live UTC clock and the launch site), the consent banner, and the
 * loader's wordmark drawing its line one last time.
 */
export function SiteFooter() {
  return (
    <footer id="booking" aria-labelledby="footer-title" className="relative overflow-clip border-t border-hairline bg-surface">
      <div className="container-page flex flex-col gap-12 py-28 md:py-40">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <IndexLabel index={7} />
            <Label tone="muted">Reserve</Label>
          </div>
          <Label tone="muted" className="inline-flex items-center gap-2 whitespace-nowrap">
            <LiveDot />
            Manifest open<span className="hidden sm:inline"> · 2031 season</span>
          </Label>
        </div>
        <MaskText
          id="footer-title"
          lines={["Book the quietest", "week of your life."]}
          // Smaller than display-lg on phones, so "Book the quietest" holds one line at 375px.
          className="text-[clamp(2.125rem,8vw,9rem)] leading-[0.92] font-medium tracking-display"
        />
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <p className="max-w-md text-lg leading-relaxed text-fg-muted">
            Twenty-four seats in the first season. A refundable deposit holds your place on the manifest.
          </p>
          <div className="flex flex-wrap gap-3">
            <CtaLink href="/reserve">Reserve a seat</CtaLink>
            <CtaLink href="#plan" variant="ghost" arrow={false}>
              Plan your orbit
            </CtaLink>
          </div>
        </div>
      </div>

      <div className="container-page grid grid-cols-2 gap-x-6 gap-y-12 border-t border-hairline py-14 md:grid-cols-4">
        <Column title="Explore">
          {explore.map((item) => (
            <a key={item.href} href={item.href} className={link}>
              {item.label}
            </a>
          ))}
        </Column>
        <Column title="Missions">
          {tiers.map((tier) => (
            <a key={tier.id} href={`/reserve?tier=${tier.id}`} className={link}>
              {tier.name} · {tier.nights} nights
            </a>
          ))}
        </Column>
        <Column title="Station time" className="col-span-2 md:col-span-1">
          <span className="label-mono text-fg">
            <span className="sr-only">Coordinated Universal Time, live</span>
            <FooterClock />
          </span>
          <span className="label-mono text-fg-muted">Launch site · Mojave, California</span>
          <span className="label-mono text-fg-subtle tabular-nums">35.05° N · 118.15° W</span>
          <span className="label-mono text-fg-subtle tabular-nums">Orbit 51.6° · 408 km</span>
        </Column>
        <Column title={site.name}>
          <span className="label-mono text-fg-subtle">A fictional company · © 2031</span>
          <ConsentLink className={link} />
          <a href="#top" className={link}>
            Back to top ↑
          </a>
        </Column>
      </div>

      <Wordmark />
      <ConsentBanner />
    </footer>
  )
}

function Column({
  title,
  className,
  children,
}: {
  readonly title: string
  readonly className?: string
  readonly children: ReactNode
}) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <Label className="mb-2">{title}</Label>
      {children}
    </div>
  )
}
