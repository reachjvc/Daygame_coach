import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { parse } from "yaml"
import { REQUIRED_CHECKS } from "../../../scripts/ci/commit-checks.mjs"

/**
 * The two app build checks (android-build.yml, ios-build.yml) must never slow or
 * block a ship (Plans/app.md, step 3). Shipping waits only for the checks named in
 * REQUIRED_CHECKS, so the rule is: the app builds live in their own workflow
 * files, none of their names is a required one, and the iPhone build stays on a
 * runner that is free for a public repository.
 */
type Workflow = {
  name: string
  on: { push?: { paths?: string[] }; workflow_dispatch?: unknown }
  jobs: Record<string, { name?: string; "runs-on": string }>
}
const load = (file: string): Workflow => parse(readFileSync(join(__dirname, "../../../.github/workflows", file), "utf8"))

describe.each(["android-build.yml", "ios-build.yml"])("%s", (file) => {
  const wf = load(file)

  it("is not one of the checks main requires", () => {
    const names = [wf.name, ...Object.entries(wf.jobs).flatMap(([id, job]) => [id, job.name ?? ""])]
    for (const required of REQUIRED_CHECKS) expect(names).not.toContain(required)
  })

  it("runs on a change to the app, and by hand", () => {
    expect(wf.on.workflow_dispatch).toBeDefined()
    const paths = wf.on.push?.paths ?? []
    for (const p of ["mobile/**", "capacitor.config.ts", "src/native/**", "package.json", "package-lock.json"]) {
      expect(paths, p).toContain(p)
    }
  })
})

describe("the iPhone build machine", () => {
  it("is one of GitHub's standard Mac runners (free for a public repository), never a billed larger one", () => {
    for (const job of Object.values(load("ios-build.yml").jobs)) {
      expect(job["runs-on"]).toMatch(/^macos-\d+$/)
    }
  })
})
