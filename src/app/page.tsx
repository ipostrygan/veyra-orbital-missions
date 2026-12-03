import { SmoothScroll } from "@/components/SmoothScroll"
import { SiteFooter } from "@/features/footer/SiteFooter"
import { SiteHeader } from "@/features/header/SiteHeader"
import { Faq } from "@/features/faq/Faq"
import { Hero } from "@/features/hero/Hero"
import { IntroLoader } from "@/features/intro/IntroLoader"
import { Journey } from "@/features/journey/Journey"
import { Planner } from "@/features/planner/Planner"
import { Station } from "@/features/station/Station"
import { Tiers } from "@/features/tiers/Tiers"

export default function Home() {
  return (
    <>
      <IntroLoader />
      <SmoothScroll />
      <SiteHeader />
      <main id="main">
        <Hero />
        <Journey />
        <Station />
        <Tiers />
        <Planner />
        <Faq />
      </main>
      <SiteFooter />
    </>
  )
}
