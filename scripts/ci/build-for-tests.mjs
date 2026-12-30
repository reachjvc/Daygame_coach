#!/usr/bin/env node
/**
 * BUILD THE APP FOR THE BROWSER TESTS, ONCE PER JOB (.github/workflows/e2e.yml; playwright.config.ts).
 *
 *   node scripts/ci/build-for-tests.mjs
 *
 * The build must hold the test backend's address and public key. Asking the backend for them means waiting until it has
 * started, and only then building. Both are the same on every machine, so this can build while the backend starts:
 * 82 s for the two instead of 112 s (nine trial jobs, 2026-12-30), in each of a ship's 20 browser jobs.
 *
 * Nothing is taken on trust. The build is stamped with what it was built for, and playwright.config.ts, which by then has
 * asked the backend, runs this again: the same stamp means done, any other means a new build. Without GitHub's run number
 * (a PC) a build is never reused: its code may be older than the checkout's.
 */
import { spawnSync } from "node:child_process"
import { createHmac } from "node:crypto"
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { pathToFileURL } from "node:url"

const DIST = ".next-e2e"
const STAMP = join(DIST, "built-for.json")

/**
 * The local Supabase stack's own key for a role. Its signing secret is printed in Supabase's documentation, the same for
 * every local stack in the world: these keys open nothing but a throwaway database on the machine itself.
 */
function localKey(role) {
  const part = (o) => Buffer.from(JSON.stringify(o)).toString("base64url")
  const body = `${part({ alg: "HS256", typ: "JWT" })}.${part({ iss: "supabase-demo", role, exp: 1983812996 })}`
  return `${body}.${createHmac("sha256", "super-secret-jwt-token-with-at-least-32-characters-long").update(body).digest("base64url")}`
}

/** What the test backend will say its address and keys are (tests/db/supabase/config.toml, [api] port). */
export function expectedEnv() {
  const port = /^\[api\]\s*\nport = (\d+)/m.exec(readFileSync("tests/db/supabase/config.toml", "utf8"))?.[1]
  if (!port) throw new Error("tests/db/supabase/config.toml has no [api] port")
  return {
    NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${port}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: localKey("anon"),
    SUPABASE_SERVICE_ROLE_KEY: localKey("service_role"),
  }
}

/** The stamp of a build for this backend in this CI run, or null when a build may not be reused. */
export function stampOf(backend, run = process.env.GITHUB_RUN_ID) {
  return run ? JSON.stringify({ run, url: backend.NEXT_PUBLIC_SUPABASE_URL, key: backend.NEXT_PUBLIC_SUPABASE_ANON_KEY }) : null
}

function main() {
  // Once the backend is up its real address and keys are in the environment, and they count.
  const known = process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const backend = known ? process.env : expectedEnv()
  const stamp = stampOf(backend)
  let built = null
  try {
    built = readFileSync(STAMP, "utf8")
  } catch {
    // no build yet
  }
  if (stamp && built === stamp) {
    console.log("build-for-tests: this job already built the app for this backend")
    return
  }
  if (built) console.log("build-for-tests: the backend is not the one the app was built for, so it is built again")
  const r = spawnSync("npm", ["run", "build"], { stdio: "inherit", env: { ...process.env, ...(known ? {} : backend), NEXT_DIST_DIR: DIST, SITE_SCOPE: "full" } })
  if (r.status !== 0) process.exit(r.status ?? 1)
  if (stamp) writeFileSync(STAMP, stamp)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
