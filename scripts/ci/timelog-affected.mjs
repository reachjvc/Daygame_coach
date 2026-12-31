#!/usr/bin/env node
/**
 * DOES THIS CHANGE REACH THE TIME LOG?
 *
 * e2e.yml runs the Time Log's guard tests and its screen photos only when the
 * answer is yes. The owner's question, 2026-12-16: "why would those tests
 * always be invoked if there was no changes to the time feature?" Until then
 * they ran on every push, and the PC half alone took 8-11 minutes, the slowest
 * job of every ship.
 *
 * LOCKED, like the guard tests (scripts/ci/timelog-lock.mjs; his yes,
 * 2026-12-17): a change to this file or its tests needs an `Owner-approved:`
 * line quoting his yes. A new Time Log page or route in ROUTE_DIRS is such a
 * change: ask him, it is a one-line yes.
 *
 * HOW IT DECIDES. It draws a map of every file the Time Log is built from,
 * starting at the Time Log's own pages and server routes (ROUTE_DIRS), the
 * layouts above them, the config files every page passes through (ENTRY_FILES)
 * and the guard tests themselves, and following every import from there,
 * file by file. It also follows the server addresses that code calls
 * ("/api/..." in a string) to the route files that answer them, and local files
 * named in a string ("./font.woff2", "/icon-192.png"). Then it compares the
 * map with the files this change touched. One file on the map: the tests run.
 * ALWAYS lists what the map cannot see: the dependencies, the test backend
 * and the database's migrations, the workflow, and this file.
 *
 * WHAT COUNTS AS "THIS CHANGE".
 *   push to main         the commits since the previous main (event.before)
 *   push to any branch   the commits since that branch left main (ship-* branches
 *                        are main plus the commits being shipped)
 *   pull request         the commits since it left its base
 *   nightly, by hand     everything: the tests always run
 *
 * WHEN IN DOUBT, IT RUNS THEM. No base commit, an error, an unknown event: yes.
 * The nightly run always runs them too, so a test that broke on its own (a
 * date, a dependency's update) is still seen within a day.
 *
 * Over-inclusion is harmless (the tests run when they did not have to); a file
 * missed is not, so every rule here leans towards "yes". What it cannot follow:
 * an import whose name is built at run time (`import(\`./x/${y}\`)`), and a
 * Tailwind class used only outside the Time Log (it can only add CSS, never
 * change the Time Log's own).
 *
 *   node scripts/ci/timelog-affected.mjs          (e2e.yml, job `changes`)
 *     reads EVENT, REF, BEFORE, PR_BASE; writes `timelog=true|false` to
 *     GITHUB_OUTPUT and the reason to GITHUB_STEP_SUMMARY
 *   node scripts/ci/timelog-affected.mjs --map    prints the map, one file a line
 *   node scripts/ci/timelog-affected.mjs --base <commit>   judges <commit>..HEAD
 */

import { spawnSync } from "node:child_process"
import { appendFileSync, readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const posix = path.posix

/** The Time Log's own pages and server routes: every file under each is on the map */
export const ROUTE_DIRS = [
  "app/(app)/time",
  "app/test/toggl",
  "app/api/timetrack",
  "app/api/settings/time-preferences",
  "app/api/healthz",
]

/** Files every page passes through, followed like the rest */
export const ENTRY_FILES = [
  "proxy.ts",
  "middleware.ts",
  "instrumentation.ts",
  "instrumentation-client.ts",
  "next.config.mjs",
  "next.config.ts",
  "postcss.config.mjs",
  "playwright.config.ts",
]

/**
 * Says which address is served by which plain file ("/quit" is /quit-tool.html). Every link asks it, so it is on the map,
 * but the files it names are pages of their own that the Time Log only links to (his yes, 2026-12-31: a change to the
 * quit page no longer runs the Time Log's tests).
 */
export const ADDRESS_BOOK = "src/shared/staticPages.mjs"

/** The guard tests and photos: their folder is an entry, every file in it */
export const TEST_DIRS = ["tests/e2e/timelog-guard"]

/**
 * On the map whatever they import: a path ending in "/" is a folder.
 * What builds the app and the test backend, and what runs the tests.
 */
export const ALWAYS = [
  "package.json",
  "package-lock.json",
  ".nvmrc",
  "tsconfig.json",
  "public/sw.js",
  "supabase/migrations/",
  "tests/db/",
  "scripts/db/",
  "tests/e2e/fixtures/",
  "scripts/timelog-photos.sh",
  ".github/workflows/e2e.yml",
  "scripts/ci/timelog-affected.mjs",
]

/** Next's files that wrap a page in each folder above it */
const SPECIAL = /^(layout|template|loading|error|not-found|forbidden|unauthorized|global-error|global-not-found|default)\.(tsx|ts|jsx|js)$/

const CODE = /\.(tsx?|jsx?|mjs|cjs|mts|cts)$/
const STYLE = /\.css$/
const EXTENSIONS = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".json", ".css"]
const SKIP_DIRS = new Set(["node_modules", ".git"])

// ---------------------------------------------------------------- reading code

/**
 * Every module name a file imports or re-exports, in any of the forms the code
 * here uses. Comments are not stripped: an import named in a comment only adds
 * a file to the map, which errs on the safe side.
 * @param {string} text
 * @param {boolean} [css]
 * @returns {string[]}
 */
export function importsOf(text, css = false) {
  const patterns = css
    ? [/@(?:import|config|plugin|source|reference)\s+(?:url\(\s*)?['"]([^'"]+)['"]/g]
    : [
        // import x from "y", import { a,\n b } from "y", export * from "y", import type { T } from "y"
        /\bfrom\s*['"]([^'"\n]+)['"]/g,
        // import "y" (for its side effects, a stylesheet)
        /\bimport\s*['"]([^'"\n]+)['"]/g,
        // import("y"), next/dynamic(() => import("y"))
        /\bimport\s*\(\s*['"`]([^'"`$\n]+)['"`]\s*\)/g,
        /\brequire\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
      ]
  return patterns.flatMap((re) => [...text.matchAll(re)].map((m) => m[1]))
}

/**
 * Server addresses named in a string: "/api/timetrack/sync", `/api/timetrack/running?x=${y}`.
 * Cut at the first character a route folder cannot hold, so a query or a `${}` ends it.
 * @param {string} text
 */
export function apiPathsOf(text) {
  return [...text.matchAll(/['"`](\/api\/[A-Za-z0-9_\-/.]*)/g)].map((m) => m[1])
}

/**
 * Local files named in a string: "./font.woff2" next to the file, "/icon-192.png" in public/.
 * @param {string} text
 */
export function filePathsOf(text) {
  return [...text.matchAll(/['"`]((?:\.{1,2})?\/[A-Za-z0-9_\-/.@()[\]]+\.[A-Za-z0-9]+)['"`]/g)].map((m) => m[1])
}

// ---------------------------------------------------------------- the repository

/**
 * The repository as this script needs it: does a file exist, read it, list a folder.
 * Paths are relative to the root, with "/".
 */
export function diskRepo(root) {
  const abs = (p) => path.join(root, p)
  return {
    isFile: (p) => {
      try {
        return statSync(abs(p)).isFile()
      } catch {
        return false
      }
    },
    read: (p) => readFileSync(abs(p), "utf8"),
    /** the files directly in a folder */
    list: (dir) => {
      try {
        return readdirSync(abs(dir), { withFileTypes: true })
          .filter((e) => e.isFile())
          .map((e) => posix.join(dir, e.name))
      } catch {
        return []
      }
    },
    /** every file under a folder, at any depth */
    walk: (dir) => {
      const out = []
      const visit = (d) => {
        let entries
        try {
          entries = readdirSync(abs(d), { withFileTypes: true })
        } catch {
          return
        }
        for (const e of entries) {
          if (SKIP_DIRS.has(e.name)) continue
          const p = posix.join(d, e.name)
          if (e.isDirectory()) visit(p)
          else if (e.isFile()) out.push(p)
        }
      }
      visit(dir)
      return out
    },
  }
}

/** tsconfig's `paths` ("@/*": ["./*"]) as [prefix, target prefix] pairs */
export function aliasesOf(tsconfigText) {
  let config = {}
  try {
    config = JSON.parse(tsconfigText)
  } catch {
    // comments or trailing commas: take them out and try again
    config = JSON.parse(tsconfigText.replace(/\/\*[\s\S]*?\*\/|(^|[^:"])\/\/.*$/gm, "$1").replace(/,(\s*[}\]])/g, "$1"))
  }
  const paths = config.compilerOptions?.paths ?? {}
  const base = config.compilerOptions?.baseUrl ?? "."
  return Object.entries(paths).flatMap(([key, targets]) =>
    targets.map((target) => [key.replace(/\*$/, ""), posix.normalize(posix.join(base, target.replace(/\*$/, ""))).replace(/^\.\/?/, "")]),
  )
}

/**
 * The file a module name means, or null for a package or a name that is not there.
 * @param {ReturnType<typeof diskRepo>} repo
 */
export function resolveImport(repo, aliases, from, spec) {
  let base = null
  if (spec.startsWith("./") || spec.startsWith("../")) base = posix.normalize(posix.join(posix.dirname(from), spec))
  else {
    for (const [prefix, target] of aliases) {
      if (spec.startsWith(prefix)) {
        base = posix.normalize(posix.join(target || ".", spec.slice(prefix.length)))
        break
      }
    }
  }
  if (base === null || base.startsWith("..")) return null
  const candidates = [base, ...EXTENSIONS.map((e) => base + e), ...EXTENSIONS.map((e) => posix.join(base, "index" + e))]
  // "./x.js" written in TypeScript for "./x.ts"
  if (/\.(m|c)?jsx?$/.test(base)) {
    const stem = base.replace(/\.(m|c)?jsx?$/, "")
    candidates.push(...[".ts", ".tsx", ".mts", ".cts"].map((e) => stem + e))
  }
  return candidates.find((c) => repo.isFile(c)) ?? null
}

/** A route file's address as a pattern: (groups) dropped, [id] one part, [...rest] the rest */
export function routePattern(routeFile) {
  const parts = posix.dirname(routeFile).split("/").slice(1) // drop "app"
  let re = ""
  for (const part of parts) {
    if (/^\(.*\)$/.test(part) || part.startsWith("@")) continue
    if (/^\[\[\.\.\..+\]\]$/.test(part)) re += "(?:/.*)?"
    else if (/^\[\.\.\..+\]$/.test(part)) re += "/.+"
    else if (/^\[.+\]$/.test(part)) re += "/[^/]+"
    else re += "/" + part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  }
  return new RegExp(`^${re || "/"}/?$`)
}

/**
 * The route files that may answer an address named in the code. An address
 * that ends in "/" was cut short (`/api/timetrack/${what}`): every route under it.
 */
export function routesFor(apiPath, routeFiles) {
  if (apiPath.endsWith("/")) {
    const prefix = apiPath.replace(/\/+$/, "")
    return routeFiles.filter((f) => {
      const address = "/" + posix.dirname(f).split("/").slice(1).filter((p) => !/^\(.*\)$/.test(p)).join("/")
      return address === prefix || address.startsWith(prefix + "/") || routePattern(f).test(prefix)
    })
  }
  return routeFiles.filter((f) => routePattern(f).test(apiPath))
}

/** Next's wrapping files in a folder and in every folder above it, up to app/ */
function wrappersOf(repo, dir) {
  const out = []
  for (let d = dir; d === "app" || d.startsWith("app/"); d = posix.dirname(d)) {
    for (const f of repo.list(d)) if (SPECIAL.test(posix.basename(f))) out.push(f)
    if (d === "app") break
  }
  return out
}

/**
 * THE MAP: every file the Time Log is built from, and every address its code calls.
 * @param {ReturnType<typeof diskRepo>} repo
 * @returns {{ files: Set<string>, apiPaths: Set<string> }}
 */
export function timelogMap(repo) {
  const aliases = repo.isFile("tsconfig.json") ? aliasesOf(repo.read("tsconfig.json")) : []
  const routeFiles = repo.walk("app/api").filter((f) => /\/route\.(tsx?|jsx?|mjs)$/.test(f))
  const queue = [
    ...ROUTE_DIRS.flatMap((d) => [...repo.walk(d), ...wrappersOf(repo, d)]),
    ...ENTRY_FILES.filter((f) => repo.isFile(f)),
    ...TEST_DIRS.flatMap((d) => repo.walk(d)),
  ]
  const files = new Set()
  const apiPaths = new Set()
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
    // The config files name addresses and files to route them ("/api/" in proxy.ts covers every route,
    // next.config.mjs serves /quit-tool.html), not to load them. Their imports are followed above.
    if (ENTRY_FILES.includes(file) || file === ADDRESS_BOOK) continue
    for (const named of filePathsOf(text)) {
      const local = named.startsWith("/") ? posix.join("public", named) : posix.normalize(posix.join(posix.dirname(file), named))
      if (!local.startsWith("..") && repo.isFile(local)) queue.push(local)
    }
    for (const address of apiPathsOf(text)) {
      apiPaths.add(address)
      queue.push(...routesFor(address, routeFiles))
    }
  }
  return { files, apiPaths }
}

// ---------------------------------------------------------------- the decision

const always = (file) => ALWAYS.some((p) => (p.endsWith("/") ? file.startsWith(p) : file === p))

/**
 * The changed files that reach the Time Log. A deleted file is no longer on the
 * map, so it counts when it was one of its routes, or a route its code still calls.
 * @param {string[]} changed
 * @param {{ files: Set<string>, apiPaths: Set<string> }} map
 */
export function reaching(changed, map) {
  return changed.filter(
    (f) =>
      map.files.has(f) ||
      always(f) ||
      ROUTE_DIRS.some((d) => f.startsWith(d + "/")) ||
      TEST_DIRS.some((d) => f.startsWith(d + "/")) ||
      ENTRY_FILES.includes(f) ||
      (/^app\/api\/.*\/route\.\w+$/.test(f) && [...map.apiPaths].some((a) => routesFor(a, [f]).length > 0)),
  )
}

/**
 * Which commit this change is measured from, or null to run the tests whatever changed.
 * @param {{ event?: string, ref?: string, before?: string, prBase?: string }} e
 * @returns {{ base: string | null, mergeBase: boolean, why: string }}
 */
export function pickBase({ event, ref, before, prBase }) {
  if (event === "push" && ref === "refs/heads/main") {
    if (!before || /^0+$/.test(before)) return { base: null, mergeBase: false, why: "a push to main with no previous commit named" }
    return { base: before, mergeBase: false, why: `main since ${before.slice(0, 8)}` }
  }
  if (event === "push") return { base: "origin/main", mergeBase: true, why: "this branch since it left main" }
  if (event === "pull_request") {
    if (!prBase) return { base: null, mergeBase: false, why: "a pull request with no base commit named" }
    return { base: prBase, mergeBase: true, why: "this pull request since it left its base" }
  }
  return { base: null, mergeBase: false, why: `a ${event || "unknown"} run tests everything` }
}

/**
 * Git in `root`, whatever repository the caller's environment names: a git hook sets GIT_DIR and
 * GIT_INDEX_FILE, which would make every command here read that repository instead.
 */
function git(root, args) {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([k]) => !/^GIT_(DIR|WORK_TREE|INDEX_FILE|COMMON_DIR|OBJECT_DIRECTORY|ALTERNATE_OBJECT_DIRECTORIES|PREFIX)$/.test(k)),
  )
  const run = spawnSync("git", args, { cwd: root, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  if (run.status !== 0) throw new Error(`git ${args.join(" ")}: ${run.stderr.trim() || `exit ${run.status}`}`)
  return run.stdout
}

/** Files that differ between two commits, a rename as its old and its new path */
export function changedFiles(root, from, to = "HEAD") {
  return git(root, ["diff", "--name-only", "--no-renames", "-z", from, to]).split("\0").filter(Boolean)
}

/**
 * @returns {{ run: boolean, why: string, files: string[], changed: number }}
 */
export function decide(root, event) {
  const picked = pickBase(event)
  if (picked.base === null) return { run: true, why: picked.why, files: [], changed: 0 }
  try {
    const base = picked.mergeBase ? git(root, ["merge-base", picked.base, "HEAD"]).trim() : picked.base
    git(root, ["cat-file", "-e", `${base}^{commit}`])
    const changed = changedFiles(root, base)
    const files = reaching(changed, timelogMap(diskRepo(root)))
    return { run: files.length > 0, why: picked.why, files, changed: changed.length }
  } catch (error) {
    return { run: true, why: `could not tell what changed, so the tests run: ${error instanceof Error ? error.message : error}`, files: [], changed: 0 }
  }
}

function report(verdict) {
  const shown = verdict.files.slice(0, 20)
  const lines = [
    `### Time Log guard and photos: ${verdict.run ? "run" : "skipped"}`,
    "",
    verdict.run && verdict.files.length
      ? `${verdict.files.length} of the ${verdict.changed} changed files reach the Time Log (${verdict.why}):`
      : verdict.run
        ? `Run: ${verdict.why}.`
        : `None of the ${verdict.changed} changed files reach the Time Log (${verdict.why}). scripts/ci/timelog-affected.mjs says how it decides.`,
    ...shown.map((f) => `- \`${f}\``),
    ...(verdict.files.length > shown.length ? [`- and ${verdict.files.length - shown.length} more`] : []),
  ]
  return lines.join("\n")
}

function main(argv) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
  if (argv[0] === "--map") {
    const map = timelogMap(diskRepo(root))
    console.log([...map.files].sort().join("\n"))
    console.error(`${map.files.size} files; addresses called: ${[...map.apiPaths].sort().join(" ")}`)
    return 0
  }
  const verdict =
    argv[0] === "--base" && argv[1]
      ? (() => {
          const changed = changedFiles(root, argv[1])
          const files = reaching(changed, timelogMap(diskRepo(root)))
          return { run: files.length > 0, why: `since ${argv[1]}`, files, changed: changed.length }
        })()
      : decide(root, { event: process.env.EVENT, ref: process.env.REF, before: process.env.BEFORE, prBase: process.env.PR_BASE })
  const text = report(verdict)
  console.log(text)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `timelog=${verdict.run}\n`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n")
  return 0
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  try {
    process.exit(main(process.argv.slice(2)))
  } catch (error) {
    // never a silent "no": an error here runs the tests
    console.error(error)
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, "timelog=true\n")
    process.exit(0)
  }
}
