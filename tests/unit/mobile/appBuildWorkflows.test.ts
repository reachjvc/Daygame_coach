import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { parse } from "yaml"
import { REQUIRED_CHECKS } from "../../../scripts/ci/commit-checks.mjs"

/**
 * The three app checks (android-build.yml, ios-build.yml, app-emulator.yml) must
 * never slow or block a ship (Plans/app.md, step 3). Shipping waits only for the
 * checks named in REQUIRED_CHECKS, so the rule is: the app checks live in their
 * own workflow files, none of their names is a required one, the iPhone build
 * stays on a runner that is free for a public repository, and so does the
 * emulator test.
 */
type Step = { name?: string; if?: string; uses?: string; run?: string; with?: Record<string, unknown>; env?: Record<string, string> }
type Workflow = {
  name: string
  on: { push?: { paths?: string[] }; schedule?: { cron: string }[]; workflow_dispatch?: unknown }
  jobs: Record<string, { name?: string; "runs-on": string; steps?: Step[] }>
}
const load = (file: string): Workflow => parse(readFileSync(join(__dirname, "../../../.github/workflows", file), "utf8"))

describe.each(["android-build.yml", "ios-build.yml", "app-emulator.yml"])("%s", (file) => {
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

describe("the emulator test (app-emulator.yml)", () => {
  const raw = readFileSync(join(__dirname, "../../../.github/workflows/app-emulator.yml"), "utf8")
  const wf = load("app-emulator.yml")
  const steps = Object.values(wf.jobs).flatMap((job) => job.steps ?? [])

  it("runs on a standard Linux runner (free for a public repository), never a larger billed one", () => {
    for (const job of Object.values(wf.jobs)) {
      expect(job["runs-on"]).toBe("ubuntu-24.04")
    }
  })

  it("also runs every night", () => {
    expect(wf.on.schedule?.length).toBeGreaterThan(0)
  })

  it("starts the emulator and runs the app test inside it", () => {
    const emulator = steps.find((s) => s.uses?.startsWith("reactivecircus/android-emulator-runner@"))
    expect(emulator?.with?.script).toBe("bash scripts/ci/app-emulator-run.sh")
  })

  it("builds the app to open the site started in this job, never the live one", () => {
    const sync = steps.find((s) => s.run?.includes("cap sync"))
    expect(sync?.env?.CAP_SERVER_URL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/)
  })

  it("uses the CI's own throwaway database and no secret", () => {
    expect(steps.some((s) => s.run?.includes("scripts/db/test-stack.mjs up"))).toBe(true)
    expect(raw).not.toMatch(/\bsecrets\.(?!GITHUB_TOKEN)/)
    expect(raw).not.toMatch(/\.env\.local/)
  })

  it("keeps the test backend's ports out of the ephemeral range, first, as e2e.yml does", () => {
    const first = Object.values(wf.jobs)[0].steps?.[0]
    expect(first?.run).toContain("net.ipv4.ip_local_reserved_ports=55320-55329")
  })

  it("keeps the pictures even when a check is red, and no traces", () => {
    const upload = steps.find((s) => s.uses?.startsWith("actions/upload-artifact@") && String(s.with?.path).includes("app-emulator-results"))
    expect(upload?.if).toBe("always()")
    expect(raw).not.toMatch(/trace\.zip/)
  })
})
