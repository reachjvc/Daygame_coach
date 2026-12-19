#!/usr/bin/env node
/**
 * THE DURATION RATCHET: CI's test suites may not quietly get slower.
 *
 *   node scripts/ci/durations.mjs [--branch <name>]
 *
 * Until 2026-10-13 a full browser pass took 3h45m and the unit step 216 s, and
 * nobody had decided either number: each was the sum of a hundred small
 * additions nobody measured. Plans/tests-worth-their-keep.md cut them to
 * minutes; this keeps them there.
 *
 * It reads docs/testing/durations.json — a baseline in seconds for each suite,
 * measured from CI — and the FASTEST of the newest RUNS_TO_COMPARE SUCCESSFUL
 * runs of each suite on the branch (default: GITHUB_REF_NAME, else main) from
 * the GitHub Actions API. For main that includes the ship-* runs: since
 * 2026-12-17 a push to main runs no browser job when its ship-* run already
 * passed them all (e2e.yml, `proven`), so the ship runs are where main's code
 * is timed. scripts/ship.mjs tests exactly the commit main then takes. It fails when that took longer than its baseline plus
 * the file's tolerance, and says so when it ran well under, so the baseline can
 * be lowered. Baselines may only fall.
 *
 * Why the fastest of several, not the newest one: a shared CI runner is
 * sometimes slow for a whole run. The database tests ran the same 32 files and
 * 301 tests in 80 s one day and 112 s the next, every file about 50% slower
 * alike, and a 30% tolerance on one run failed the night for nothing. Noise
 * only ever adds time, and a suite that really got slower is slower in every
 * run, so the best of several runs is what the code itself costs. Five runs
 * were not enough: main's runs bunch up within a working day, and on 2026-12-01
 * all five newest database 2/2 runs fell on a slow stretch (101-122 s, against
 * 76-80 s on a normal day), which failed four nights out of five for noise.
 * Ten reach back past one slow stretch.
 * A ratchet that failed on noise would be switched off within a week.
 *
 * A suite with no successful run in the last 50 is a failure too, not a
 * pass: a check that cannot find what it checks has checked nothing. So is
 * one whose last RED_LIMIT runs were all red — a suite slow enough to hit its
 * timeouts fails every run, and measuring its last green one would call it
 * fast.
 *
 * Needs `gh`, authenticated (GH_TOKEN in CI). Runs nightly in
 * .github/workflows/nightly.yml.
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const FILE = path.join(ROOT, "docs/testing/durations.json")
const RUNS_TO_SEARCH = 50
const RED_LIMIT = 5
/** How many of the newest green runs are compared; the fastest of them is the suite's time */
const RUNS_TO_COMPARE = 10

/**
 * GitHub's API answers 502 now and then (nightly 2026-12-02 local run: "Server
 * Error (HTTP 502)"), and one such answer must not turn the night red: a red
 * night that says nothing about the tests teaches everyone to ignore red.
 * Try three times, then fail with the real error.
 */
function gh(args) {
  for (let attempt = 1; ; attempt++) {
    try {
      // A page of 100 runs is about 2 MB, past execFileSync's 1 MB default (ENOBUFS).
      return execFileSync("gh", args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 64 * 1024 * 1024 }).trim()
    } catch (error) {
      if (attempt >= 3) throw error
      execFileSync("sleep", [String(attempt * 5)])
    }
  }
}
const api = (route) => JSON.parse(gh(["api", route]))
const seconds = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 1000)

const argAt = process.argv.indexOf("--branch")
const branch = argAt > 0 ? process.argv[argAt + 1] : process.env.GITHUB_REF_NAME || "main"
const repo = process.env.GITHUB_REPOSITORY || gh(["repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner"])
const { tolerance, suites } = JSON.parse(fs.readFileSync(FILE, "utf8"))

// A missing or mistyped number makes every comparison false, and every suite
// pass. Refuse the file instead.
if (typeof tolerance !== "number" || !(tolerance > 0 && tolerance < 1)) {
  throw new Error(`${FILE}: "tolerance" must be a number between 0 and 1, got ${JSON.stringify(tolerance)}`)
}
for (const suite of suites ?? []) {
  if (typeof suite.seconds !== "number" || !(suite.seconds > 0) || !suite.workflow || !suite.job) {
    throw new Error(`${FILE}: every suite needs a workflow, a job and a positive number of seconds: ${JSON.stringify(suite)}`)
  }
}
if (!suites?.length) throw new Error(`${FILE} names no suites`)

/**
 * The runs that time `branch`'s code: its own, and for main also the ship-* runs that tested a
 * commit before main took it.
 * @param {Array<{ head_branch?: string }>} runs @param {string} branch
 */
const timesBranch = (runs, branch) =>
  runs.filter((r) => r.head_branch === branch || (branch === "main" && typeof r.head_branch === "string" && r.head_branch.startsWith("ship-")))

/** Each run once, newest first (a nightly run can be on both pages). */
const newestFirst = (runs) =>
  [...new Map(runs.map((r) => [r.id, r])).values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))

/** Newest first: each completed run of a workflow on the branch, with its jobs fetched once. */
const runsCache = new Map()
function runsOf(workflow) {
  if (!runsCache.has(workflow)) {
    // main's ship-* runs are on other branches, so main reads one wider page and keeps its own and theirs.
    // The nightly runs are read on their own: they are the only runs of the suites a ship does not run (phone,
    // Firefox, WebKit), and one page of 100 runs of every branch reaches back less than a day on a busy one, so a
    // red nightly left such a suite with no run to measure (2026-12-19: "phone 2/2: no successful run").
    const runs =
      branch === "main"
        ? newestFirst([
            ...timesBranch(api(`repos/${repo}/actions/workflows/${workflow}/runs?status=completed&per_page=100`).workflow_runs, branch).slice(0, RUNS_TO_SEARCH),
            ...api(`repos/${repo}/actions/workflows/${workflow}/runs?branch=main&event=schedule&status=completed&per_page=${RUNS_TO_COMPARE}`).workflow_runs,
          ])
        : api(
            `repos/${repo}/actions/workflows/${workflow}/runs?branch=${encodeURIComponent(branch)}&status=completed&per_page=${RUNS_TO_SEARCH}`,
          ).workflow_runs
    runsCache.set(
      workflow,
      runs.map((run) => ({ run, jobs: () => api(`repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`).jobs })),
    )
  }
  return runsCache.get(workflow)
}

/**
 * The suite's duration: the fastest of its newest RUNS_TO_COMPARE successful
 * runs, and where it came from; or why there is none. Runs where the job was
 * skipped or cancelled do not count either way; a red one counts against
 * RED_LIMIT, and only while no green run has been found yet.
 */
function measure(suite) {
  let red = 0
  const green = []
  for (const entry of runsOf(suite.workflow)) {
    // A run whose job list GitHub will not serve (a steady 502 for run
    // 46498236798 on 2026-12-02) is left out, like a skipped one. Too few
    // readable runs still fail below: nothing found is not a pass.
    if (entry.unreadable) continue
    try {
      entry.loaded ??= entry.jobs()
    } catch {
      entry.unreadable = true
      console.warn(`run ${entry.run.id}: GitHub would not list its jobs; left out`)
      continue
    }
    const job = entry.loaded.find((j) => j.name === suite.job)
    if (!job || job.conclusion === "skipped" || job.conclusion === "cancelled") continue
    const step = suite.step ? job.steps.find((s) => s.name === suite.step) : job
    if (job.conclusion === "success" && step?.conclusion === "success") {
      green.push({ took: seconds(step.started_at, step.completed_at), url: job.html_url })
      if (green.length >= RUNS_TO_COMPARE) break
      continue
    }
    if (green.length === 0 && ++red >= RED_LIMIT) return { why: `its last ${RED_LIMIT} runs were all red — too slow to finish, or broken` }
  }
  if (green.length === 0) return { why: `no successful run in the last ${RUNS_TO_SEARCH} on ${branch} — renamed, or never green?` }
  const fastest = green.reduce((best, run) => (run.took < best.took ? run : best))
  return { ...fastest, of: green.map((run) => run.took) }
}

const failures = []
const lower = []
for (const suite of suites) {
  const label = `${suite.workflow} › ${suite.job}${suite.step ? ` › ${suite.step}` : ""}`
  const found = measure(suite)
  if (found.why) {
    failures.push(`${label}: ${found.why}`)
    continue
  }
  const ceiling = Math.round(suite.seconds * (1 + tolerance))
  const line = `${label}: ${found.took}s, fastest of its last ${found.of.length} green runs (${found.of.join(", ")}) (baseline ${suite.seconds}s, fails above ${ceiling}s)`
  console.log(line)
  if (found.took > ceiling) failures.push(`${line}\n    ${found.url}`)
  // Not "lower it to this run": one fast run is noise (the unit step has taken
  // 61 s and 97 s on the same code), and a baseline set from it fails the next
  // ordinary night. The slowest of several recent green runs is the number.
  else if (found.took < suite.seconds * (1 - tolerance))
    lower.push(`${label}: ran in ${found.took}s, well under ${suite.seconds}s; lower the baseline to the slowest of its recent green runs`)
}

if (lower.length) console.log(`\nFaster than its baseline by more than the tolerance:\n  ${lower.join("\n  ")}`)
if (failures.length) {
  console.error(
    `\nTHE DURATION RATCHET FAILED (${FILE.replace(ROOT + "/", "")}):\n  ${failures.join("\n  ")}\n\n` +
      "A suite that got slower: find what did it and take it back out. Raising a baseline to pass is\n" +
      "not a fix. A suite with no green run: make it green, or rename it here in the change that renamed it.",
  )
  process.exit(1)
}
