import { describe, expect, it } from "vitest"
import { moveFeet, plant } from "@/src/home/frontFeet"
import { moveStone, SLIP_AT, slope, STONE_START } from "@/src/home/frontHill"

/** The film's opening (his note, 2026-12-26: "a bit of movement in the start that could be more realistic"). */
const DT = 1 / 60

function roll(dt = DT) {
  const s = { x: STONE_START, v: 0 }, path: { t: number; x: number; v: number }[] = []
  for (let t = dt; t < 5; t += dt) { moveStone(s, t, dt); path.push({ t, ...s }) }
  return path
}

describe("the stone", () => {
  it("rolls back further than he pushed it, and lies still before the next scene", () => {
    const path = roll(), top = Math.max(...path.map((p) => p.x)), end = path[path.length - 1]
    expect(top).toBeGreaterThan(STONE_START + 20)
    expect(end.x).toBeLessThan(STONE_START)
    expect(end.v).toBe(0)
  })

  it("keeps gathering speed while it is on the steep part", () => {
    const steep = roll().filter((p) => p.t > SLIP_AT + 0.1 && p.v < 0 && slope(p.x) < -0.3)
    expect(steep.length).toBeGreaterThan(10)
    for (let i = 1; i < steep.length; i++) expect(steep[i].v).toBeLessThan(steep[i - 1].v)
  })

  it("ends in the same place on a slow phone", () => {
    const at = (dt: number) => roll(dt).pop()!.x
    expect(Math.abs(at(1 / 30) - at(1 / 120))).toBeLessThan(3)
  })
})

describe("his feet", () => {
  it.each([25, -150])("one is always planted when he moves at %d", (speed) => {
    let body = 0
    const feet = plant(5, -25)
    for (let i = 0; i < 240; i++) {
      const before = feet.map((f) => f.x)
      body += speed * DT
      moveFeet(feet, { home: [body + 5, body - 25], walk: { middle: body - 10, half: 17 }, speed }, DT)
      expect(feet.filter((f, n) => f.x === before[n]).length).toBeGreaterThanOrEqual(1)
      for (const f of feet) expect(Math.abs(f.x - body)).toBeLessThan(50)
    }
  })
})
