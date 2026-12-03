import type { Ref } from "react"
import { LIMB_TOP } from "@/components/three/planet/config"

/**
 * Sunrise on the planet's limb: the sun sits just behind it in the first
 * frame. The core is the intro's launch point, pixel for pixel (same
 * utility, same size), which is what makes the hand-off seamless: it
 * starts at the centre where the loader left it and settles onto the limb.
 */
export function HorizonLight({ ref }: { readonly ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} data-hero="light" className="absolute left-1/2" style={{ top: `${LIMB_TOP * 100}%` }}>
      <span
        data-horizon="bloom"
        className="absolute top-0 left-0 block h-[34svh] w-[min(120vw,88rem)] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_50%_50%_at_50%_50%,rgb(255_90_31/0.13),rgb(255_90_31/0.035)_45%,transparent_70%)]"
      />
      <span
        data-horizon="flare"
        className="absolute top-0 left-0 block h-px w-[min(64vw,44rem)] -translate-x-1/2 -translate-y-1/2 bg-[linear-gradient(90deg,transparent,rgb(255_90_31/0.3)_32%,rgb(255_150_110/0.95)_50%,rgb(255_90_31/0.3)_68%,transparent)]"
      />
      <span className="launch-point absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2" />
    </div>
  )
}
