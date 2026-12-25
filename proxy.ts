import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { isPublicPage, legacyRedirect } from "@/src/shared/routes"
import { checkSignIn, couldNotTellPage, refreshSafeFetch, withoutUnreadableSession } from "@/src/db/authResilience"
import { appGate, appGateApplies, appOpenToAll } from "@/src/native/appGate"
import { everyoneSeesFull, inLaunchScope, isFullAccount, listedSeesFull, SCOPE_COOKIE, scopeRedirect, SWITCH_COOKIE } from "@/src/shared/siteScope"

/**
 * Tell the page whether to show the links to the whole site (src/shared/siteScope.ts).
 * Written only when it changes, so an ordinary page answer carries no cookie.
 */
function markScope(request: NextRequest, response: NextResponse, full: boolean): NextResponse {
  const now = request.cookies.get(SCOPE_COOKIE)?.value
  if (full && now !== "full") {
    response.cookies.set(SCOPE_COOKIE, "full", { path: "/", sameSite: "lax", secure: request.nextUrl.protocol === "https:", maxAge: 60 * 60 * 24 * 365 })
  } else if (!full && now === "full") {
    response.cookies.delete(SCOPE_COOKIE)
  }
  return response
}

/** Mark a listed account's browser, so the page draws the switch between the two views (src/shared/siteScope.ts). */
function markSwitch(request: NextRequest, response: NextResponse, listed: boolean): NextResponse {
  const has = request.cookies.has(SWITCH_COOKIE)
  if (listed && !has) {
    response.cookies.set(SWITCH_COOKIE, "1", { path: "/", sameSite: "lax", secure: request.nextUrl.protocol === "https:", maxAge: 60 * 60 * 24 * 365 })
  } else if (!listed && has) {
    response.cookies.delete(SWITCH_COOKIE)
  }
  return response
}

/**
 * Next 16 renamed middleware.ts to proxy.ts. This is the edge guard: it decides
 * who may reach a route at all. It is NOT the data boundary -- RLS is.
 *
 * PRIVATE BY DEFAULT. It used to guard a hand-kept list of address prefixes, so
 * a page outside the list was unguarded here, and moving a page to a new
 * address took it out of the guard unless somebody remembered the list. Now
 * every page is private unless `isPublicPage` (src/shared/routes.ts) says
 * otherwise, and a forgotten page fails closed. Every page that reads data also
 * checks the user itself; this remains defence in depth.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  /**
   * THE API DECISIONS USE THE DECODED PATH. The router decodes a path before it
   * picks a route, so a check on the raw one is beaten by encoding one letter:
   * `/api/tes%74/articles` skipped the production seal below and reached the
   * sandbox handler (found by the security review of Plans/site-structure.md,
   * 2026-10-15; on Vercel it answered 500, on a self-hosted build it ran).
   * Page checks stay on the raw path, where an encoded address fails closed.
   */
  let path: string
  try {
    path = decodeURIComponent(pathname)
  } catch {
    return new NextResponse(null, { status: 400 })
  }

  // An address that moved answers with a permanent redirect before anything
  // else, signed in or not, and keeps its query string: a copied time-tracker
  // start link is all query.
  const moved = legacyRedirect(pathname)
  if (moved) return NextResponse.redirect(new URL(moved + search, request.url), 308)

  // The /api/test/* routes are unauthenticated sandbox endpoints for the /test
  // pages. They read and write real data, so they must never answer in
  // production. Gated here, in one place, rather than in ten route files.
  if (path.startsWith("/api/test/")) {
    const allowed =
      process.env.NODE_ENV !== "production" || process.env.ENABLE_TEST_ROUTES === "true"
    if (!allowed) {
      return new NextResponse(null, { status: 404 })
    }
  }

  // The home page, sign-in and the lab need no session, and asking the
  // identity provider about one would cost a network call for nothing.
  // Except in the phone app, where every page needs an account (appGate);
  // there only sign-up, log in and privacy skip the check.
  const fromApp = !path.startsWith("/api/") && appGateApplies(request.headers.get("user-agent"))
  /**
   * THE LAUNCH SITE (src/shared/siteScope.ts). Tests and development see the
   * whole site; the phone app never does. A public page outside the launch
   * site goes on to the sign-in check below: a listed account may open it.
   */
  const allFull = !fromApp && everyoneSeesFull(process.env.SITE_SCOPE, request.cookies.get(SCOPE_COOKIE)?.value)
  const inScope = allFull || inLaunchScope(pathname)
  if (isPublicPage(pathname) && inScope && (!fromApp || appOpenToAll(pathname))) {
    const next = NextResponse.next()
    return allFull && !path.startsWith("/api/") ? markScope(request, next, true) : next
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  /** Every cookie Supabase wrote on this request, for the could-not-tell answer below. */
  const written: { name: string; value: string; options: Parameters<typeof response.cookies.set>[2] }[] = []
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      // A refresh answered with a server fault must not delete the session (src/db/authResilience.ts).
      global: { fetch: refreshSafeFetch(fetch) },
      cookies: {
        getAll() {
          // A session cookie that cannot be decoded reads as no session (authResilience.ts).
          return withoutUnreadableSession(request.cookies.getAll())
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value)
            response.cookies.set(name, value, options)
            written.push({ name, value, options })
          })
        },
      },
    }
  )

  /**
   * `getUser()`, NOT `getSession()`.
   *
   * This read `getSession()` and defended it as "the session token is
   * cryptographically signed". Nothing here checked that signature:
   * `getSession()` decodes the cookie and returns what it says. Supabase logs
   * a warning on every request for exactly that reason, and
   * `app/(app)/tracking/layout.tsx` went on to cite THIS function as the
   * place the verification had happened.
   *
   * `getUser()` asks the identity provider, so a tampered or expired cookie is
   * refused here rather than downstream, and the refreshed tokens land on
   * `response` through `setAll` above. The cost is one network call per
   * matched request; the routes below still call `requireAuth()` themselves,
   * so this remains defence in depth rather than the only check.
   */
  const check = await checkSignIn(supabase)
  const user = check.state === "signed-in" ? check.user : null

  /**
   * COULD NOT TELL: SAY SO, NEVER "SIGNED OUT" (src/db/authResilience.ts).
   *
   * Supabase could not be reached or did not plainly answer, so nobody is let
   * in, and nobody is told they are signed out either: a page gets a 503 that
   * tries again by itself, an API call a 503 its caller retries (the time
   * tracker stops for good on a 401, and keeps trying on a 5xx).
   *
   * THE COOKIES COME ALONG WHEN THEY HOLD A NEW SESSION. A refresh can succeed
   * and the check after it fail. The refresh used up the old refresh token, so
   * dropping the new one here would leave the browser holding a spent token,
   * and its next request would be a real sign-out. A write that only deletes
   * (supabase-js giving up on a refresh it could not read) is not passed on:
   * the old session may still be good once the server answers again.
   */
  // Only where a missing user is refused below: /api/test/* answers either way.
  const guarded = !path.startsWith("/api/") || path.startsWith("/api/timetrack/") || path.startsWith("/api/audit/")
  if (check.state === "unknown" && guarded) {
    const answer = path.startsWith("/api/")
      ? NextResponse.json({ error: "Could not reach the sign-in service. Try again shortly.", retryable: true }, { status: 503 })
      : new NextResponse(couldNotTellPage(pathname + search), {
          status: 503,
          headers: { "content-type": "text/html; charset=utf-8" },
        })
    answer.headers.set("cache-control", "no-store")
    answer.headers.set("retry-after", "10")
    if (written.some(({ value }) => value !== "")) {
      for (const { name, value, options } of written) answer.cookies.set(name, value, options)
    }
    return answer
  }

  // API routes answer with 401, never a redirect to a login page: a fetch()
  // that receives an HTML login page reports a confusing parse error instead of
  // "you are signed out". Defence in depth — every route also calls
  // requireAuth() itself. Only these API prefixes reach the proxy at all
  // (see the matcher); the rest check the user in their own handlers.
  if ((path.startsWith("/api/timetrack/") || path.startsWith("/api/audit/")) && !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 })
  }
  if (path.startsWith("/api/")) return response

  /**
   * THE PHONE APP: AN ACCOUNT FIRST (src/native/appGate.ts, his Q5). Carries
   * the cookies this request wrote: if the check above refreshed the session,
   * a redirect without them would leave the app holding a spent token, and
   * its next request would be a sign-out.
   */
  if (fromApp) {
    const to = appGate(pathname, user !== null)
    if (to) {
      const away = NextResponse.redirect(new URL(to, request.url))
      for (const { name, value, options } of written) away.cookies.set(name, value, options)
      return away
    }
  }

  /**
   * THE LAUNCH SITE: a page outside it opens only for the listed accounts
   * (src/shared/siteScope.ts), and not while one looks at the visitor's view.
   * Carries this request's cookies, as above.
   */
  const listed = !fromApp && isFullAccount(user?.id, process.env.FULL_SITE_ACCOUNTS)
  const full = allFull || listedSeesFull(listed, request.cookies.get(SCOPE_COOKIE)?.value)
  const outOfScope = scopeRedirect(pathname, { signedIn: user !== null, isPublic: isPublicPage(pathname), full })
  if (outOfScope) {
    const away = NextResponse.redirect(new URL(outOfScope, request.url))
    for (const { name, value, options } of written) away.cookies.set(name, value, options)
    return away
  }
  if (user || allFull) markScope(request, response, full)
  // Not where everyone sees the whole site: a test gives its own browser the switch.
  if (user && process.env.SITE_SCOPE !== "full") markSwitch(request, response, listed)

  if (fromApp && isPublicPage(pathname)) return response

  if (!user) {
    const redirectUrl = new URL("/auth/login", request.url)
    /**
     * Must be `next`: that is the parameter the login page reads to send the
     * user back where they were headed.
     *
     * WITH THE QUERY STRING. This was `pathname` alone, so every route in the
     * app lost it: "?step=today" on the plan, "?tab=week" on tracking. You were
     * returned to the right page and the wrong place in it, having been sent
     * away from a link somebody deliberately sent you. `search` is "" when
     * there is none, so an ordinary path is unchanged.
     */
    redirectUrl.searchParams.set("next", pathname + search)
    // Signed out: the links to the whole site go too (src/shared/siteScope.ts).
    return markSwitch(request, markScope(request, NextResponse.redirect(redirectUrl), allFull), false)
  }

  return response
}

export const config = {
  matcher: [
    // Every page. A literal, because Next reads this list at build time and
    // cannot evaluate an import. Excluded: the API (its handlers check the
    // user themselves, and a getUser() per call would add a network call to
    // each), everything Next serves for itself (`/_next/`, and `__nextjs` in
    // development), and the files in public/ by their extension, plus /sw.js
    // and /manifest.webmanifest. By extension and not "anything with a dot":
    // that rule let `/tracking/session/a.b` past the guard, which is how
    // "private by default" quietly stops being true. Still not total: a page
    // address ending in one of these extensions (`/tracking/session/x.json`)
    // skips this guard, so every page keeps its own check of the user. A flat
    // list, because the matcher's path syntax refuses nested groups.
    "/((?!api/|_next/|__nextjs|.*\\.jpg$|.*\\.jpeg$|.*\\.png$|.*\\.gif$|.*\\.webp$|.*\\.svg$|.*\\.ico$|.*\\.mp4$|.*\\.pkl$|.*\\.json$|.*\\.js$|.*\\.css$|.*\\.map$|.*\\.txt$|.*\\.xml$|.*\\.webmanifest$).*)",
    "/api/test/:path*",
    "/api/timetrack/:path*",
    // The audit's "Same as before" and "Mute 1 h" post from the notification
    // with no page open, so their session is refreshed here like Time's Stop.
    "/api/audit/:path*",
  ],
}
