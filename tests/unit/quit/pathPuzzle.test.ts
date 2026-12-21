/**
 * THE PATH PUZZLES IN "CRAVING NOW?" (his note, 21 Dec 2026: "i dont think this puzzle is even completable. We need like
 * 15 different puzzles that come randomly, and all should obviously be solvable").
 *
 * The puzzles are fixed boards in `src/quit/page/data/sos.json`. Each test below checks one thing about them, with a
 * solver written separately from the page (tests/support/pathPuzzle.ts).
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { applyTurns, isSolved, masks, solve, turn, type PathPuzzle } from "@/tests/support/pathPuzzle"

const sos = JSON.parse(readFileSync(path.join(process.cwd(), "src/quit/page/data/sos.json"), "utf8")) as { puzzles: PathPuzzle[] }
const puzzles = sos.puzzles

describe("path puzzles: the set", () => {
  it("there are at least 15", () => {
    expect(puzzles.length).toBeGreaterThanOrEqual(15)
  })
  it("no two puzzles are the same board", () => {
    expect(new Set(puzzles.map((p) => `${p.from}/${p.to}/${p.g.join("")}`)).size).toBe(puzzles.length)
  })
  it("every board is square, with one hex digit per tile, and the walker and flag on real rows", () => {
    for (const [i, p] of puzzles.entries()) {
      expect({ i, rows: p.g.length }).toEqual({ i, rows: p.n })
      p.g.forEach((row) => expect(row).toMatch(new RegExp(`^[0-9a-f]{${p.n}}$`)))
      expect(p.from).toBeGreaterThanOrEqual(0)
      expect(p.from).toBeLessThan(p.n)
      expect(p.to).toBeGreaterThanOrEqual(0)
      expect(p.to).toBeLessThan(p.n)
    }
  })
  it("no tile is empty (a tile with no open side would be dead)", () => {
    for (const [i, p] of puzzles.entries()) expect({ i, empty: masks(p).flat().filter((m) => m === 0).length }).toEqual({ i, empty: 0 })
  })
})

describe("path puzzles: every one can be solved, and none starts solved", () => {
  it("every puzzle has a solution", () => {
    const unsolvable = puzzles.map((p, i) => (solve(p) ? -1 : i)).filter((i) => i >= 0)
    expect(unsolvable).toEqual([])
  })
  it("the solver's turns really clear the path, by the page's rules", () => {
    const bad = puzzles.map((p, i) => ({ p, i })).filter(({ p }) => !isSolved(applyTurns(masks(p), solve(p)!), p.from, p.to)).map(({ i }) => i)
    expect(bad).toEqual([])
  })
  it("no puzzle is already solved when it is handed out", () => {
    const solved = puzzles.map((p, i) => (isSolved(masks(p), p.from, p.to) ? i : -1)).filter((i) => i >= 0)
    expect(solved).toEqual([])
  })
  it("every puzzle needs at least four turns, so none is a one-tap win", () => {
    const easy = puzzles.map((p, i) => ({ i, turns: solve(p)!.flat().reduce((a, b) => a + b, 0) })).filter((x) => x.turns < 4)
    expect(easy).toEqual([])
  })
})

describe("path puzzles: the checker itself", () => {
  it("a board with a walled-off flag has no solution", () => {
    // column 0 is all upright straights: the walker's tile can turn to open on its left, but its only way on is up or down
    // into more of the same, and the last column is all dead-end stubs that never open on the right with a way in
    const walled: PathPuzzle = { n: 3, from: 0, to: 0, g: ["511", "511", "511"] }
    expect(solve(walled)).toBeNull()
  })
  it("a straight row of tiles lying the right way is solved, and one turned wrong is not", () => {
    expect(isSolved([[10, 10, 10], [5, 5, 5], [5, 5, 5]], 0, 0)).toBe(true)
    expect(isSolved([[10, 5, 10], [5, 5, 5], [5, 5, 5]], 0, 0)).toBe(false)
  })
  it("four quarter turns bring any tile home", () => {
    for (let m = 1; m < 16; m++) expect(turn(turn(turn(turn(m))))).toBe(m)
  })
})
