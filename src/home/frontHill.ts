/**
 * THE HILL ON THE FRONT PAGE, AND THE STONE ON IT (`frontFilm.ts` draws both).
 *
 * The stone moves by its own weight: he shoves it up in heaves, it stalls,
 * gathers speed on the way back and runs out on the level ground at the foot.
 * It never stops by itself halfway down a slope.
 */
import { clamp } from "./frontScenery"

type Pt = readonly [number, number]

export const STONE_R = 74
/** The part of the stone's radius that carries it: its edge is rough. */
const ROUND = STONE_R * 0.95
/** Where the stone is when the film opens, and the second it gets away from him. */
export const STONE_START = 278
export const SLIP_AT = 2.7
/** The three tops. */
export const PEAKS = [1920, 2720, 3520] as const

/** Level ground before this point, the climb after it. */
const FOOT_OF_HILL = 215
const BEND = 30
/** The ground from the first top on: [x, y, slope], joined by smooth curves. */
const TOPS = [[1700, -680, -0.4], [PEAKS[0], -728, 0], [2320, -625, 0], [PEAKS[1], -765, 0], [3120, -650, 0], [PEAKS[2], -800, 0], [3800, -745, 0.3]] as const

/** Level at the foot, a steady slope up to the first top, then a valley before each next one. */
export function groundY(x: number): number {
  const first = TOPS[0], end = TOPS[TOPS.length - 1]
  if (x <= first[0]) {
    const up = (x - FOOT_OF_HILL) / BEND
    const climbed = up > 30 ? x : FOOT_OF_HILL + BEND * Math.log1p(Math.exp(up))
    return -0.4 * climbed + (Math.sin(x * 0.021) * 5 + Math.sin(x * 0.057) * 2) * clamp((first[0] - x) / 200) * clamp((x - 100) / 400, 0.15)
  }
  if (x >= end[0]) return end[1] + (x - end[0]) * end[2]
  let i = 0
  while (x > TOPS[i + 1][0]) i++
  const [x0, y0, m0] = TOPS[i], [x1, y1, m1] = TOPS[i + 1], d = x1 - x0, t = (x - x0) / d
  return (2 * t ** 3 - 3 * t * t + 1) * y0 + (t ** 3 - 2 * t * t + t) * d * m0 + (3 * t * t - 2 * t ** 3) * y1 + (t ** 3 - t * t) * d * m1
}
export const slope = (x: number) => Math.atan2(groundY(x + 4) - groundY(x - 4), 8)

/** The height of the stone's middle: it rolls over small bumps, it does not dip into them. */
export function stoneY(x: number): number {
  let y = Infinity
  for (let i = -8; i <= 8; i++) {
    const dx = (i / 9) * ROUND
    y = Math.min(y, groundY(x + dx) - Math.sqrt(ROUND * ROUND - dx * dx))
  }
  return y
}

/** The point on the stone's near side at height `y`, where his hands go. */
export function stoneSide(x: number, y: number): Pt {
  const dy = clamp(y - stoneY(x), -ROUND * 0.9, ROUND * 0.9)
  return [x - Math.sqrt(ROUND * ROUND - dy * dy), y]
}

export interface Stone { x: number; v: number }

/** His shove: a heave with every step, weaker and weaker until the stone stands still. */
const shove = (t: number) => {
  const tired = clamp((t - 1.4) / 1.1)
  return 31 * (0.62 + 0.38 * Math.sin(t * 4.4)) * (1 - tired * tired * (3 - 2 * tired))
}

/** Moves the stone on by `dt`; `t` is the time since the film began. */
export function moveStone(s: Stone, t: number, dt: number): void {
  if (t < SLIP_AT) { s.v = shove(t); s.x += s.v * dt; return }
  const steps = Math.max(1, Math.ceil(dt * 240)), d = dt / steps
  for (let i = 0; i < steps; i++) {
    const pull = 640 * Math.sin(slope(s.x))
    // He digs in once there is level ground under him.
    const brake = 60 + (70 + 2.4 * Math.abs(s.v)) * clamp((FOOT_OF_HILL + 35 - s.x) / 60)
    if (s.v > -1 && -pull <= brake) { s.v = 0; return }
    s.v = Math.min(0, s.v + (pull + brake) * d)
    s.x += s.v * d
  }
}
