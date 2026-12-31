#!/usr/bin/env node
/**
 * DOES THIS CHANGE TOUCH ONLY THE QUIT TOOLS?
 *
 * On a yes, e2e.yml runs the quit tools' browser tests and the sweeps that open
 * every page, not the plan, workout and dashboard tests. The owner's yes,
 * 2026-12-31: "yes build it". Measured that day: 65 of the 134 changes since
 * 21 December touched only quit files, and each ran all 20 browser jobs.
 *
 * HOW IT DECIDES. A change is quit-only when EVERY file it touches is one of:
 *   - a quit file (QUIT) that nothing else in the app uses. "Uses" is followed
 *     file by file from every page and server route that is not the quit tools'
 *     own, the same way timelog-affected.mjs does: imports, server addresses
 *     and local files named in a string. A quit file that a plan page imports
 *     is therefore not quit-only;
 *   - a file no browser test can notice (UNSEEN): notes, plans, unit tests.
 * One file outside those two: every test runs.
 *
 * WHICH TESTS RUN THEN (`--specs`). Everything in tests/e2e/quit, and every
 * other spec that names the quit tools, itself or in a helper it imports (the
 * test of the feedback flag opens /quit, for one). A new spec needs no list.
 *
 * WHEN IN DOUBT, EVERYTHING RUNS: no base commit, an error, nothing changed, a
 * nightly or by-hand run. The nightly run always runs every test, so what this
 * misses is seen within a day.
 *
 *   node scripts/ci/quit-only.mjs            (e2e.yml, job `changes`)
 *     reads EVENT, REF, BEFORE, PR_BASE; writes `quit_only=true|false` to
 *     GITHUB_OUTPUT and the reason to GITHUB_STEP_SUMMARY
 *   node scripts/ci/quit-only.mjs --specs    the specs to run, one a line
 *   node scripts/ci/quit-only.mjs --base <commit>   judges <commit>..HEAD
 */

import { spawnSync } from "node:child_process"
import { appendFileSync } from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import {
  ENTRY_FILES,
  aliasesOf,
  apiPathsOf,
  changedFiles,
  diskRepo,
  filePathsOf,
  importsOf,
  pickBase,
  resolveImport,
  routesFor,
} from "./timelog-affected.mjs"

const posix = path.posix

/**
 * The quit page as the browser gets it. Other pages can link to it but cannot
 * build on it, so naming its address (src/shared/staticPages.mjs) is not "using" it.
 */
export const QUIT_PAGE = ["public/quit-tool.html", "public/quit-picks.js", "public/quit-save.js"]
/** The quit tools' own files. A path ending in "/" is a folder. */
export const QUIT = [...QUIT_PAGE, "src/quit/", "app/api/quit/"]

/** Files the browser tests cannot notice; the unit tests run in ci.yml on every change */
export const UNSEEN = ["docs/", "Plans/", ".claude/", "CLAUDE.md", "tests/unit/", "scripts/quit/"]

const QUIT_SPECS = "tests/e2e/quit/"
/** Always run by jobs of their own (sweeps), only when the Time Log is reached (guard), or only on the live site */
const OWN_JOBS = ["tests/e2e/sweep/", "tests/e2e/timelog-guard/", "tests/e2e/live/"]
/** Imported by every spec, so a word in it says nothing about one spec. A change to it runs everything. */
const FIXTURES = "tests/e2e/fixtures/"

/** The word "quit", but not "quit-vice" or "quitVice": the plan's old Black Box, which shares no code with the quit tools */
const NAMES_QUIT = /\bquit\b(?!-vice)/i

const CODE = /\.(tsx?|jsx?|mjs|cjs|mts|cts)$/
const STYLE = /\.css$/
const under = (list, file) => list.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p))

const aliasesIn = (repo) => (repo.isFile("tsconfig.json") ? aliasesOf(repo.read("tsconfig.json")) : [])

/**
 * Every file reached from `entries`.
 * @param {ReturnType<typeof diskRepo>} repo
 * @param {string[]} entries
 */
function reachedFrom(repo, entries) {
  const aliases = aliasesIn(repo)
  const routeFiles = repo.walk("app/api").filter((f) => /\/route\.(tsx?|jsx?|mjs)$/.test(f))
  const queue = [...entries]
  const files = new Set()
  while (queue.length) {
    const file = queue.pop()
    if (files.has(file) || !repo.isFile(file)) continue
    files.add(file)
    const css = STYLE.test(file)
    if (!css && !CODE.test(file)) continue
    const text = repo.read(file)
    for (const spec of importsOf(text, css)) {
      const hit = resolveImport(repo, aliases, file, spec)
      if (hit) queue.push(hit)
    }
    // Config files name addresses to route them (next.config.mjs serves /quit-tool.html), not to use them.
    if (ENTRY_FILES.includes(file)) continue
    for (const named of filePathsOf(text)) {
      const local = named.startsWith("/") ? posix.join("public", named) : posix.normalize(posix.join(posix.dirname(file), named))
      if (!local.startsWith("..") && repo.isFile(local)) queue.push(local)
    }
    for (const address of apiPathsOf(text)) queue.push(...routesFor(address, routeFiles))
  }
  return files
}

/** Every file the rest of the app is built from: all pages and routes but the quit tools' own */
export function restOfApp(repo) {
  return reachedFrom(repo, [...repo.walk("app").filter((f) => !under(QUIT, f)), ...ENTRY_FILES])
}

/**
 * The changed files that make this more than a quit change.
 * @param {string[]} changed
 * @param {Set<string>} rest  restOfApp()
 */
export function beyondQuit(changed, rest) {
  return changed.filter((f) => {
    if (under(UNSEEN, f)) return rest.has(f)
    if (f.startsWith(QUIT_SPECS) || QUIT_PAGE.includes(f)) return false
    return !under(QUIT, f) || rest.has(f)
  })
}

/** The specs a quit-only change runs, the sweeps aside */
export function quitSpecs(repo) {
  const aliases = aliasesIn(repo)
  const namesQuit = (spec) => {
    const queue = [spec]
    const seen = new Set()
    while (queue.length) {
      const file = queue.pop()
      if (seen.has(file) || file.startsWith(FIXTURES) || !file.startsWith("tests/e2e/") || !CODE.test(file)) continue
      seen.add(file)
      const text = repo.read(file)
      if (NAMES_QUIT.test(text)) return true
      for (const name of importsOf(text)) {
        const hit = resolveImport(repo, aliases, file, name)
        if (hit) queue.push(hit)
      }
    }
    return false
  }
  return repo
    .walk("tests/e2e")
    .filter((f) => f.endsWith(".spec.ts") && !under(OWN_JOBS, f))
    .filter((f) => f.startsWith(QUIT_SPECS) || namesQuit(f))
    .sort()
}

function git(root, args) {
  // A git hook sets GIT_DIR and friends, which would make git read another repository.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")))
  const run = spawnSync("git", args, { cwd: root, env, encoding: "utf8" })
  if (run.status !== 0) throw new Error(`git ${args.join(" ")}: ${run.stderr.trim() || `exit ${run.status}`}`)
  return run.stdout
}

/**
 * @returns {{ quitOnly: boolean, why: string, files: string[] }} `files`: what made it more than a quit change
 */
export function decide(root, event) {
  const picked = pickBase(event)
  if (picked.base === null) return { quitOnly: false, why: picked.why, files: [] }
  try {
    const base = picked.mergeBase ? git(root, ["merge-base", picked.base, "HEAD"]).trim() : picked.base
    const changed = changedFiles(root, base)
    if (changed.length === 0) return { quitOnly: false, why: "no changed file found", files: [] }
    const files = beyondQuit(changed, restOfApp(diskRepo(root)))
    return { quitOnly: files.length === 0, why: `${changed.length} changed files, ${picked.why}`, files }
  } catch (error) {
    return { quitOnly: false, why: `could not tell what changed: ${error instanceof Error ? error.message : error}`, files: [] }
  }
}

function report({ quitOnly, why, files }) {
  return [
    `### ${quitOnly ? "Only the quit tools changed: their tests and the sweeps run" : "Every browser test runs"}`,
    "",
    `${why}.${files.length ? " Not the quit tools' alone:" : ""}`,
    ...files.slice(0, 20).map((f) => `- \`${f}\``),
    ...(files.length > 20 ? [`- and ${files.length - 20} more`] : []),
  ].join("\n")
}

function main(argv) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
  if (argv[0] === "--specs") {
    console.log(quitSpecs(diskRepo(root)).join("\n"))
    return
  }
  const { EVENT, REF, BEFORE, PR_BASE, GITHUB_OUTPUT, GITHUB_STEP_SUMMARY } = process.env
  const event =
    argv[0] === "--base"
      ? { event: "push", ref: "refs/heads/main", before: argv[1] }
      : { event: EVENT, ref: REF, before: BEFORE, prBase: PR_BASE }
  const verdict = decide(root, event)
  const text = report(verdict)
  console.log(text)
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, text + "\n")
  if (GITHUB_OUTPUT) appendFileSync(GITHUB_OUTPUT, `quit_only=${verdict.quitOnly}\n`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2))
