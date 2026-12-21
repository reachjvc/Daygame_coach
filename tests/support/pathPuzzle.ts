/**
 * The rules of the path puzzle in "Craving now?" (src/quit/page/js/15-sos-tools.js), written a second time, on purpose,
 * with a solver. A tile is a set of open sides, one bit each: 1 up, 2 right, 4 down, 8 left. A quarter turn moves every
 * bit one side round. The walker stands left of row `from`; the flag stands right of row `to`. The puzzle is solved when
 * open sides join the walker's tile to the flag's tile, and that last tile is open on its right.
 */
export interface PathPuzzle {
  n: number
  from: number
  to: number
  /** One string per row; one hex digit per tile (the open sides, as above). */
  g: string[]
}

const SIDES: { bit: number; dr: number; dc: number; back: number }[] = [
  { bit: 1, dr: -1, dc: 0, back: 4 },
  { bit: 2, dr: 0, dc: 1, back: 8 },
  { bit: 4, dr: 1, dc: 0, back: 1 },
  { bit: 8, dr: 0, dc: -1, back: 2 },
]

export const turn = (m: number): number => ((m << 1) | (m >> 3)) & 15

export const masks = (p: PathPuzzle): number[][] => p.g.map((row) => [...row].map((ch) => parseInt(ch, 16)))

/** Is the walker joined to the flag, given every tile as it lies now? */
export function isSolved(grid: number[][], from: number, to: number): boolean {
  const n = grid.length
  if (!(grid[from][0] & 8)) return false
  const on = new Set<string>([`${from},0`])
  const queue: [number, number][] = [[from, 0]]
  while (queue.length) {
    const [r, c] = queue.shift()!
    for (const s of SIDES) {
      const a = r + s.dr
      const b = c + s.dc
      if (!(grid[r][c] & s.bit) || a < 0 || a >= n || b < 0 || b >= n || on.has(`${a},${b}`) || !(grid[a][b] & s.back)) continue
      on.add(`${a},${b}`)
      queue.push([a, b])
    }
  }
  return on.has(`${to},${n - 1}`) && !!(grid[to][n - 1] & 2)
}

/** How many quarter turns put `m` into a shape with both sides open, or -1 when no turn does. */
function turnsToOpen(m: number, a: number, b: number): number {
  let x = m
  for (let k = 0; k < 4; k++) {
    if ((x & a) && (x & b)) return k
    x = turn(x)
  }
  return -1
}

/**
 * Finds quarter turns (0 to 3 per tile) that solve the puzzle, or null when none exist. It looks for a path of tiles from
 * the walker to the flag in which every tile can be turned to open the side it is entered by and the side it is left by.
 */
export function solve(p: PathPuzzle): number[][] | null {
  const grid = masks(p)
  const n = grid.length
  const turns = grid.map((row) => row.map(() => 0))
  const seen = new Set<string>()
  const walk = (r: number, c: number, enteredBy: number): boolean => {
    seen.add(`${r},${c}`)
    // the flag's tile: entered by `enteredBy`, left on the right
    if (r === p.to && c === n - 1) {
      const k = turnsToOpen(grid[r][c], enteredBy, 2)
      if (k >= 0) {
        turns[r][c] = k
        return true
      }
    }
    for (const s of SIDES) {
      const a = r + s.dr
      const b = c + s.dc
      if (a < 0 || a >= n || b < 0 || b >= n || seen.has(`${a},${b}`)) continue
      const k = turnsToOpen(grid[r][c], enteredBy, s.bit)
      if (k < 0 || enteredBy === s.bit) continue
      turns[r][c] = k
      if (walk(a, b, s.back)) return true
    }
    seen.delete(`${r},${c}`)
    return false
  }
  return walk(p.from, 0, 8) ? turns : null
}

/** The tiles after the given turns. */
export function applyTurns(grid: number[][], turns: number[][]): number[][] {
  return grid.map((row, r) =>
    row.map((m, c) => {
      let x = m
      for (let k = 0; k < turns[r][c]; k++) x = turn(x)
      return x
    }),
  )
}
