import { describe, expect, it } from "vitest"
import { footAt, PUSH, RUN, type Gait } from "@/src/home/frontRunner"

/** The man on the front page once ran with sliding feet (his note, 2026-12-26: "His running is weird"). */
const steps = Array.from({ length: 101 }, (_, i) => i / 100)

describe.each<[string, Gait]>([["running", RUN], ["pushing the stone", PUSH]])("%s", (_, gait) => {
  it("keeps a planted foot on one spot while the body moves over it", () => {
    const spots = steps.slice(0, -1).map((p) => ({ p, foot: footAt(gait, p) })).filter((s) => s.foot.down).map((s) => s.p * gait.stride + s.foot.x)
    expect(spots.length).toBeGreaterThan(10)
    for (const spot of spots) expect(spot).toBeCloseTo(spots[0], 5)
  })

  it("moves the foot without a jump, all the way round", () => {
    for (const p of steps) {
      const a = footAt(gait, p), b = footAt(gait, p + 0.01)
      expect(Math.hypot(a.x - b.x, a.lift - b.lift)).toBeLessThan(gait.stride * 0.04)
    }
  })
})

it("running has moments with both feet in the air", () => {
  expect(steps.some((p) => !footAt(RUN, p).down && !footAt(RUN, p + 0.5).down)).toBe(true)
})
