/**
 * HIS FEET WHEN HE IS NOT RUNNING (`frontFilm.ts` draws him; running is
 * `frontRunner.ts`). Each foot stays where it is on the ground until his body
 * has moved too far from it; then it is lifted and set down in a new place,
 * one foot at a time. So he shoves, stumbles back and steps in to strike
 * without sliding.
 */
import { clamp, ease } from "./frontScenery"

export interface Step {
  /** Where the foot is on the hill, and how far above it. */
  x: number
  lift: number
  from: number
  to: number
  /** How far through the step, 0 to 1; 1 is standing. */
  u: number
  time: number
}
/** The near foot, then the far one. */
export type Feet = [Step, Step]

export interface Stance {
  /** Where the feet belong when he stands. */
  home: readonly [number, number]
  /** He is walking (forwards or backwards) around this spot, with steps this far to either side. */
  walk?: { middle: number; half: number }
  /** How fast his body moves. */
  speed: number
}

const stand = (x: number): Step => ({ x, lift: 0, from: x, to: x, u: 1, time: 1 })
export const plant = (near: number, far: number): Feet => [stand(near), stand(far)]
/** How far a foot may be off its place before he moves it: less once he stands still. */
const nearEnough = (speed: number) => (Math.abs(speed) < 6 ? 3 : 8)

export function moveFeet(feet: Feet, stance: Stance, dt: number): void {
  const { walk, speed, home } = stance, way = Math.sign(speed), walking = walk && Math.abs(speed) > 12
  for (const f of feet) {
    if (f.u >= 1) continue
    f.u = Math.min(1, f.u + dt / f.time)
    f.x = f.from + (f.to - f.from) * ease(f.u)
    f.lift = Math.sin(f.u * Math.PI) * clamp(Math.abs(f.to - f.from) * 0.28, 2, 9)
  }
  if (feet.some((f) => f.u < 1)) return
  /** How badly each foot needs to move; the worst one goes first. */
  const need = feet.map((f, i) => (walking ? (walk.middle - f.x) * way - walk.half : Math.abs(f.x - home[i]) - nearEnough(speed)))
  const i = need[0] >= need[1] ? 0 : 1
  if (need[i] <= 0) return
  const f = feet[i]
  f.time = walking ? clamp((walk.half * 0.9) / Math.abs(speed), 0.13, 0.36) : 0.24
  f.from = f.x; f.u = 0
  f.to = walking ? walk.middle + way * walk.half + speed * f.time : home[i] + speed * f.time * 0.5
}
