/**
 * HOW THE MAN ON THE FRONT PAGE WALKS AND RUNS (`frontFilm.ts` draws him).
 *
 * A step has two halves. While a foot is down it stays on one spot of the
 * ground and the body passes over it; then it kicks up behind, folds under the
 * hip and reaches forward. The phase comes from the distance covered, never
 * from the clock, so a foot on the ground cannot slide.
 *
 * Lengths are world pixels; he is about 90 tall. `x` is ahead of the hip.
 */

export interface Gait {
  /** Ground covered by one full cycle: a step of each leg. */
  stride: number
  /** The part of the cycle a foot is on the ground. Under 0.5 he is in the air between steps: a run. */
  down: number
  /** Where the foot lands, ahead of the hip. */
  land: number
  /** The foot's way through the air: [part of the flight, ahead of the hip, above the ground]. */
  air: readonly (readonly [number, number, number])[]
  /** How far the body rises between steps. */
  bounce: number
}

export const RUN: Gait = {
  stride: 190, down: 0.3, land: 30, bounce: 4.5,
  air: [[0.16, -40, 15], [0.34, -30, 29], [0.52, -6, 28], [0.7, 20, 20], [0.86, 36, 10]],
}
export const PUSH: Gait = {
  stride: 74, down: 0.62, land: 10, bounce: 1,
  air: [[0.3, -30, 7], [0.6, -8, 9], [0.85, 10, 4]],
}

const turn = (p: number) => p - Math.floor(p)

/** A smooth line through `p1` and `p2`, given the points on either side and when each is reached. */
function through(t: number, k: readonly number[], v: readonly number[]): number {
  const [t0, t1, t2, t3] = k, d = t2 - t1, u = (t - t1) / d
  const m1 = ((v[2] - v[0]) / (t2 - t0)) * d, m2 = ((v[3] - v[1]) / (t3 - t1)) * d
  return (2 * u ** 3 - 3 * u * u + 1) * v[1] + (u ** 3 - 2 * u * u + u) * m1 + (3 * u * u - 2 * u ** 3) * v[2] + (u ** 3 - u * u) * m2
}

export interface Foot {
  /** Ahead of the hip, and above the ground. */
  x: number
  lift: number
  /** How far the toes point down, in radians. */
  toe: number
  down: boolean
}

/** One foot at `phase` (0 is the moment it lands). The other foot is half a cycle away. */
export function footAt(gait: Gait, phase: number): Foot {
  const p = turn(phase), leave = gait.land - gait.down * gait.stride
  if (p < gait.down) {
    const heel = Math.max(0, p / gait.down - 0.6) / 0.4
    return { x: gait.land - p * gait.stride, lift: heel * heel * 4, toe: heel * 0.9 - Math.max(0, 0.25 - p * 5), down: true }
  }
  const u = (p - gait.down) / (1 - gait.down)
  // One point of the ground on either side, so the foot leaves and lands at the ground's own speed.
  const slip = 0.06 * (1 - gait.down) * gait.stride
  const way = [[-0.06, leave + slip, 1], [0, leave, 4], ...gait.air, [1, gait.land, 0], [1.06, gait.land - slip, 0]]
  let i = 1
  while (i < way.length - 3 && u > way[i + 1][0]) i++
  const four = way.slice(i - 1, i + 3), when = four.map((w) => w[0])
  return {
    x: through(u, when, four.map((w) => w[1])),
    lift: Math.max(0, through(u, when, four.map((w) => w[2]))),
    toe: u < 0.35 ? 0.9 + u * 1.2 : 1.32 - ((u - 0.35) / 0.65) * 1.57,
    down: false,
  }
}

/** How far the body is above its middle height: lowest over a planted foot, highest between two steps. */
export function bodyRise(gait: Gait, phase: number): number {
  return -gait.bounce * Math.cos((turn(phase) - gait.down / 2) * Math.PI * 4)
}

export interface Arm { shoulder: number; elbow: number }
/** An arm swings against the leg on its side; the elbow closes in front and opens behind. */
export function armAt(phase: number): Arm {
  const s = Math.cos((turn(phase) - 0.86) * Math.PI * 2)
  return { shoulder: -0.18 - s * 0.82, elbow: 1.72 - s * 0.3 }
}
