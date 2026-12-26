#!/usr/bin/env node
/**
 * PUT MAIN ON THE LIVE SITE, BUT ONLY WHEN IT IS WORTH A PAID BUILD.
 *
 *   node scripts/ci/go-live.mjs [--now] [--dry-run]
 *
 * Every Vercel build costs money, and 136 of 249 builds in one month changed
 * nothing on the site. So Vercel builds nothing by itself (vercel.json), and
 * .github/workflows/go-live.yml runs this on every push to main. It asks Vercel for one build of main's tip when all of these hold:
 *   - the site differs from what is live (files in NOT_THE_SITE do not count)
 *   - main's tip was not already sent to Vercel. A failed build is not repeated:
 *     every run stays red until a new commit, or `--now`, replaces it
 *   - the last build finished 2 hours ago or more; `--now` skips this rule, for
 *     something broken on the live site
 * When only the 2 hours are missing, the run stays and waits for them, then
 * builds main as it is by then, so what waits goes out together. It does not
 * leave that to a timer: GitHub's own (`schedule`) never fired in the first 3.5
 * hours, and finished work sat waiting (2026-12-26).
 *
 * After asking, it waits until the build is finished. Vercel puts a "Vercel"
 * status on the commit when a build starts, but GitHub gets the deployment only
 * when it ends (measured 2026-12-25). Leaving earlier would let the next run see
 * no recent build and order a second one.
 *
 * Env: LIVE_URL, GITHUB_REPOSITORY, GITHUB_TOKEN, VERCEL_DEPLOY_HOOK (a secret:
 * whoever has the address can start builds, so it is never printed).
 */

import { spawnSync } from "node:child_process"
import { appendFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

export const HOURS_BETWEEN_BUILDS = 2

/** Folders (ending in "/") and files the built site never reads. Anything not listed counts as the site. */
export const NOT_THE_SITE = [
  ".claude/",
  ".github/",
  ".husky/",
  "Plans/",
  "assets-aside/",
  "docs/",
  "infra/",
  "mobile/",
  "scripts/ci/",
  "scripts/content/",
  "supabase/",
  "tests/",
  ".gitignore",
  ".gitleaksignore",
  ".mcp.json",
  "CLAUDE.md",
  "audit-baseline.json",
  "eslint-baseline.json",
  "eslint.config.mjs",
  "playwright.config.ts",
  "scripts/ship.mjs",
  "tsc-baseline.json",
  "vitest.config.ts",
  "vitest.integration.config.ts",
  "vitest.manual.config.ts",
]

const covers = (entry, file) => (entry.endsWith("/") ? file.startsWith(entry) : file === entry)

/** @param {string[]} files @returns {string[]} the ones that can change the live site */
export function siteFiles(files) {
  return files.filter((f) => !NOT_THE_SITE.some((e) => covers(e, f)))
}

/**
 * @param {{ tip: string, liveSha: string | null, changed: string[] | null,
 *   tipState: "pending" | "success" | "failure" | "error" | null,
 *   lastBuiltAt: string | null, now: number, urgent?: boolean }} o
 *   `changed`: files that differ between live and tip; null when that is unknown
 *   `tipState`: Vercel's status on main's tip; null when it was never sent
 *   `lastBuiltAt`: when the newest production deployment reached GitHub
 * @returns {{ build: boolean, why: string, broken?: boolean, waitUntil?: number }}
 */
export function decide({ tip, liveSha, changed, tipState, lastBuiltAt, now, urgent = false }) {
  if (liveSha === tip) return { build: false, why: "main is already live" }
  if (changed && siteFiles(changed).length === 0) return { build: false, why: "nothing on the site changed" }
  if (tipState === "pending") return { build: false, why: "Vercel is building main's tip" }
  if (tipState && !urgent) {
    return tipState === "success"
      ? { build: false, why: "main's tip was already built" }
      : { build: false, broken: true, why: "Vercel's build of main's tip failed; fix it on main, or run again with --now" }
  }
  const next = lastBuiltAt ? Date.parse(lastBuiltAt) + HOURS_BETWEEN_BUILDS * 3_600_000 : 0
  if (!urgent && now < next) {
    return { build: false, waitUntil: next, why: `waiting: at most one build every ${HOURS_BETWEEN_BUILDS} hours, next from ${new Date(next).toISOString()}` }
  }
  return { build: true, why: changed ? `${siteFiles(changed).length} site file(s) changed` : "what is live is unknown, so main is built" }
}

const SHA = /^[0-9a-f]{40}$/

async function main() {
  const { LIVE_URL, GITHUB_REPOSITORY, GITHUB_TOKEN, VERCEL_DEPLOY_HOOK, GITHUB_STEP_SUMMARY } = process.env
  const urgent = process.argv.includes("--now")
  const dryRun = process.argv.includes("--dry-run")
  if (!LIVE_URL || !GITHUB_REPOSITORY || !GITHUB_TOKEN) throw new Error("LIVE_URL, GITHUB_REPOSITORY and GITHUB_TOKEN are required")
  if (!dryRun && !VERCEL_DEPLOY_HOOK) throw new Error("the repository secret VERCEL_DEPLOY_HOOK is not set")

  const git = (...args) => spawnSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })
  const github = async (path) => {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/${path}`, {
      headers: { accept: "application/vnd.github+json", authorization: `Bearer ${GITHUB_TOKEN}` },
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${path}`)
    return res.json()
  }
  const newestDeployment = async () => {
    const [d] = await github("deployments?environment=Production&per_page=1")
    return d ? { id: d.id, sha: d.sha, createdAt: d.created_at } : null
  }
  /** Vercel's newest status on a commit (GitHub lists the newest first). */
  const vercelStatus = async (sha) => {
    const s = (await github(`commits/${sha}/statuses?per_page=100`)).find((x) => x.context === "Vercel")
    return s ? { id: s.id, state: s.state } : null
  }

  /** Everything the decision needs, read fresh: a run that waited must judge main as it is now. */
  const look = async () => {
    // Main as GitHub has it now, not the commit this run started on: Vercel builds the tip.
    if (git("fetch", "-q", "origin", "main").status !== 0) throw new Error("git fetch origin main failed")
    const tip = git("rev-parse", "origin/main").stdout.trim()
    if (!SHA.test(tip)) throw new Error("origin/main has no commit")

    let liveSha = null
    try {
      const res = await fetch(`${LIVE_URL}/api/healthz`, { signal: AbortSignal.timeout(20_000) })
      const id = res.ok ? (await res.json())?.buildId : null
      if (typeof id === "string" && SHA.test(id)) liveSha = id
    } catch (err) {
      console.log(`the live site did not say what it runs: ${err instanceof Error ? err.message : err}`)
    }
    const diff = liveSha ? git("diff", "--name-only", "--no-renames", "-z", liveSha, tip) : null
    const changed = diff?.status === 0 ? diff.stdout.split("\0").filter(Boolean) : null

    const last = await newestDeployment()
    const before = await vercelStatus(tip)
    const answer = decide({
      tip, liveSha, changed, tipState: before?.state ?? null, lastBuiltAt: last?.createdAt ?? null, now: Date.now(), urgent,
    })
    const line = `go-live: ${answer.build ? "build" : "no build"} of ${tip.slice(0, 8)} (live: ${liveSha?.slice(0, 8) ?? "unknown"}): ${answer.why}`
    console.log(line)
    return { ...answer, tip, last, before, line }
  }

  let seen = await look()
  while (seen.waitUntil && !dryRun) {
    await new Promise((r) => setTimeout(r, Math.max(1000, seen.waitUntil - Date.now() + 1000)))
    seen = await look()
  }
  const { build, broken, tip, last, before, line } = seen
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${line}\n`)
  if (broken) process.exitCode = 1
  if (!build || dryRun) return

  const res = await fetch(VERCEL_DEPLOY_HOOK, { method: "POST", signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`Vercel refused the build: ${res.status}`)
  console.log("go-live: Vercel took the order, waiting for the build")
  for (const until = Date.now() + 12 * 60_000; Date.now() < until; ) {
    await new Promise((r) => setTimeout(r, 10_000))
    const status = await vercelStatus(tip)
    if (status && status.id !== before?.id && ["failure", "error"].includes(status.state)) {
      throw new Error(`Vercel's build of ${tip.slice(0, 8)} failed`)
    }
    // Any new deployment ends the wait: main may have moved, and Vercel builds the newest tip.
    const d = await newestDeployment()
    if (d && d.id !== last?.id) {
      console.log(`go-live: Vercel finished ${d.sha.slice(0, 8)}; the Live check run opens the site`)
      return
    }
  }
  throw new Error("Vercel took the order, but no build finished within 12 minutes")
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`go-live: ${err instanceof Error ? err.message : err}`)
    process.exit(1)
  })
}
