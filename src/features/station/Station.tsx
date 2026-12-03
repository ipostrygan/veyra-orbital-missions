import { BackgroundWord } from "@/components/ui/BackgroundWord"
import { RevealWords } from "@/components/ui/RevealWords"
import { Cabins } from "./cabins/Cabins"
import { Experiences } from "./experiences/Experiences"
import { Views } from "./views/Views"

/**
 * Chapter three, the station: the suites as one pinned stage, a statement
 * that brightens word by word, the view from the windows, and the
 * experiences on board.
 */
export function Station() {
  return (
    <section id="station" aria-labelledby="station-title" className="relative isolate bg-bg">
      <Cabins />

      <div className="relative overflow-clip py-32 md:py-48">
        <BackgroundWord className="top-1/2 -right-[0.1em] -translate-y-1/2">Veyra</BackgroundWord>
        <div className="container-page">
          <RevealWords
            text="Every surface was drawn for a body that floats. Light follows the sun outside, not a clock. The only sound is your own breath and, sometimes, the hum of a planet turning beneath you."
            className="max-w-5xl text-display-md font-medium"
          />
        </div>
      </div>

      <Views />
      <Experiences />
    </section>
  )
}
