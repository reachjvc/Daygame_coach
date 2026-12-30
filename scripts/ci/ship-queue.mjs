/**
 * THE SHIP QUEUE: SHIPS THAT WAIT ARE TESTED TOGETHER, ONE RUN AT A TIME (used by scripts/ship.mjs).
 *
 * Why (2026-12-30): one ship starts about 27 jobs on GitHub, which runs 20 of ours at once. Alone it took 10 minutes;
 * on 28 December, with several ships side by side, each took 30 to 44. His yes: "Yes build these".
 *
 * Every ship.mjs on this PC writes a ticket in one folder and then waits. Whoever holds the lock tests the oldest
 * tickets together, writes the answer on each ticket, and lets the lock go. So a lone ship starts at once, and everything
 * that arrives while a run is busy goes into the next one.
 *
 * A red batch does not say who broke it: every ticket in it gets a `limit` of half the batch, so the next runs are
 * smaller until a red run has one ticket, and that one is told. No ticket reaches main without a green run on exactly the
 * commit main moves to.
 */

import { existsSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"

/** The most ships in one run: a red run of 8 needs at most 3 more rounds to find the culprit. */
export const MOST = 8

/**
 * @typedef {{ id: string, at: number, branch: string, sha: string, owner: { pid: number, born: string }, limit?: number,
 *   state?: "shipped" | "failed", main?: string, why?: string, seen?: string }} Ticket
 */

/**
 * The tickets for the next run: the oldest first, never more than any one of them allows.
 * @param {Ticket[]} tickets @returns {Ticket[]}
 */
export function nextBatch(tickets) {
  const batch = []
  let most = MOST
  for (const t of tickets.filter((t) => !t.state).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))) {
    const allowed = Math.min(most, t.limit ?? MOST)
    if (batch.length + 1 > allowed) break
    batch.push(t)
    most = allowed
  }
  return batch
}

/** After a red run of `size` ships, the most each of them may share its next run with (itself included). */
export const limitAfterRed = (size) => Math.ceil(size / 2)

/** When a process started, from Linux: a number that is reused after a crash belongs to a process born later. */
function born(pid) {
  try {
    // Field 22; the command name before it can hold spaces, so count from its closing bracket.
    const stat = readFileSync(`/proc/${pid}/stat`, "utf8")
    return stat.slice(stat.lastIndexOf(")") + 2).split(" ")[19]
  } catch {
    return ""
  }
}
export const me = () => ({ pid: process.pid, born: born(process.pid) })
export const alive = (owner) => Boolean(owner?.born) && born(owner.pid) === owner.born

/** Written beside itself and moved in, so nobody reads half a file. */
function writeWhole(file, value) {
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, JSON.stringify(value))
  renameSync(tmp, file)
}
function read(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"))
  } catch {
    return null
  }
}

/** @param {string} dir one folder for every checkout of this repository on this PC */
export function openQueue(dir) {
  mkdirSync(dir, { recursive: true })
  const file = (id) => join(dir, `ticket-${id}.json`)
  const locks = () =>
    readdirSync(dir)
      .map((f) => Number(/^lock-(\d+)$/.exec(f)?.[1] ?? 0))
      .filter(Boolean)
      .sort((a, b) => b - a)
  const lockFile = (n) => join(dir, `lock-${n}`)

  return {
    /** @param {Ticket} ticket */
    join: (ticket) => writeWhole(file(ticket.id), ticket),
    leave: (id) => rmSync(file(id), { force: true }),
    /** @returns {Ticket | null} */
    get: (id) => read(file(id)),
    /** Only the holder of the lock may call this. A ticket whose ship left stays gone. */
    update(id, change) {
      const ticket = read(file(id))
      if (ticket) writeWhole(file(id), { ...ticket, ...change })
    },
    /** Every ticket whose ship still runs. One whose ship was stopped is taken out: it no longer wants to go. */
    waiting() {
      const found = []
      for (const f of readdirSync(dir).filter((f) => /^ticket-.*\.json$/.test(f))) {
        const t = read(join(dir, f))
        if (!t) continue
        if (alive(t.owner)) found.push(t)
        else rmSync(join(dir, f), { force: true })
      }
      return found
    },
    /**
     * Take the lock, or return null when another ship that still runs holds it. Locks are numbered: a new one can only be
     * made once (linkSync refuses an existing name), so two ships that both see a dead holder cannot both take over.
     * @returns {(() => void) | null} lets the lock go
     */
    lock() {
      const [newest = 0] = locks()
      if (newest) {
        const held = read(lockFile(newest))
        if (held && !held.free && alive(held)) return null
      }
      const mine = newest + 1
      const tmp = join(dir, `lock.${process.pid}.tmp`)
      writeFileSync(tmp, JSON.stringify(me()))
      try {
        linkSync(tmp, lockFile(mine))
      } catch (error) {
        if (error.code === "EEXIST") return null
        throw error
      } finally {
        rmSync(tmp, { force: true })
      }
      // Slept between reading and linking while others moved on: the newer lock counts.
      if (locks()[0] !== mine) return null
      for (const old of locks().filter((n) => n < mine - 20)) rmSync(lockFile(old), { force: true })
      return () => {
        if (existsSync(lockFile(mine))) writeWhole(lockFile(mine), { free: true })
      }
    },
  }
}
