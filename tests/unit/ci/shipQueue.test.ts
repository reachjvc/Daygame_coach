// @vitest-environment node
/**
 * SHIPS THAT WAIT ARE TESTED TOGETHER (scripts/ship.mjs, scripts/ci/ship-queue.mjs).
 *
 * Run for real: a small repository with a folder as its GitHub, several ship.mjs at once, and a stand-in for `gh` that
 * answers the checks. It says nothing until the file `answers` exists, then red for a commit that holds docs/bad,
 * else green, and keeps a line for every commit it was asked about.
 */
import { execFileSync, spawn, type ChildProcess } from "node:child_process"
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { MOST, limitAfterRed, me, nextBatch, openQueue } from "../../../scripts/ci/ship-queue.mjs"

const ticket = (id: string, at: number, more = {}) => ({ id, at, branch: id, sha: id, owner: me(), ...more })
const ids = (tickets: { id: string }[]) => tickets.map((t) => t.id)

describe("which ships go into the next run", () => {
  it("takes the oldest first, up to the most one run may hold", () => {
    const many = Array.from({ length: MOST + 2 }, (_, i) => ticket(`t${i}`, 100 - i))
    expect(ids(nextBatch(many))).toEqual(ids(many.slice(2).reverse()))
  })
  it("never puts a ship from a red run with more than its limit", () => {
    expect(ids(nextBatch([ticket("a", 1, { limit: 2 }), ticket("b", 2, { limit: 2 }), ticket("c", 3)]))).toEqual(["a", "b"])
    expect(ids(nextBatch([ticket("a", 1), ticket("b", 2, { limit: 1 })]))).toEqual(["a"])
  })
  it("leaves out ships that have their answer", () => {
    expect(ids(nextBatch([ticket("a", 1, { state: "failed" }), ticket("b", 2)]))).toEqual(["b"])
  })
  it("gets smaller after every red run until one ship is alone", () => {
    for (let size = 2; size <= MOST; size++) expect(limitAfterRed(size)).toBeLessThan(size)
  })
})

let dir = ""
beforeEach(() => {
  dir = mkdtempSync(path.join(os.tmpdir(), "ship-queue-"))
})
afterEach(() => rmSync(dir, { recursive: true, force: true }))

describe("the queue's folder", () => {
  it("gives the lock to one ship at a time", () => {
    const queue = openQueue(dir)
    const letGo = queue.lock()
    expect(letGo).toBeTypeOf("function")
    expect(queue.lock()).toBeNull()
    letGo!()
    expect(queue.lock()).toBeTypeOf("function")
  })
  it("passes the lock on when the ship that held it is no longer running", () => {
    writeFileSync(path.join(dir, "lock-4"), JSON.stringify({ pid: process.pid, born: "another process with this number" }))
    expect(openQueue(dir).lock()).toBeTypeOf("function")
  })
  it("takes out a ship that was stopped", () => {
    const queue = openQueue(dir)
    queue.join(ticket("stopped", 1, { owner: { pid: process.pid, born: "earlier" } }))
    queue.join(ticket("runs", 2))
    expect(ids(queue.waiting())).toEqual(["runs"])
  })
})

describe("several ships at once", () => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_"))) as NodeJS.ProcessEnv
  let repo = ""
  let started: ChildProcess[] = []
  const git = (cwd: string, ...a: string[]) =>
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...a], { cwd, stdio: "pipe", encoding: "utf8", env }).trim()
  const tested = () => (existsSync(path.join(dir, "asked")) ? [...new Set(readFileSync(path.join(dir, "asked"), "utf8").trim().split("\n"))] : [])
  const onMain = () => git(repo, "ls-tree", "--name-only", "origin/main:docs").split("\n")
  const letTheChecksAnswer = () => writeFileSync(path.join(dir, "answers"), "")
  const waiting = () => readdirSync(path.join(repo, ".git/ship-queue")).filter((f) => f.startsWith("ticket-") && f.endsWith(".json")).length

  /** A branch in a checkout of its own with one commit that adds the note `file`, shipped. */
  function ship(name: string, file = name) {
    const at = path.join(dir, name)
    git(repo, "worktree", "add", "-q", "-b", name, at, "origin/main")
    mkdirSync(path.join(at, "docs"), { recursive: true })
    writeFileSync(path.join(at, "docs", file), name)
    git(at, "add", "-A")
    git(at, "commit", "-q", "-m", name)
    const child = spawn("node", [path.resolve("scripts/ship.mjs")], {
      cwd: at,
      env: {
        ...env, HOME: dir, PATH: `${dir}/bin:${env.PATH}`, SHIP_POLL_SECONDS: "0.1",
        GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.com", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.com",
      },
    })
    started.push(child)
    let out = ""
    child.stdout.on("data", (d) => (out += d))
    child.stderr.on("data", (d) => (out += d))
    const done = new Promise<{ code: number | null; out: string }>((res) => child.on("close", (code) => res({ code, out })))
    return { child, done, said: () => out }
  }
  /** The first ship is being tested, alone; ships started now wait for the next run. */
  async function oneBusy() {
    const first = ship("first")
    await vi.waitFor(() => expect(tested(), first.said()).toHaveLength(1), { timeout: 15_000 })
    return first
  }

  beforeEach(() => {
    started = []
    repo = path.join(dir, "repo")
    execFileSync("git", ["init", "-q", "--bare", "-b", "main", path.join(dir, "github")], { env })
    execFileSync("git", ["init", "-q", "-b", "main", repo], { env })
    git(repo, "remote", "add", "origin", path.join(dir, "github"))
    writeFileSync(path.join(repo, "README"), "x")
    git(repo, "add", "-A")
    git(repo, "commit", "-q", "-m", "README")
    git(repo, "push", "-q", "origin", "main")
    mkdirSync(path.join(repo, ".husky/_"), { recursive: true })
    mkdirSync(path.join(dir, "bin"))
    writeFileSync(
      path.join(dir, "bin/gh"),
      `#!/bin/sh
[ "$1" = api ] || exit 0
sha=$(echo "$2" | sed 's|.*/commits/||; s|/check-runs.*||')
echo "$sha" >> "${dir}/asked"
[ -e "${dir}/answers" ] || exit 0
if git -C "${repo}" cat-file -e "$sha:docs/bad" 2>/dev/null; then c=failure; else c=success; fi
for n in "CI passed" "E2E passed"; do echo "{\\"name\\":\\"$n\\",\\"status\\":\\"completed\\",\\"conclusion\\":\\"$c\\"}"; done
`,
    )
    chmodSync(path.join(dir, "bin/gh"), 0o755)
  })
  afterEach(async () => {
    for (const c of started) if (c.exitCode === null) c.kill("SIGKILL")
  })

  it("ships that arrive during a run go to main together in one next run", async () => {
    const first = await oneBusy()
    const others = [ship("b"), ship("c")]
    await vi.waitFor(() => expect(waiting()).toBe(3), { timeout: 15_000 })
    letTheChecksAnswer()
    const ends = await Promise.all([first, ...others].map((s) => s.done))
    expect(ends.map((e) => e.code), ends.map((e) => e.out).join("\n")).toEqual([0, 0, 0])
    git(repo, "fetch", "-q")
    expect(onMain()).toEqual(expect.arrayContaining(["first", "b", "c"]))
    expect(tested(), "one run for the first, one for the two that waited").toHaveLength(2)
  }, 60_000)

  it("a ship that breaks the checks is found and told; the others with it still reach main", async () => {
    const first = await oneBusy()
    const good = ship("b")
    const bad = ship("c", "bad")
    await vi.waitFor(() => expect(waiting()).toBe(3), { timeout: 15_000 })
    letTheChecksAnswer()
    const [, b, c] = await Promise.all([first, good, bad].map((s) => s.done))
    expect(b.code, b.out).toBe(0)
    expect(c.code, c.out).toBe(1)
    expect(c.out).toContain("checks are red")
    git(repo, "fetch", "-q")
    expect(onMain()).toContain("b")
    expect(onMain()).not.toContain("bad")
  }, 60_000)

  it("a ship stopped while its run is busy does not reach main", async () => {
    const first = await oneBusy()
    first.child.kill("SIGTERM")
    await first.done
    const next = ship("b")
    letTheChecksAnswer()
    expect((await next.done).code).toBe(0)
    git(repo, "fetch", "-q")
    expect(onMain()).toContain("b")
    expect(onMain()).not.toContain("first")
  }, 60_000)

  it("two ships that change the same line: one lands, the other is told to solve it", async () => {
    const first = await oneBusy()
    const others = [ship("b", "same"), ship("c", "same")]
    await vi.waitFor(() => expect(waiting()).toBe(3), { timeout: 15_000 })
    letTheChecksAnswer()
    await first.done
    const ends = await Promise.all(others.map((s) => s.done))
    expect(ends.map((e) => e.code).sort()).toEqual([0, 1])
    expect(ends.find((e) => e.code === 1)!.out).toContain("do not apply cleanly")
  }, 60_000)
})
