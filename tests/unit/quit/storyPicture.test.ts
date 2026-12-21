// @vitest-environment jsdom
/** YOUR STORY'S PICTURE (src/quit/story/picture.js): every word in it can be read whole, on any answers. */
import { beforeAll, describe, expect, it } from "vitest"
import { SAFE, drawPicture } from "@/src/quit/story/picture"

beforeAll(() => {
  // the picture only animates in later frames; these tests read the drawing as it is placed
  globalThis.requestAnimationFrame = () => 0
})

/** A label's box, worked out the same way the picture plans it. */
function boxOf(t: Element) {
  const size = Number(t.getAttribute("font-size"))
  const x = Number(t.getAttribute("x"))
  const y = Number(t.getAttribute("y"))
  const w = (t.textContent || "").length * size * 0.6
  const a = t.getAttribute("text-anchor")
  const left = a === "start" ? x : a === "end" ? x - w : x - w / 2
  return [left, y - size + 2, left + w, y + 1]
}

const ages = [
  { first: 24, habit: 24, now: 31 }, // the clipped one: habit the same year as the first time
  { first: 14, habit: 15, now: 45 },
  { first: 20, habit: 30, now: 31 }, // habit right before today
  { first: 18, habit: 31, now: 31 },
  { first: 16, habit: null, now: 17 },
  { first: null, habit: null, now: null },
]
const tryLists = [
  [],
  [{ age: 24, days: 3, label: "3 days" }],
  [
    { age: 25, days: 400, label: "1 year, 1 month" },
    { age: 26, days: 2, label: "2 days" },
    { age: 31, days: 60, label: "2 months" },
  ],
  [{ age: null, days: 14, label: "2 weeks" }, { age: null, days: 90, label: "3 months" }],
]

describe("the picture's words", () => {
  for (const a of ages)
    for (const tries of tryLists)
      it(`stay whole inside the picture and never overlap (ages ${a.first}/${a.habit}/${a.now}, ${tries.length} tries)`, () => {
        const box = drawPicture({ ...a, tries }, { animate: false })
        const boxes = [...box.querySelectorAll("text")].map(boxOf)
        for (const b of boxes) {
          expect(b[0]).toBeGreaterThanOrEqual(SAFE[0] - 0.01)
          expect(b[1]).toBeGreaterThanOrEqual(SAFE[1] - 0.01)
          expect(b[2]).toBeLessThanOrEqual(SAFE[2] + 0.01)
          expect(b[3]).toBeLessThanOrEqual(SAFE[3] + 0.01)
        }
        for (let i = 0; i < boxes.length; i++)
          for (let j = i + 1; j < boxes.length; j++) {
            const [p, q] = [boxes[i], boxes[j]]
            expect(p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3]).toBe(false)
          }
      })
})
