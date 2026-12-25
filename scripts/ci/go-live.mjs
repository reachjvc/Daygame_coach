#!/usr/bin/env node
/**
 * PUT MAIN ON THE LIVE SITE, BUT ONLY WHEN IT IS WORTH A PAID BUILD.
 *
 *   node scripts/ci/go-live.mjs [--now] [--dry-run]
 *
 * Every Vercel build costs money, and 136 of 249 builds in one month changed
 * nothing on the site. So Vercel builds nothing by itself (vercel.json), and
 * .github/workflows/go-live.yml runs this on every push to main and every 20
 * minutes. It asks Vercel for one build of main's tip when all of these hold:
 *   - the site differs from what is live (files in NOT_THE_SITE do not count)
 *   - main's tip was not already sent to Vercel (a failed build is not repeated)
 *   - the last build started 2 hours ago or more; `--now` skips only this rule,
 *     for something broken on the live site
 * What waits goes out together in the next build.
 *
 * After asking, it waits until GitHub shows the new deployment. That proves
 * Vercel took the order, and keeps a second run from ordering the same build.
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
 *   last: { sha: string, createdAt: string } | null, now: number, urgent?: boolean }} o
 *   `changed`: files that differ between live and tip; null when that is unknown
 *   `last`: the newest production deployment, whether it worked or not
 * @returns {{ build: boolean, why: string }}
 */
export function decide({ tip, liveSha, changed, last, now, urgent = false }) {
  if (liveSha === tip) return { build: false, why: "main is already live" }
  if (changed && siteFiles(changed).length === 0) return { build: false, why: "nothing on the site changed" }
  if (last?.sha === tip) return { build: false, why: "main's tip was already sent to Vercel" }
  const next = last ? Date.parse(last.createdAt) + HOURS_BETWEEN_BUILDS * 3_600_000 : 0
  if (!urgent && now < next) {
    return { build: false, why: `waiting: at most one build every ${HOURS_BETWEEN_BUILDS} hours, next from ${new Date(next).toISOString()}` }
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
  const { build, why } = decide({ tip, liveSha, changed, last, now: Date.now(), urgent })
  const line = `go-live: ${build ? "build" : "no build"} of ${tip.slice(0, 8)} (live: ${liveSha?.slice(0, 8) ?? "unknown"}): ${why}`
  console.log(line)
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, `${line}\n`)
  if (!build || dryRun) return

  const res = await fetch(VERCEL_DEPLOY_HOOK, { method: "POST", signal: AbortSignal.timeout(30_000) })
  if (!res.ok) throw new Error(`Vercel refused the build: ${res.status}`)
  for (const until = Date.now() + 5 * 60_000; Date.now() < until; ) {
    await new Promise((r) => setTimeout(r, 10_000))
    const d = await newestDeployment()
    if (d && d.id !== last?.id) {
      console.log(`go-live: Vercel is building ${d.sha.slice(0, 8)}`)
      return
    }
  }
  throw new Error("Vercel accepted the order, but no new deployment appeared within 5 minutes")
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error(`go-live: ${err instanceof Error ? err.message : err}`)
    process.exit(1)
  })
}
