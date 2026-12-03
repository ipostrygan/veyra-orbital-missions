import { navItems, site } from "@/lib/site"
import { LiveTelemetry } from "./LiveTelemetry"

/** Logo left, navigation centred on the page, live telemetry right. */
export function SiteHeader() {
  return (
    <>
      <a
        href="#main"
        className="label-mono fixed top-3 left-3 z-50 -translate-y-20 rounded-full bg-accent px-4 py-2 text-bg focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="intro-reveal fixed inset-x-0 top-0 z-40 border-b border-hairline bg-bg/70 backdrop-blur-md [--intro-delay:1.1s] intro-pending:-translate-y-full">
        <div className="container-page grid h-(--header-h) grid-cols-[1fr_auto] items-center gap-6 lg:grid-cols-[1fr_auto_1fr]">
          <a
            href="#top"
            className="label-mono justify-self-start whitespace-nowrap text-fg transition-colors duration-300 hover:text-fg-muted"
            aria-label={`${site.name}, back to top`}
          >
            {site.name}
          </a>

          <nav aria-label="Primary" className="hidden lg:block">
            <ul className="flex gap-10">
              {navItems.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="label-mono text-fg-muted transition-colors duration-300 hover:text-fg"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="justify-self-end">
            <LiveTelemetry />
          </div>
        </div>
      </header>
    </>
  )
}
