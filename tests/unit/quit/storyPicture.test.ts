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
  [{ age: 30, days: 100, label: "100 days" }, { age: 31, days: 68, label: "68 days" }], // his 21 Dec screenshot: both squeezed into today
  Array.from({ length: 30 }, (_, i) => ({ age: 24 + (i % 8), days: 1 + i * 20, label: "" })), // the most tries he can add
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

/** Where each try's flag stands, left to right as drawn. */
const flags = (box: HTMLElement) =>
  [...box.querySelectorAll("g[transform]")]
    .map((g) => (g.getAttribute("transform") || "").match(/translate\(([-\d.]+),([-\d.]+)\)/))
    .filter((x): x is RegExpMatchArray => !!x)
    .map((x) => [Number(x[1]), Number(x[2])])
    .filter(([x]) => x !== 312) // the summit's flag

describe("the picture's tries", () => {
  for (const a of ages)
    for (const tries of tryLists.filter((t) => t.length))
      it(`each stand on their own flag, in order, before today and below the top edge (ages ${a.first}/${a.now}, ${tries.length} tries)`, () => {
        const f = flags(drawPicture({ ...a, tries }, { animate: false }))
        // a hill too thin for a flag (many tries) shows without one; the longest try always keeps its gold flag
        expect(f.length).toBeGreaterThan(0)
        expect(f.length).toBeLessThanOrEqual(tries.length)
        if (tries.length <= 5) expect(f).toHaveLength(tries.length)
        for (let i = 1; i < f.length; i++) expect(f[i][0]).toBeGreaterThan(f[i - 1][0] + 2)
        for (const [x, y] of f) {
          expect(x).toBeLessThan(268)
          expect(y - 23).toBeGreaterThanOrEqual(SAFE[1] - 0.01) // the tallest flag stays inside the picture
        }
      })
})

describe("the longest try", () => {
  it("always has its length written next to it, even when tries crowd together", () => {
    const box = drawPicture(
      { first: 24, habit: 24, now: 31, tries: [{ age: 30, days: 100, label: "100 days" }, { age: 31, days: 68, label: "68 days" }] },
      { animate: false },
    )
    expect([...box.querySelectorAll("text")].map((t) => t.textContent)).toContain("100 days")
  })
})
