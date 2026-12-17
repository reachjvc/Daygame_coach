#!/usr/bin/env node
/**
 * HAS THIS EXACT COMMIT ALREADY PASSED EVERY BROWSER JOB? (e2e.yml, job `proven`)
 *
 * scripts/ship.mjs pushes a commit to a ship-* branch, waits for "CI passed"
 * and "E2E passed" on it, and only then moves main to exactly that commit.
 * Until 2026-12-17 e2e.yml then ran the whole browser suite a second time, on
 * main, for the same commit: about 21 jobs per ship, on a free plan that runs
 * 20 at once, so ships queued behind each other's repeat runs for 2-11 minutes.
 * The owner's yes, 2026-12-17: "i want you to implement all your
 * recommendations" (the recommendation: drop the repeat run on main).
 *
 * On a push to main this asks GitHub whether the commit already carries a
 * green "E2E passed" check from a PUSH run of e2e.yml on a ship-* branch. A
 * push run tests exactly its commit (a pull-request run tests a merge with
 * an older main, so it does not count), and on a ship-* branch every lane
 * runs (e2e.yml's gate is named "E2E passed" only for a full run). If so, the
 * browser jobs on main are skipped and the gate passes, naming that run.
 *
 * The check, not the run: ship.mjs moves main as soon as the check is green,
 * while that run's report job may still be busy, so the run is not finished.
 *
 *   node scripts/ci/e2e-proven.mjs
 *
 * Reads GITHUB_REPOSITORY, GITHUB_SHA, GITHUB_TOKEN (needs `actions: read`
 * and `checks: read`, which `contents: read` repositories grant). Writes
 * `proven=true|false` and `by=<run url>` to GITHUB_OUTPUT. Always exits 0:
 * any doubt (no proof, an API error, a missing variable) is `proven=false`,
 * and then every browser job runs on main as before.
 */

import { appendFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

export const WORKFLOW_PATH = ".github/workflows/e2e.yml"
export const GATE = "E2E passed"

/**
 * The run that proved `sha`, or null.
 * @param {{ runs: Array<any>, checks: Array<any>, sha: string, path?: string }} o
 *   runs: `actions/runs?head_sha=<sha>` workflow_runs; checks: `commits/<sha>/check-runs` check_runs
 * @returns {{ url: string, branch: string } | null}
 */
export function findProof({ runs, checks, sha, path = WORKFLOW_PATH }) {
  if (!Array.isArray(runs) || !Array.isArray(checks) || !sha) return null
  const suites = new Map()
  for (const r of runs) {
    if (!r || r.path !== path || r.head_sha !== sha || r.event !== "push") continue
    if (typeof r.head_branch !== "string" || !r.head_branch.startsWith("ship-")) continue
    suites.set(r.check_suite_id, r)
  }
  for (const c of checks) {
    if (!c || c.name !== GATE || c.head_sha !== sha) continue
    if (c.status !== "completed" || c.conclusion !== "success") continue
    if (c.app?.slug !== "github-actions") continue
    const run = suites.get(c.check_suite?.id)
    if (run) return { url: run.html_url, branch: run.head_branch }
  }
  return null
}

async function api(route, token) {
  const res = await fetch(`https://api.github.com/${route}`, {
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${token}`,
      "x-github-api-version": "2022-11-28",
    },
  })
  if (!res.ok) throw new Error(`GitHub API answered ${res.status} for ${route}`)
  return res.json()
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {(route: string, token: string) => Promise<any>} [get]
 * @returns {Promise<{ proven: boolean, by?: string, why: string }>}
 */
export async function decide(env, get = api) {
  const { GITHUB_REPOSITORY: repo, GITHUB_SHA: sha, GITHUB_TOKEN: token } = env
  if (!repo || !sha || !token) return { proven: false, why: "GITHUB_REPOSITORY, GITHUB_SHA or GITHUB_TOKEN is not set" }
  try {
    const [runs, checks] = await Promise.all([
      get(`repos/${repo}/actions/runs?head_sha=${sha}&event=push&per_page=100`, token),
      get(`repos/${repo}/commits/${sha}/check-runs?check_name=${encodeURIComponent(GATE)}&filter=all&per_page=100`, token),
    ])
    const proof = findProof({ runs: runs?.workflow_runs, checks: checks?.check_runs, sha })
    if (!proof) return { proven: false, why: `no green "${GATE}" from a ship-* push run of ${sha}` }
    return { proven: true, by: proof.url, why: `${sha} passed every browser job on ${proof.branch}: ${proof.url}` }
  } catch (error) {
    return { proven: false, why: `could not ask GitHub (${error.message})` }
  }
}

async function main() {
  const verdict = await decide(process.env)
  console.log(`e2e-proven: ${verdict.proven ? "skip, already proven" : "run every browser job"}: ${verdict.why}`)
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `proven=${verdict.proven}\nby=${verdict.by ?? ""}\n`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main()
