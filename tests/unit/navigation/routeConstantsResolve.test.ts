// @vitest-environment node
import { describe, it, expect } from "vitest"
import { existsSync, readdirSync } from "fs"
import { join } from "path"
import * as routes from "@/src/shared/routes"
import { STATIC_PAGES } from "@/src/shared/staticPages.mjs"

/**
 * A NAMED ROUTE CONSTANT READS AS "BUILT" WHEN IT IS NOT.
 *
 * On 2026-09-19 `workoutReceipt()` existed in trainingRoutes.ts and the Tracking
 * card linked to it from its done-today state. There was no page behind it. The
 * app shipped a 404 behind a visible button for a day, and nothing caught it:
 * `backNavigation.test.ts` walks the pages that exist, so a route with no page
 * is invisible to it — the one test that could have noticed is the one that
 * cannot run until the mistake is already fixed.
 *
 * This walks the other way: from the constant to the filesystem.
 *
 * HOW IT HANDLES DYNAMIC ROUTES. A route function is called with a sentinel and
 * only its literal prefix is checked — `workoutReceipt(x)` gives
 * `/programs/workout/<sentinel>`, so the assertion is that `app/programs/workout/`
 * exists. Deliberately not stricter: checking the segment itself would mean
 * knowing which values are legal (`viceArchiveStep` takes step ids, not any string),
 * and that is an allowlist, which is the kind of test people switch off. The
 * weaker check still catches the failure that actually happened, because that
 * directory did not exist at all.
 */

const APP = join(process.cwd(), "app")

/** A route is served if the directory holds a page/route file, or a dynamic
 *  `[param]` child that does. */
function servesHere(dir: string): boolean {
  if (!existsSync(dir)) return false
  const entries = readdirSync(dir, { withFileTypes: true })
  if (entries.some((e) => e.isFile() && /^(page|route)\.(ts|tsx)$/.test(e.name))) return true
  return entries.some((e) => e.isDirectory() && e.name.startsWith("[") && servesHere(join(dir, e.name)))
}

/**
 * Served at `app/<path>`, or through a route group: `app/(app)/settings/` serves
 * `/settings`, because a folder named in parentheses only shares a layout and
 * never appears in the address.
 */
function isServed(path: string): boolean {
  // An address served by a file in public/ (src/shared/staticPages.mjs) counts when that file exists.
  const file = (STATIC_PAGES as Record<string, string>)[`/${path}`]
  if (file !== undefined && existsSync(join("public", file))) return true
  return reaches(APP, path.split("/").filter(Boolean))
}

/**
 * Walk the address one segment at a time. A segment is served by a folder of
 * that name, or by a dynamic `[param]` folder at that level: `/quit/nicotine`
 * is `app/quit/[addiction]/page.tsx`, and joining the whole path as one folder
 * name reported it missing. A route group `(name)` is stepped through without
 * using up a segment.
 */
function reaches(dir: string, segs: string[]): boolean {
  if (!existsSync(dir)) return false
  if (segs.length === 0) return servesHere(dir)
  const entries = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory())
  const [seg, ...rest] = segs
  return entries.some(
    (e) =>
      ((e.name === seg || /^\[[^.].*\]$/.test(e.name)) && reaches(join(dir, e.name), rest)) ||
      (/^\(.+\)$/.test(e.name) && reaches(join(dir, e.name), segs)),
  )
}

const SENTINEL = "__dynamic__"

/** Every exported string, plus every exported function's literal prefix. */
function routesOf(mod: Record<string, unknown>, file: string): Array<[string, string, string]> {
  const out: Array<[string, string, string]> = []
  for (const [name, value] of Object.entries(mod)) {
    if (typeof value === "string" && value.startsWith("/")) {
      out.push([file, name, value])
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      // `ROUTES` is an object of addresses: each entry is a constant in its own right.
      for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
        if (typeof inner === "string" && inner.startsWith("/")) out.push([file, `${name}.${key}`, inner])
      }
    } else if (typeof value === "function" && value.length === 1) {
      const produced = (value as (s: string) => unknown)(SENTINEL)
      if (typeof produced === "string" && produced.includes(SENTINEL)) {
        out.push([file, name, produced.slice(0, produced.indexOf(SENTINEL))])
      }
    }
  }
  return out
}

const ROUTES = [
  ...routesOf(routes, "src/shared/routes.ts"),
]

describe("every route constant has something behind it", () => {
  it("found the constants to check", () => {
    // Guards against the import shape changing and this file silently
    // asserting nothing — a green test over an empty list is the same lie.
    expect(ROUTES.length).toBeGreaterThanOrEqual(6)
  })

  it.each(ROUTES)("%s exports %s -> %s", (file, name, path) => {
    /**
     * THE PATH, WITHOUT THE QUERY. A constant may legitimately carry one —
     * `programSession` is `/programs?program=<id>`, which is the Training page
     * with a program named — and the question this test asks is whether the
     * PAGE exists, not whether Next routes on a search parameter. Without this
     * it looked for a directory called `programs?program=` and reported that
     * the app serves nothing there, which is true and is not the point.
     */
    const bare = path.split("?")[0].replace(/^\/+|\/+$/g, "")
    expect(
      isServed(bare),
      `${file} exports ${name}, which points at "${path}", but app/${bare} ` +
        `serves nothing — no page.tsx, no route.ts, no dynamic [param] child.\n` +
        `A constant is not a page. Either build it, or do not name it yet.`,
    ).toBe(true)
  })
})
