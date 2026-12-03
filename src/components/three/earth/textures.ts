import { RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from "three"
import type { QualityTier } from "./quality"
import type { EarthTextures } from "./shaders"
// Imported rather than served from /public, so the URLs are content-hashed
// and cached immutably. Source: Solar System Scope (CC BY 4.0), from NASA data.
import clouds1k from "./textures/earth-clouds-1k.jpg"
import clouds2k from "./textures/earth-clouds-2k.jpg"
import day1k from "./textures/earth-day-1k.jpg"
import day4k from "./textures/earth-day-4k.jpg"
import night1k from "./textures/earth-night-1k.jpg"
import night4k from "./textures/earth-night-4k.jpg"

const SOURCES: Record<QualityTier, Record<keyof EarthTextures, string>> = {
  // ~2.3 MB: the camera pushes into the day map and the city lights, so both get 4K.
  full: { day: day4k.src, night: night4k.src, clouds: clouds2k.src },
  // ~325 KB for phones.
  lite: { day: day1k.src, night: night1k.src, clouds: clouds1k.src },
}

/** Grazing angles near the limb blur badly without it. Clamped by three.js to what the GPU supports. */
const ANISOTROPY = 8

const cache = new Map<QualityTier, Promise<EarthTextures>>()

async function load(tier: QualityTier): Promise<EarthTextures> {
  const loader = new TextureLoader()
  const sources = SOURCES[tier]
  const [day, night, clouds] = await Promise.all([
    loader.loadAsync(sources.day),
    loader.loadAsync(sources.night),
    loader.loadAsync(sources.clouds),
  ])
  const configure = (texture: Texture, colour: boolean): Texture => {
    if (colour) texture.colorSpace = SRGBColorSpace
    texture.anisotropy = ANISOTROPY
    return texture
  }
  configure(day, true)
  configure(night, true)
  configure(clouds, false)
  // Clouds drift by shifting their UVs, so they wrap around the sphere.
  clouds.wrapS = RepeatWrapping
  return { day, night, clouds }
}

/**
 * One promise per tier, kept for the page's lifetime, so React's `use()`
 * sees the same promise on every render and the textures load once.
 */
export function loadEarthTextures(tier: QualityTier): Promise<EarthTextures> {
  let pending = cache.get(tier)
  if (!pending) {
    pending = load(tier)
    cache.set(tier, pending)
  }
  return pending
}
