// @vitest-environment node
/**
 * SHIP REFUSES A SITE CHANGE WITHOUT THE OWNER'S YES (scripts/ship.mjs).
 * Run for real, in a small repository of its own with a folder as its GitHub.
 */
import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, expect, it } from "vitest"

const SHIP = path.resolve("scripts/ship.mjs")
// Inside a commit hook git hands its own repository down in GIT_* settings; with them, the commands below would change
// the real repository instead of the small one.
const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))) as NodeJS.ProcessEnv
let dir = ""
let repo = ""
const git = (...a: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd: repo, stdio: "pipe", env })
const ship = (...a: string[]) => {
  const r = spawnSync("node", [SHIP, ...a], { cwd: repo, encoding: "utf8", env: { ...env, HOME: dir } })
  return r.stdout + r.stderr
}
const commit = (file: string) => {
  mkdirSync(path.dirname(path.join(repo, file)), { recursive: true })
  writeFileSync(path.join(repo, file), "x")
  git("add", "-A")
  git("commit", "-q", "-m", file)
}

beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "ship-"))
  repo = path.join(dir, "repo")
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", path.join(dir, "github")], { env })
  execFileSync("git", ["init", "-q", "-b", "main", repo], { env })
  git("remote", "add", "origin", path.join(dir, "github"))
  commit("README")
  git("push", "-q", "origin", "main")
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

// The small repository has no secret scan, so a ship that gets past the yes stops there, before anything is sent.
const STARTED = "the secret scan cannot run"

it("stops a site change without a yes", () => {
  commit("app/page.tsx")
  expect(ship()).toContain("stopped, nothing was sent")
})

it("stops when --yes comes without his words", () => {
  commit("app/page.tsx")
  expect(ship("--yes")).toContain("stopped, nothing was sent")
})

it("goes on with his words", () => {
  commit("app/page.tsx")
  expect(ship("--yes", "looks good, ship it")).toContain(STARTED)
})

it("goes on without a yes when only notes changed", () => {
  commit("docs/note.md")
  expect(ship()).toContain(STARTED)
})
