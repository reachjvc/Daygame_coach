// @vitest-environment node
/**
 * main SKIPS THE BROWSER SUITE ONLY FOR A COMMIT THAT ALREADY PASSED IT, WHOLE, ON ITS SHIP BRANCH.
 *
 * `scripts/ci/e2e-proven.mjs` decides whether e2e.yml may skip every browser
 * job on a push to main. A wrong "yes" would let an untested commit show a
 * green "E2E passed" on main, so each test below is one way the proof must
 * be refused, plus the one way it is accepted.
 */

import { describe, it, expect } from "vitest"
import { decide, findProof } from "../../../scripts/ci/e2e-proven.mjs"

const SHA = "a".repeat(40)
const URL = "https://github.com/x/y/actions/runs/7"

const run = (over: Record<string, unknown> = {}) => ({
  path: ".github/workflows/e2e.yml",
  head_sha: SHA,
  head_branch: "ship-work-aaaaaaaa",
  event: "push",
  check_suite_id: 70,
  html_url: URL,
  ...over,
})
const check = (over: Record<string, unknown> = {}) => ({
  name: "E2E passed",
  head_sha: SHA,
  status: "completed",
  conclusion: "success",
  app: { slug: "github-actions" },
  check_suite: { id: 70 },
  ...over,
})
const proof = (runs: unknown[], checks: unknown[]) => findProof({ runs, checks, sha: SHA })

describe("findProof", () => {
  it("accepts a green E2E passed from a push run of e2e.yml on a ship-* branch, for this exact commit", () => {
    expect(proof([run()], [check()])).toEqual({ url: URL, branch: "ship-work-aaaaaaaa" })
  })

  it("accepts the check while that run's report job is still busy (the run itself unfinished)", () => {
    expect(proof([run({ status: "in_progress", conclusion: null })], [check()])).not.toBeNull()
  })

  it("refuses when the gate is not green yet, or was red", () => {
    expect(proof([run()], [check({ status: "in_progress", conclusion: null })])).toBeNull()
    expect(proof([run()], [check({ conclusion: "failure" })])).toBeNull()
    expect(proof([run()], [check({ conclusion: "skipped" })])).toBeNull()
  })

  it("refuses a light run's gate (E2E quick passed)", () => {
    expect(proof([run()], [check({ name: "E2E quick passed" })])).toBeNull()
  })

  it("refuses runs that did not test exactly this commit on a ship-* branch", () => {
    // a pull request run tests a merge with an older main
    expect(proof([run({ event: "pull_request" })], [check()])).toBeNull()
    expect(proof([run({ head_branch: "main" })], [check()])).toBeNull()
    expect(proof([run({ head_branch: "feature" })], [check()])).toBeNull()
    expect(proof([run({ head_sha: "b".repeat(40) })], [check()])).toBeNull()
    expect(proof([run({ path: ".github/workflows/ci.yml" })], [check()])).toBeNull()
  })

  it("refuses a green check that belongs to another run, another commit or another app", () => {
    expect(proof([run()], [check({ check_suite: { id: 71 } })])).toBeNull()
    expect(proof([run()], [check({ head_sha: "b".repeat(40) })])).toBeNull()
    expect(proof([run()], [check({ app: { slug: "someone-else" } })])).toBeNull()
  })

  it("finds the proof among other runs and checks", () => {
    const runs = [run({ head_branch: "main", check_suite_id: 1 }), run({ check_suite_id: 2, html_url: "u2" })]
    const checks = [check({ check_suite: { id: 1 } }), check({ check_suite: { id: 2 } })]
    expect(proof(runs, checks)?.url).toBe("u2")
  })

  it("refuses junk", () => {
    expect(findProof({ runs: undefined as never, checks: [check()], sha: SHA })).toBeNull()
    expect(findProof({ runs: [run()], checks: null as never, sha: SHA })).toBeNull()
    expect(findProof({ runs: [run()], checks: [check()], sha: "" })).toBeNull()
  })
})

describe("decide: any doubt runs every browser job", () => {
  const env = { GITHUB_REPOSITORY: "x/y", GITHUB_SHA: SHA, GITHUB_TOKEN: "t" }
  const answers = (runs: unknown[], checks: unknown[]) => async (route: string) =>
    route.includes("check-runs") ? { check_runs: checks } : { workflow_runs: runs }

  it("is proven with the run's address when GitHub shows the proof", async () => {
    expect(await decide(env, answers([run()], [check()]))).toMatchObject({ proven: true, by: URL })
  })

  it("is not proven when GitHub shows none", async () => {
    expect((await decide(env, answers([], []))).proven).toBe(false)
  })

  it("is not proven when GitHub cannot be asked", async () => {
    const failing = async () => {
      throw new Error("502")
    }
    expect(await decide(env, failing)).toMatchObject({ proven: false })
  })

  it("is not proven without its variables", async () => {
    expect((await decide({ ...env, GITHUB_TOKEN: undefined }, answers([run()], [check()]))).proven).toBe(false)
  })
})
