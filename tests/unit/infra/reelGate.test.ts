// @vitest-environment node
/**
 * THE REEL GATE: NO SOUND OR VIDEO REACHES HIS PAGE WITHOUT PASSING CHECKS.
 *
 * scripts/content/reel-gate.mjs runs before every Artifact publish (a Claude Code hook,
 * docs/content/kits/README.md). It must let pages without media through, and refuse a page
 * with media unless the page folder's checks.json passes and still matches each file's content.
 * Each test checks one of those answers.
 */

import { describe, it, expect, beforeEach, afterEach } from "vitest"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { spawnSync } from "node:child_process"
import { createHash } from "node:crypto"

const GATE = resolve(__dirname, "../../../scripts/content/reel-gate.mjs")
let page: string

const gate = (input: object) =>
  spawnSync("node", [GATE], {
    input: JSON.stringify(input),
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "test" },
  })
const publish = (files: unknown, extra: object = {}) =>
  gate({ tool_name: "Artifact", cwd: page, tool_input: { file_path: join(page, "index.html"), root: page, files, ...extra } })
const sha1 = (s: string) => createHash("sha1").update(s).digest("hex")
const checks = (c: object) => writeFileSync(join(page, "checks.json"), JSON.stringify(c))

beforeEach(() => {
  page = mkdtempSync(join(tmpdir(), "reel-gate-"))
  mkdirSync(join(page, "v"))
  writeFileSync(join(page, "index.html"), "<p>x</p>")
  writeFileSync(join(page, "v", "new.mp4"), "new reel")
  writeFileSync(join(page, "v", "last.mp4"), "old reel")
})
afterEach(() => rmSync(page, { recursive: true, force: true }))

describe("reel gate", () => {
  it("lets a page without sound or video through", () => {
    expect(publish([{ path: "style.css" }]).status).toBe(0)
  })

  it("ignores other tools", () => {
    expect(gate({ tool_name: "Bash", tool_input: { command: "ls" } }).status).toBe(0)
  })

  it("ignores Artifact calls that are not a publish", () => {
    expect(gate({ tool_name: "Artifact", tool_input: { action: "read", url: "x" } }).status).toBe(0)
  })

  it("refuses media when the page has no checks.json", () => {
    const r = publish([{ path: "v/new.mp4" }])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/no checks\.json/)
  })

  it("refuses media when the checks failed", () => {
    checks({ pass: false, fail_reasons: ["v/new.mp4: 0.4s cut inside a word"], media: { "v/new.mp4": { status: "fail", why: "0.4s cut inside a word", sha1: sha1("new reel") } } })
    const r = publish([{ path: "v/new.mp4" }])
    expect(r.status).toBe(2)
    expect(r.stderr).toMatch(/cut inside a word/)
  })

  it("refuses a file that changed after the checks ran", () => {
    checks({ pass: true, media: { "v/new.mp4": { status: "pass", sha1: sha1("an older render") } } })
    expect(publish([{ path: "v/new.mp4" }]).stderr).toMatch(/changed after the checks ran/)
  })

  it("refuses a media file the checks never saw", () => {
    checks({ pass: true, media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") } } })
    expect(publish([{ path: "v/new.mp4" }, { path: "v/last.mp4" }]).stderr).toMatch(/v\/last\.mp4: not checked/)
  })

  const passing = () =>
    checks({ pass: true, media: { "v/new.mp4": { status: "pass", sha1: sha1("new reel") }, "v/last.mp4": { status: "exempt", why: "old", sha1: sha1("old reel") } } })

  it("lets passing media and an exempt old version through", () => {
    passing()
    expect(publish([{ path: "v/new.mp4" }, { path: "v/last.mp4" }]).status).toBe(0)
  })

  it("reads the files map form of a publish the same way", () => {
    passing()
    expect(publish({ "v/new.mp4": "v/new.mp4", "v/last.mp4": { from: "v/last.mp4" } }).status).toBe(0)
  })
})
