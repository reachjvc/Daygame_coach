// @vitest-environment jsdom
/** YOUR STORY'S PICTURE (src/quit/story/picture.js): a line from born to today, with his tries where they were in his life. */
import { beforeAll, describe, expect, it } from "vitest"
import { SAFE, drawPicture, spread } from "@/src/quit/story/picture"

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
const words = (box: HTMLElement) => [...box.querySelectorAll("text")].map((t) => t.textContent)
/** The x of the text that says exactly `str`. */
const xOf = (box: HTMLElement, str: string) => Number([...box.querySelectorAll("text")].find((t) => t.textContent === str)!.getAttribute("x"))

const ages = [
  { first: 24, habit: 24, now: 31 }, // his: habit the same year as the first time
  { first: 14, habit: 15, now: 45 },
  { first: 20, habit: 30, now: 31 },
  { first: 18, habit: 31, now: 31 },
  { first: 16, habit: null, now: 17 },
  { first: null, habit: null, now: null },
]
const tryLists = [
  [],
  [{ age: 24, days: 3, label: "3 days" }],
  [
    { age: 25, days: 400, label: "1.1 years" },
    { age: 26, days: 2, label: "2 days" },
    { age: 31, days: 60, label: "2 months" },
  ],
  [{ age: null, days: 14, label: "2 weeks" }, { age: null, days: 90, label: "3 months" }],
  [{ age: 30, days: 67, label: "67 days" }, { age: 31, days: 90, label: "3 months" }], // his 21 Dec screenshot
  Array.from({ length: 30 }, (_, i) => ({ age: 24 + (i % 8), days: 1 + i * 20, label: `${1 + i * 20} days` })), // the most tries he can add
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

describe("the line", () => {
  it("starts at birth and ends today, with his ages named", () => {
    const box = drawPicture({ first: 24, habit: 24, now: 31, tries: [] }, { animate: false })
    expect(words(box)).toEqual(expect.arrayContaining(["Born", "Started, habit · 24", "Today · 31"]))
    expect(xOf(box, "Born")).toBeLessThan(xOf(box, "Today · 31"))
  })

  it("puts a try where it was in his life: at 30 and 31 of 31 years, both close to today", () => {
    const box = drawPicture({ first: 24, habit: 24, now: 31, tries: [{ age: 30, days: 67, label: "67 days" }, { age: 31, days: 90, label: "3 months" }] }, { animate: false })
    const dots = [...box.querySelectorAll("circle")].map((c) => Number(c.getAttribute("cx")))
    const born = 20
    const today = 262
    // a dot at age 30 sits 30/31 of the way from born to today
    expect(dots.some((x) => Math.abs(x - (born + ((today - born) * 30) / 31)) < 0.5)).toBe(true)
    expect(dots.some((x) => Math.abs(x - today) < 0.5)).toBe(true)
    expect(words(box)).toEqual(expect.arrayContaining(["At 30 · 67 days", "At 31 · 3 months"]))
  })

  it("does not guess where a try without an age goes", () => {
    const box = drawPicture({ first: 24, habit: 24, now: 31, tries: [{ age: null, days: 67, label: "67 days" }] }, { animate: false })
    expect(words(box).some((w) => (w || "").includes("67 days"))).toBe(false)
  })

  it("always writes the longest try's callout, even among 30 tries", () => {
    const tries = Array.from({ length: 30 }, (_, i) => ({ age: 24 + (i % 8), days: i === 7 ? 5000 : 1 + i, label: i === 7 ? "longest" : `${1 + i} days` }))
    const box = drawPicture({ first: 24, habit: 24, now: 31, tries }, { animate: false })
    expect(words(box)).toContain("At 31 · longest")
  })
})

describe("spread", () => {
  it("pushes labels apart inside the row, and leaves out the least kept when they cannot all fit", () => {
    const out = spread([{ x: 50, w: 40, keep: 1 }, { x: 52, w: 40, keep: 2 }], 0, 200, 6)
    expect(out[1]! - out[0]!).toBeGreaterThanOrEqual(46)
    const tight = spread([{ x: 50, w: 60, keep: 1 }, { x: 52, w: 60, keep: 2 }], 0, 100, 6)
    expect(tight).toEqual([null, expect.any(Number)])
  })
})
