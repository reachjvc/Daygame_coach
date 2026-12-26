// @vitest-environment node
/** TWO WAITING CHANGES ON ONE LONG LINE (scripts/quit/waiting.mjs, `mergeWords`). */
import { expect, it } from "vitest"
import { mergeWords } from "../../../scripts/quit/waiting.mjs"

const BASE = "const DEF = { a: 1, b: 2, c: 3, d: 4 };\nnext line\n"

it("keeps both changes when they touch different words of one line", () => {
  expect(mergeWords(BASE.replace("a: 1", "a: 9"), BASE, BASE.replace("d: 4", "d: 8"))).toBe(
    "const DEF = { a: 9, b: 2, c: 3, d: 8 };\nnext line\n",
  )
})

it("reports a clash when both change the same word", () => {
  expect(mergeWords(BASE.replace("a: 1", "a: 9"), BASE, BASE.replace("a: 1", "a: 7"))).toBeNull()
})
