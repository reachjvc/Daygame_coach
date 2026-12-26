// @vitest-environment node
/**
 * GOING LIVE: ONLY WHEN THE OWNER SAYS SO (scripts/ci/go-live.mjs, .github/workflows/go-live.yml).
 */
import { describe, expect, it } from "vitest"
import { existsSync, readFileSync } from "node:fs"
import { parse } from "yaml"
import { decide, NOT_THE_SITE, siteFiles } from "../../../scripts/ci/go-live.mjs"

const TIP = "a".repeat(40)
const LIVE = "b".repeat(40)
const base = { tip: TIP, liveSha: LIVE, changed: ["src/a.ts"], tipState: null }

describe("decide", () => {
  it("builds a site change", () => {
    expect(decide(base).build).toBe(true)
  })

  it("does not build when only notes and tests changed", () => {
    expect(decide({ ...base, changed: ["docs/tech.md", "tests/unit/a.test.ts"] }).build).toBe(false)
  })

  it("never orders a second build while one runs", () => {
    expect(decide({ ...base, tipState: "pending" }).build).toBe(false)
  })

  it("builds again after a failed build", () => {
    expect(decide({ ...base, tipState: "failure" }).build).toBe(true)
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

  const w = parse(readFileSync(".github/workflows/go-live.yml", "utf8"))

  it("no push and no timer starts go-live, only a person", () => {
    expect(Object.keys(w.on)).toEqual(["workflow_dispatch"])
  })

  it("go-live runs on main only, one run at a time", () => {
    expect(w.jobs["go-live"].if).toBe("${{ github.ref == 'refs/heads/main' }}")
    expect(w.concurrency).toEqual({ group: "go-live", "cancel-in-progress": false })
  })
})
