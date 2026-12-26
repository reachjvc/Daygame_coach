// @vitest-environment node
/**
 * WHEN MAIN IS WORTH A PAID VERCEL BUILD (scripts/ci/go-live.mjs).
 */
import { describe, expect, it } from "vitest"
import { existsSync, readFileSync } from "node:fs"
import { parse } from "yaml"
import { decide, HOURS_BETWEEN_BUILDS, NOT_THE_SITE, siteFiles } from "../../../scripts/ci/go-live.mjs"

const TIP = "a".repeat(40)
const LIVE = "b".repeat(40)
const NOW = Date.parse("2026-12-25T12:00:00Z")
const base = { tip: TIP, liveSha: LIVE, changed: ["src/a.ts"], tipState: null, lastBuiltAt: "2026-12-25T09:00:00Z", now: NOW }

describe("decide", () => {
  it("builds a site change when the last build is over 2 hours old", () => {
    expect(decide(base).build).toBe(true)
  })

  it("does not build when only notes and tests changed, even when urgent", () => {
    expect(decide({ ...base, changed: ["docs/tech.md", "tests/unit/a.test.ts"], urgent: true }).build).toBe(false)
  })

  it("waits until 2 hours after the last build", () => {
    expect(decide({ ...base, lastBuiltAt: "2026-12-25T10:00:01Z" })).toMatchObject({ build: false, waitUntil: NOW + 1000 })
    expect(decide({ ...base, lastBuiltAt: "2026-12-25T10:00:00Z" }).build).toBe(true)
  })

  it("skips the wait when urgent", () => {
    expect(decide({ ...base, lastBuiltAt: "2026-12-25T11:59:00Z", urgent: true }).build).toBe(true)
  })

  it("never orders a second build while one runs, even when urgent", () => {
    expect(decide({ ...base, tipState: "pending", urgent: true }).build).toBe(false)
  })

  it("does not repeat a failed build, and says it is broken", () => {
    expect(decide({ ...base, tipState: "failure" })).toMatchObject({ build: false, broken: true })
  })

  it("repeats a failed build when urgent", () => {
    expect(decide({ ...base, tipState: "failure", urgent: true }).build).toBe(true)
  })

  it("builds when it cannot tell what is live", () => {
    expect(decide({ ...base, liveSha: null, changed: null }).build).toBe(true)
  })
})

describe("siteFiles", () => {
  it("drops notes and keeps app code", () => {
    expect(siteFiles(["docs/tech.md", "src/a.ts", "CLAUDE.md"])).toEqual(["src/a.ts"])
  })

  it("counts a file nobody listed as the site", () => {
    expect(siteFiles(["brand-new-folder/x.ts", "scripts/build.sh"])).toHaveLength(2)
  })

  it("lists only paths that exist, so a renamed folder is noticed", () => {
    expect(NOT_THE_SITE.filter((p) => !existsSync(p))).toEqual([])
  })
})

describe("nothing else starts a build", () => {
  it("Vercel builds no branch by itself", () => {
    expect(JSON.parse(readFileSync("vercel.json", "utf8")).git.deploymentEnabled).toBe(false)
  })

  it("go-live runs on main only, one run at a time", () => {
    const w = parse(readFileSync(".github/workflows/go-live.yml", "utf8"))
    expect(w.jobs["go-live"].if).toBe("${{ github.ref == 'refs/heads/main' }}")
    expect(w.concurrency).toEqual({ group: "go-live${{ inputs.now && '-now' || '' }}", "cancel-in-progress": false })
  })

  it("the job may last longer than the wait it does", () => {
    const w = parse(readFileSync(".github/workflows/go-live.yml", "utf8"))
    expect(w.jobs["go-live"]["timeout-minutes"]).toBeGreaterThanOrEqual(HOURS_BETWEEN_BUILDS * 60 + 20)
  })
})
