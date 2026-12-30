#!/usr/bin/env node
/**
 * SHIP: PUT YOUR COMMITS ON main, ONLY AFTER CI AND E2E PASSED ON THEM.
 *
 *   node scripts/ship.mjs                         notes, tests and tools only
 *   node scripts/ship.mjs --yes "<his words>"     the site changes and he accepted it
 *   node scripts/ship.mjs --unseen "<why>"        site code changes, but nothing he or a visitor can see
 *   ... --now                                     the live site is broken: go live at once, tell him after
 *
 * WHAT HE CAN SEE NEEDS HIS YES (his ask, 2026-12-26). When the commits touch the site, this refuses to start without
 * --yes or --unseen. Shipping puts nothing live by itself: after his yes, run .github/workflows/go-live.yml, without asking again.
 *
 * The rule (CLAUDE.md): main only ever moves to a commit that already passed
 * "CI passed" and "E2E passed". GitHub's branch protection enforces it: a
 * push to main of a commit without those two green checks is refused, for
 * everyone, the owner's account included. This script is the way through:
 *
 *   1. Take the commits on your current branch that main does not have yet, and
 *      write a ticket in the ship queue (scripts/ci/ship-queue.mjs says why).
 *   2. When no other ship is being tested, the oldest waiting ships go together:
 *      in a throwaway worktree their commits are rebased, one ship after the
 *      other, onto the newest origin/main (no checkout and no unsaved file is
 *      ever touched). Which ship.mjs does the work does not matter.
 *   3. Push the result to a ship-* branch. CI and E2E run on it; Vercel
 *      builds no branch by itself (vercel.json).
 *   4. Wait for both checks. Red with several ships in it: they are tested
 *      again in halves, until the one that breaks is alone. Red alone: stop,
 *      print the failing runs, main is untouched. Fix the cause (whoever caused
 *      it) and run this again.
 *   5. Green: fast-forward main to exactly that commit. If main moved in the
 *      meantime, go back to 2: the combination of your commits and the new
 *      main has not been tested yet, so it is tested again.
 *   6. Move your branch to the new origin/main (git reset --keep, which keeps
 *      unsaved edits and refuses rather than overwrite one).
 *
 * Stopping this script takes your ship out of the queue. --now skips the queue.
 *
 * Exit 0: shipped (or nothing to ship). Exit 1: red checks, a rebase
 * conflict, or main kept moving. Mostly waiting: about 10 minutes, twice that
 * when another ship is being tested as you join.
 * Env: SHIP_TIMEOUT_MINUTES (60), SHIP_POLL_SECONDS (30), SHIP_ATTEMPTS (5).
 */

import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { fetchRuns, judge } from "./ci/commit-checks.mjs"
import { siteFiles } from "./ci/go-live.mjs"
import { alive, limitAfterRed, me, nextBatch, openQueue } from "./ci/ship-queue.mjs"

const TIMEOUT_MS = Number(process.env.SHIP_TIMEOUT_MINUTES ?? 60) * 60_000
const POLL_MS = Number(process.env.SHIP_POLL_SECONDS ?? 30) * 1000
const ATTEMPTS = Number(process.env.SHIP_ATTEMPTS ?? 5)
/** How often a waiting ship looks at its ticket: a file on this PC, so often is free. */
const LOOK_MS = Math.min(POLL_MS, 5000)

function git(args, opts = {}) {
  const r = spawnSync("git", args, { encoding: "utf8", ...opts })
  return { ok: r.status === 0, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() }
}
function must(args, opts) {
  const r = git(args, opts)
  if (!r.ok) throw new Error(`git ${args.join(" ")} failed:\n${r.err || r.out}`)
  return r.out
}
const sleep = (ms) => new Promise((res) => setTimeout(res, ms))

const urgent = process.argv.includes("--now")
const start = must(["rev-parse", "HEAD"])
const branch = git(["symbolic-ref", "--short", "-q", "HEAD"]).out || "detached"
must(["fetch", "-q", "origin", "main"])
const ahead = must(["rev-list", "--count", "--no-merges", "origin/main..HEAD"])
if (ahead === "0") {
  console.log("ship: nothing to ship, main already has every commit here.")
  process.exit(0)
}
console.log(`ship: ${ahead} commit(s) from ${branch} (${start.slice(0, 8)})`)

/** The words after a flag, or "" when the flag or its words are missing. */
const words = (flag) => {
  const next = process.argv[process.argv.indexOf(flag) + 1]
  return process.argv.includes(flag) && next && !next.startsWith("--") ? next : ""
}
const site = siteFiles(must(["diff", "--name-only", "--no-renames", "origin/main...HEAD"]).split("\n").filter(Boolean))
if (site.length && !words("--yes") && !words("--unseen")) {
  console.error(`ship: stopped, nothing was sent. These commits change the site (${site.slice(0, 3).join(", ")}${site.length > 3 ? ", ..." : ""}).
Show him first (docs/tech/shipping.md, "He says yes first"). After his yes: --yes "<his words>".
Nothing he or a visitor can see: --unseen "<why>".`)
  process.exit(1)
}

const common = must(["rev-parse", "--path-format=absolute", "--git-common-dir"])
// A new worktree has no .husky/_ (npm install writes it), so its pushes would
// skip .husky/pre-push and with it the secret scan. Copy the main checkout's.
const hooks = join(dirname(common), ".husky", "_")
if (!existsSync(hooks)) {
  console.error(`ship: ${hooks} is missing, so the secret scan cannot run. Run npm install in the main checkout first.`)
  process.exit(1)
}

const tag = `${branch.replace(/[^A-Za-z0-9._-]/g, "-")}-${start.slice(0, 8)}`
const wt = join(homedir(), ".cache", "daygame-research", "ship", `${tag}-${Date.now()}`)
mkdirSync(join(wt, ".."), { recursive: true })
const names = (tickets) => tickets.map((t) => t.branch).join(", ")

function cleanup() {
  if (!existsSync(wt)) return
  git(["worktree", "remove", "--force", wt])
  rmSync(wt, { recursive: true, force: true })
}

/** @returns {Promise<{ state: "success" | "failure" | "timeout", detail: string }>} */
async function waitForChecks(sha) {
  const until = Date.now() + TIMEOUT_MS
  let last = ""
  while (Date.now() < until) {
    const runs = fetchRuns(sha)
    if (runs) {
      const { state, lines } = judge(runs)
      const now = lines.join(" | ")
      if (now !== last) console.log(`ship: ${now}`)
      last = now
      if (state !== "pending") return { state, detail: now }
    }
    await sleep(POLL_MS)
  }
  return { state: "timeout", detail: `the checks did not finish within ${TIMEOUT_MS / 60_000} minutes` }
}

/** Stops what still runs on a commit nobody will use, so the next run gets GitHub's machines. */
function cancelRuns(sha) {
  const r = spawnSync("gh", ["run", "list", "--commit", sha, "--json", "databaseId,status", "--jq", '.[] | select(.status != "completed") | .databaseId'], { encoding: "utf8" })
  for (const id of (r.stdout ?? "").split("\n").filter((l) => /^\d+$/.test(l))) spawnSync("gh", ["run", "cancel", id])
}

/**
 * One run for these tickets, its answer written on each. A ticket left without an answer goes into a later run.
 * `book` is the queue, or for --now a list of one.
 */
async function testTogether(batch, book) {
  try {
    must(["worktree", "add", "-q", "--detach", wt, batch[0].sha])
    cpSync(hooks, join(wt, ".husky", "_"), { recursive: true })
    must(["fetch", "-q", "origin", "main"])
    const base = must(["rev-parse", "origin/main"])
    let tip = base
    const riding = []
    for (const t of batch) {
      must(["checkout", "-q", "--detach", t.sha], { cwd: wt })
      const rebase = git(["rebase", "-q", tip], { cwd: wt })
      if (!rebase.ok) {
        git(["rebase", "--abort"], { cwd: wt })
        // In conflict with main itself: only its own chat can solve that. With another ship in this run: it waits for the next.
        if (tip === base) {
          book.update(t.id, { state: "failed", why: `your commits do not apply cleanly on the newest main. Rebase ${t.branch} on origin/main, solve the conflict, then ship again.\n${rebase.err}` })
        } else {
          book.update(t.id, { seen: `waits for the next run: it changes the same lines as ${names(riding)}` })
        }
        continue
      }
      const head = must(["rev-parse", "HEAD"], { cwd: wt })
      if (head === base) {
        book.update(t.id, { state: "shipped", main: base, seen: "main already has these changes" })
        continue
      }
      tip = head
      riding.push(t)
    }
    if (!riding.length) return

    const shipBranch = `ship-${riding.length > 1 ? "together-" : ""}${riding[0].branch.replace(/[^A-Za-z0-9._-]/g, "-")}-${riding[0].sha.slice(0, 8)}`
    for (const t of riding) {
      const others = riding.filter((o) => o.id !== t.id)
      book.update(t.id, { seen: `testing ${tip.slice(0, 8)} on ${shipBranch}${others.length ? `, together with ${names(others)}` : ""}` })
    }
    console.log(`ship: this run holds ${riding.length} ship(s): ${names(riding)}`)
    // Refused before GitHub tests anything (the secret scan in .husky/pre-push): one ship's fault, found like a red one.
    const sent = git(["push", "-q", "--force", "origin", `${tip}:refs/heads/${shipBranch}`], { cwd: wt })
    const { state, detail } = sent.ok ? await waitForChecks(tip) : { state: "failure", detail: `the push was refused:\n${sent.err}` }

    if (state === "timeout" || (state === "failure" && riding.length === 1)) {
      const why = state === "timeout" ? detail : `checks are red on ${tip.slice(0, 8)}: ${detail}`
      for (const t of riding) book.update(t.id, { state: "failed", why: `${why}; main is untouched. Fix the cause and ship again. Branch ${shipBranch} keeps the runs.` })
      return
    }
    if (state === "failure") {
      const limit = limitAfterRed(riding.length)
      for (const t of riding) book.update(t.id, { limit, seen: `red together (${detail}); testing again in groups of at most ${limit} to find which ship breaks` })
      cancelRuns(tip)
      git(["push", "-q", "origin", "--delete", shipBranch])
      return
    }
    const gone = riding.filter((t) => !alive(book.get(t.id)?.owner))
    const push = gone.length ? null : git(["push", "-q", "origin", `${tip}:refs/heads/main`], { cwd: wt })
    if (push?.ok) {
      for (const t of riding) book.update(t.id, { state: "shipped", main: tip })
    } else {
      const why = gone.length ? `${names(gone)} was stopped while the checks ran` : `main moved while the checks ran`
      for (const t of riding) {
        const tries = (book.get(t.id)?.tries ?? 0) + 1
        book.update(t.id, tries >= ATTEMPTS
          ? { state: "failed", why: `main kept moving for ${ATTEMPTS} attempts; nothing was shipped. Run it again.\n${push?.err ?? ""}` }
          : { tries, seen: `${why}, so the combination is tested again` })
      }
    }
    git(["push", "-q", "origin", "--delete", shipBranch])
  } finally {
    cleanup()
  }
}

/** @type {import("./ci/ship-queue.mjs").Ticket} */
const ticket = { id: `${Date.now()}-${process.pid}`, at: Date.now(), branch, sha: start, owner: me() }
let own = ticket
const alone = { get: () => own, update: (_id, change) => { own = { ...own, ...change } } }
const queue = urgent ? null : openQueue(join(common, "ship-queue"))
let letGo = null
process.on("exit", () => {
  queue?.leave(ticket.id)
  letGo?.()
})
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    cleanup()
    process.exit(1)
  })
}

/** Waits for this ship's answer, doing the testing itself whenever nobody else does. */
async function answer() {
  queue?.join(ticket)
  let said = ""
  for (;;) {
    const mine = (queue ?? alone).get(ticket.id)
    if (!mine) throw new Error("this ship's ticket was taken out of the queue. Ship again.")
    if (mine.seen && mine.seen !== said) console.log(`ship: ${mine.seen}`)
    said = mine.seen ?? said
    if (mine.state) return mine
    if (!queue) {
      await testTogether([mine], alone)
      continue
    }
    letGo = queue.lock()
    if (!letGo) {
      if (!said) console.log("ship: another run is busy; this ship goes into the next one")
      said ||= " "
      await sleep(LOOK_MS)
      continue
    }
    try {
      const batch = nextBatch(queue.waiting())
      if (batch.length) await testTogether(batch, queue)
    } finally {
      letGo()
      letGo = null
    }
  }
}

let shipped = null
try {
  const mine = await answer()
  if (mine.state === "failed") throw new Error(mine.why)
  shipped = mine.main
} catch (e) {
  console.error(`ship: ${e.message}`)
  process.exit(1)
}
console.log(`ship: main is now ${shipped.slice(0, 8)}; he said yes to a visible change? Put it live now, do not ask again: gh workflow run go-live.yml`)
if (urgent) {
  const r = spawnSync("gh", ["workflow", "run", "go-live.yml", "--ref", "main"], { encoding: "utf8" })
  console.log(r.status === 0 ? "ship: --now, so the live build starts." : `ship: --now failed, run it by hand: gh workflow run go-live.yml\n${r.stderr}`)
}

// Move this checkout onto the new main, unless someone committed here meanwhile.
must(["fetch", "-q", "origin", "main"])
if (must(["rev-parse", "HEAD"]) === start) {
  const keep = git(["reset", "-q", "--keep", "origin/main"])
  console.log(
    keep.ok
      ? `ship: ${branch} moved to origin/main.`
      : `ship: ${branch} was not moved (an unsaved edit is in the way); run git reset --keep origin/main later.`,
  )
} else {
  console.log(`ship: ${branch} got new commits meanwhile, so it was not moved; ship again for those.`)
}
