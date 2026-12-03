import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
} from "three"

/** One full turn of the phrase; it repeats seamlessly around every ring. */
const PHRASE = ["LAUNCH", "ORBIT", "STATION", "RETURN"] as const
const SEPARATOR = "//"

const HEIGHT = 128
const FONT_SIZE = 72
/** The mono label tracking, 0.12em. */
const TRACKING = 0.12 * FONT_SIZE
const TEXT = "#EDEDEA"
const ACCENT = "#FF5A1F"

export type RingText = {
  readonly texture: CanvasTexture
  /** Width over height of one phrase, to keep glyphs in proportion on any ring. */
  readonly aspect: number
}

/** The page's mono face, as next/font registered it (a hashed family name). */
function monoFamily(): string {
  const family = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim()
  return family || "ui-monospace, monospace"
}

async function draw(): Promise<RingText> {
  const font = `500 ${FONT_SIZE}px ${monoFamily()}`
  // Draw with the real face, not the fallback that shows while it loads.
  await document.fonts.load(font)

  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")
  if (!context) throw new Error("2D canvas unavailable")

  const runs = PHRASE.flatMap((word) => [
    { text: word, colour: TEXT },
    { text: SEPARATOR, colour: ACCENT },
  ])
  const space = FONT_SIZE * 0.62
  context.font = font
  const advance = (text: string) =>
    [...text].reduce((width, glyph) => width + context.measureText(glyph).width + TRACKING, 0)
  const width = Math.ceil(runs.reduce((total, run) => total + advance(run.text) + space, 0))

  canvas.width = width
  canvas.height = HEIGHT
  // Resizing the canvas resets its state.
  context.font = font
  context.textBaseline = "middle"

  let x = space / 2
  for (const run of runs) {
    context.fillStyle = run.colour
    for (const glyph of run.text) {
      context.fillText(glyph, x, HEIGHT / 2 + FONT_SIZE * 0.04)
      x += context.measureText(glyph).width + TRACKING
    }
    x += space
  }

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  // The ring's u runs over several copies of the phrase.
  texture.wrapS = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.anisotropy = 8
  return { texture, aspect: width / HEIGHT }
}

let pending: Promise<RingText> | null = null

/** One promise for the page's lifetime, so React's `use()` sees the same one on every render. */
export function loadRingText(): Promise<RingText> {
  pending ??= draw()
  return pending
}

/**
 * A flat annulus in the XY plane, facing +Z, with UVs that run around it:
 * u follows the ring clockwise (so the text reads left to right across the
 * top), v runs from the inner edge to the outer one (glyph tops outward).
 */
export function createRingGeometry(
  radius: number,
  width: number,
  aspect: number,
  segments: number,
): BufferGeometry {
  const inner = radius - width / 2
  const outer = radius + width / 2
  // Whole repeats only, so the phrase meets itself at the seam.
  const repeats = Math.max(1, Math.round((Math.PI * 2 * radius) / (width * aspect)))

  const positions = new Float32Array((segments + 1) * 2 * 3)
  const uvs = new Float32Array((segments + 1) * 2 * 2)
  const indices: number[] = []

  for (let i = 0; i <= segments; i += 1) {
    const share = i / segments
    const angle = -share * Math.PI * 2
    const cos = Math.cos(angle)
    const sin = Math.sin(angle)
    positions.set([cos * inner, sin * inner, 0, cos * outer, sin * outer, 0], i * 6)
    uvs.set([share * repeats, 0, share * repeats, 1], i * 4)
    if (i < segments) {
      const a = i * 2
      // Counter-clockwise seen from +Z.
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new BufferAttribute(positions, 3))
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeBoundingSphere()
  return geometry
}
