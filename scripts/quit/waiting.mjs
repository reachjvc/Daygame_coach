#!/usr/bin/env node
/**
 * The quit changes that wait for his yes (his ask, 26 Dec 2026: "I would like to review changes, accept them, and then it
 * can all just be committed and then deployed whenever").
 *
 *   node scripts/quit/waiting.mjs add <branch> "<title>" "<what to look at>" '<answers as JSON>'
 *        puts a branch on the preview's list. The answers open the right screen: at, tool, and what it needs
 *        (a date as "@+5" is 5 days from today). "all": {"views": [["First days", "<selector to tap>"]], "forms": ["vape"]} adds
 *        a page with that screen for every addiction side by side. Leave them out when there is nothing to see.
 *   node scripts/quit/waiting.mjs list      every waiting change and what he said
 *   node scripts/quit/waiting.mjs remove <branch>
 *   node scripts/quit/waiting.mjs accepted  makes the branch `accepted` (worktree waiting/accepted) from GitHub's main plus
 *        only what he said yes to. Ship it from there: docs/tech/shipping.md, "He says yes first".
 *
 * The preview (scripts/quit/preview.mjs, run from the worktree waiting/repo) calls `combine` itself: main plus every
 * waiting change, made again when main or one of the branches moves. A change that clashes with another is left off and
 * the list says so.
 *
 * The list and his answers live outside the repo: ~/research/quit-preview/waiting.json and answers.json.
 */
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const HOME = os.homedir()
const DIR = path.join(HOME, "research/quit-preview")
const LIST = path.join(DIR, "waiting.json")
const ANSWERS = path.join(DIR, "answers.json")
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
/** The built page: never merged, always built again from its source. */
const BUILT = "public/quit-tool.html"

const git = (cwd, ...args) => {
  const r = spawnSync("git", args, { cwd, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
  return { ok: r.status === 0, out: r.stdout ?? "", err: r.stderr ?? "" }
}
const must = (cwd, ...args) => {
  const r = git(cwd, ...args)
  if (!r.ok) throw new Error(`git ${args.join(" ")}: ${r.err || r.out}`)
  return r.out.trim()
}
const readJson = (file, empty) => (existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : empty)
const writeJson = (file, data) => {
  mkdirSync(DIR, { recursive: true })
  writeFileSync(file + ".new", JSON.stringify(data, null, 1) + "\n")
  renameSync(file + ".new", file)
}

/** What a branch changes, as a fingerprint: the same after a rebase, another one after a new edit. */
function fingerprint(branch) {
  const diff = git(REPO, "diff", `origin/main...${branch}`, "--", ".", `:!${BUILT}`, ":!tests", ":!Plans", ":!docs")
  if (!diff.ok) return null
  const r = spawnSync("git", ["patch-id", "--stable"], { input: diff.out, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
  return r.stdout.split(" ")[0] || "nothing visible"
}

/**
 * Every waiting change with his answer. A yes counts only for the version he saw: a branch edited after it waits again.
 * @returns {{ branch: string, title: string, look: string, show?: object, print: string | null, answer: string | null, note: string }[]}
 */
export function waiting() {
  const answers = readJson(ANSWERS, {})
  return readJson(LIST, []).map((w) => {
    const print = fingerprint(w.branch)
    const a = answers[w.branch]
    return { ...w, print, answer: a && a.print === print ? a.answer : null, changed: !!a && a.print !== print, note: a?.note ?? "" }
  })
}

/** Keeps his answer ("yes", "no", or null to take it back) with the version he saw. */
export function say({ branch, answer, note, print }) {
  if (!readJson(LIST, []).some((w) => w.branch === branch)) throw new Error("not on the list")
  if (!["yes", "no", null].includes(answer)) throw new Error("not an answer")
  const answers = readJson(ANSWERS, {})
  answers[branch] = { answer, note: String(note ?? "").slice(0, 5000), print, at: new Date().toISOString() }
  writeJson(ANSWERS, answers)
}

/**
 * A three-way merge word by word, for a file git could not merge line by line: the page's source has lines of thousands of
 * characters, so two changes to different words of one line look like a clash to git.
 * @returns {string | null} null when both sides changed the same words
 */
export function mergeWords(ours, base, theirs) {
  const END = "\u0001\n" // a cut made here; a real line end becomes END_LINE
  const END_LINE = "\u0002\n"
  const cut = (t) => t.replace(/[,;{}> \t\n]/g, (c) => (c === "\n" ? END_LINE : c + END))
  const dir = mkdtempSync(path.join(os.tmpdir(), "words-"))
  try {
    const files = [ours, base, theirs].map((t, i) => {
      const f = path.join(dir, String(i))
      writeFileSync(f, cut(t))
      return f
    })
    const r = spawnSync("git", ["merge-file", "-p", ...files], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 })
    return r.status === 0 ? r.stdout.replaceAll(END, "").replaceAll(END_LINE, "\n") : null
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

/** Puts `branch` on top of what `cwd` holds, as one commit. Returns the files that clash; then `cwd` is as before. */
function putOn(cwd, branch) {
  git(cwd, "merge", "--squash", branch)
  const clash = []
  for (const f of must(cwd, "diff", "--name-only", "--diff-filter=U").split("\n").filter(Boolean)) {
    if (f === BUILT) git(cwd, "checkout", "-q", "--theirs", f)
    else {
      const [base, ours, theirs] = [1, 2, 3].map((n) => git(cwd, "show", `:${n}:${f}`))
      let text = base.ok && ours.ok && theirs.ok ? mergeWords(ours.out, base.out, theirs.out) : null
      // notes only: keep both sides
      if (text === null && f.endsWith(".md")) {
        git(cwd, "checkout", "-q", "--conflict=merge", "--", f)
        text = readFileSync(path.join(cwd, f), "utf8").replace(/^(<<<<<<<|=======|>>>>>>>)[^\n]*\n/gm, "")
      }
      if (text === null) {
        clash.push(f)
        continue
      }
      writeFileSync(path.join(cwd, f), text)
    }
    must(cwd, "add", f)
  }
  if (!clash.length) {
    const b = spawnSync("node", ["scripts/quit/build-page.mjs"], { cwd, encoding: "utf8" })
    if (b.status !== 0) clash.push("the page does not build")
  }
  if (clash.length) {
    must(cwd, "reset", "-q", "--hard")
    return clash
  }
  must(cwd, "add", BUILT)
  const words = must(cwd, "log", "--reverse", "--format=%B", `origin/main..${branch}`)
  if (git(cwd, "diff", "--cached", "--quiet").ok) return []
  must(cwd, "commit", "-q", "--no-verify", "-m", words)
  return []
}

/**
 * Makes `cwd` (a worktree nobody else works in) GitHub's main plus these branches, in the list's order.
 * @returns {Record<string, string[]>} the branches left off, with the files that clash
 */
export function combine(cwd, name, branches, base = process.env.WAITING_BASE || "origin/main") {
  if (must(cwd, "status", "--porcelain", "--untracked-files=no")) throw new Error(`${cwd} has unsaved edits; nothing was changed`)
  must(cwd, "checkout", "-q", "-B", name, base)
  const off = {}
  for (const b of branches) {
    const clash = putOn(cwd, b)
    if (clash.length) off[b] = clash
  }
  return off
}

function main([cmd, ...a]) {
  const list = readJson(LIST, [])
  if (cmd === "add") {
    const [branch, title, look, show] = a
    if (!branch || !title || !look) throw new Error('use: add <branch> "<title>" "<what to look at>" \'<answers>\'')
    must(REPO, "rev-parse", "--verify", "-q", `${branch}^{commit}`)
    const entry = { branch, title, look, ...(show ? { show: JSON.parse(show) } : {}) }
    const i = list.findIndex((w) => w.branch === branch)
    writeJson(LIST, i < 0 ? [...list, entry] : list.with(i, entry))
  } else if (cmd === "remove") {
    if (!list.some((w) => w.branch === a[0])) throw new Error(`${a[0]} is not on the list`)
    writeJson(LIST, list.filter((w) => w.branch !== a[0]))
  } else if (cmd === "list") {
    for (const w of waiting()) console.log(`${(w.answer ?? (w.changed ? "changed since his answer" : "waits")).padEnd(8)} ${w.branch}: ${w.title}${w.note ? `\n         "${w.note}"` : ""}`)
  } else if (cmd === "accepted") {
    must(REPO, "fetch", "-q", "origin", "main")
    const yes = waiting().filter((w) => w.answer === "yes").map((w) => w.branch)
    if (!yes.length) throw new Error("he has not said yes to anything yet")
    const wt = path.join(HOME, ".cache/daygame-research/waiting/accepted")
    if (!existsSync(wt)) {
      must(REPO, "worktree", "add", "-q", "--detach", wt, "origin/main")
      const main = path.dirname(must(REPO, "rev-parse", "--path-format=absolute", "--git-common-dir"))
      symlinkSync(path.join(main, "node_modules"), path.join(wt, "node_modules"))
    }
    const off = combine(wt, "accepted", yes)
    for (const [b, files] of Object.entries(off)) console.log(`LEFT OFF ${b}: clashes in ${files.join(", ")}. Rebase it on main, then run this again.`)
    console.log(`${wt}: main plus ${yes.filter((b) => !off[b]).join(", ")}`)
    if (Object.keys(off).length) process.exitCode = 1
  } else throw new Error("use: add, list, remove or accepted")
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2))
  } catch (e) {
    console.error(`waiting: ${e.message}`)
    process.exit(1)
  }
}
