/**
 * EVERY API ROUTE ON DISK, AND WHICH ONES ARE PUBLIC ON PURPOSE.
 *
 * Shared by `tests/e2e/sweep/api-signed-out.spec.ts` (asks each route as a
 * stranger) and `tests/unit/apiRoutes.test.ts` (keeps PUBLIC_API honest).
 * Routes and methods are read from the `route.ts` files under `app/api`, never
 * typed, so a new route is asked the day it exists.
 */

import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"

const API_DIR = path.join(process.cwd(), "app", "api")

export const WRITE_METHODS = ["POST", "PUT", "PATCH", "DELETE"] as const
export const METHODS = ["GET", ...WRITE_METHODS] as const
export type ApiMethod = (typeof METHODS)[number]

export interface ApiRoute {
  /** Path as Next.js names it, e.g. "/api/goals/[id]/children". */
  route: string
  /** Absolute path of the route.ts file. */
  file: string
  methods: ApiMethod[]
}

function routeFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) return routeFiles(full)
    return name === "route.ts" ? [full] : []
  })
}

/** Methods a route file exports: `export function GET`, `export const GET`, `export { GET, POST }`. */
export function exportedMethods(src: string): ApiMethod[] {
  return METHODS.filter((m) => {
    const direct = new RegExp(`export\\s+(?:async\\s+)?(?:function|const|let)\\s+${m}\\b`).test(src)
    const listed = [...src.matchAll(/export\s*\{([^}]*)\}/g)].some((b) =>
      b[1].split(",").some((part) => part.trim().split(/\s+as\s+/).pop() === m),
    )
    return direct || listed
  })
}

export function apiRoutes(): ApiRoute[] {
  return routeFiles(API_DIR)
    .map((file) => {
      const rel = path.relative(path.join(process.cwd(), "app"), path.dirname(file)).replace(/\\/g, "/")
      // A folder in parentheses is a route group: it never appears in the address.
      const segments = rel.split("/").filter((s) => s && !/^\(.+\)$/.test(s))
      return { route: "/" + segments.join("/"), file, methods: exportedMethods(readFileSync(file, "utf-8")) }
    })
    .sort((a, b) => a.route.localeCompare(b.route))
}

/** Dynamic segments (`[id]`, `[...rest]`, `[[...rest]]`) get a made-up id; no row exists for it. */
export function concretePath(route: string, id: string): string {
  return route.replace(/\[\[?(?:\.\.\.)?\w+\]?\]/g, id)
}

export interface PublicApi {
  route: string
  method: ApiMethod
  /** Why a stranger may call this. */
  reason: string
  /** Every status a stranger may get for the spec's request; the spec asserts one of these. */
  answers: number[]
}

/**
 * Routes a stranger may call on purpose. Each says why, and what the stranger
 * gets for the spec's request (no cookies; writes send `{}` as JSON). A public
 * route that starts answering something else goes red, so one that begins
 * leaking data or failing with a 500 is caught.
 */
export const PUBLIC_API: PublicApi[] = [
  {
    route: "/api/healthz",
    method: "GET",
    reason: "Deploy check, Docker healthcheck and uptime monitor ask it with no session; it holds no secret.",
    answers: [200],
  },
  {
    route: "/api/healthz/storage",
    method: "GET",
    reason: "The daily storage alarm in the private backup repository asks it with no session; it says one word each for storage and the welcome email (ok, attention, late, unknown) and nothing else.",
    answers: [200, 503],
  },
  {
    route: "/api/errors",
    method: "POST",
    reason: "Crash reports must arrive from signed-out visitors too; rate limited, text scrubbed.",
    answers: [200],
  },
  {
    route: "/api/auth/sign-out",
    method: "POST",
    reason: "Ending a session must work even when the session is already gone; it changes nothing for a stranger.",
    answers: [200],
  },
  {
    route: "/api/notifications/tick",
    method: "POST",
    reason: "The database clock calls it with a secret in the Authorization header; no secret means 401, no secret configured means 503.",
    answers: [401, 503],
  },
  {
    route: "/api/feedback",
    method: "POST",
    reason: "The feedback flag's form (public/feedback.js): most quit-tool visitors have no account, so it is open on purpose. A body that is no note gets 400; it is limited per address and per hour (src/feedback/note.ts, 20261225120000_feedback.sql).",
    answers: [400, 415, 429],
  },
  {
    route: "/api/stripe/webhook",
    method: "POST",
    reason: "Stripe calls it with no session; the lock is its signature over the body. No signature means 400, payments not set up means 503.",
    answers: [400, 503],
  },
  {
    route: "/api/visits",
    method: "POST",
    reason: "The anonymous visitor count (src/visits/events.ts): always 204, so a page never waits on it or shows an error; outside the live site, and for any body it does not take, it stores nothing.",
    answers: [204],
  },
  {
    route: "/api/quit/answers",
    method: "GET",
    reason: "Tools for quitting asks on every load whether someone is signed in and has said yes to saving; a stranger owns nothing, so gets an empty answer.",
    answers: [200],
  },
  {
    route: "/api/quit/country",
    method: "GET",
    reason: "Tools for quitting asks on every load which country the visitor connects from, to show prices in their money; it reads one header Vercel adds and stores nothing.",
    answers: [200],
  },
  {
    route: "/api/quit/signup",
    method: "POST",
    reason: "Tools for quitting makes the free account from its save sheet, so the caller has no session yet; `{}` has no email or password, so a 400 by design.",
    answers: [400],
  },
  {
    route: "/api/quit/signup/check",
    method: "POST",
    answers: [400],
    reason: "asked by the page that sent a sign-up, before anyone is logged in; `{}` has no ticket. A ticket nobody owns only ever hears \"waiting\" (tests/unit/quit/signupCheckRoute.test.ts)",
  },
  {
    route: "/api/quit/coach/withdraw",
    method: "POST",
    reason: "Withdraw from a coaching contract: the law wants it open to a buyer with no log in (forbrugeraftaleloven § 20 a); `{}` names nobody, so a 400 by design. It stores nothing and is limited per address.",
    answers: [400, 429],
  },
  {
    route: "/api/quit/coach",
    method: "POST",
    reason: "Talk to a coach reads the body before it asks who is signed in; `{}` has no name, 18+ tick or consent, so a 400 by design (a full application from a stranger gets 401).",
    answers: [400],
  },
  {
    route: "/api/quit/coach",
    method: "GET",
    reason: "The coach's name screen asks whether anyone is signed in, to offer a free account first; a stranger gets `{ email: null }`, nothing else.",
    answers: [200],
  },
]
