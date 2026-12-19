"use client"

import { lazy, Suspense } from "react"

/**
 * ConsentAsk, fetched only when it is shown. ConsentGate sits in the layout of
 * every signed-in page, and a client component a server component imports is
 * sent with every page of that layout, shown or not (next/dynamic from a server
 * component does not split it: node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md).
 * Through this client wrapper the ask, and the log-out button it carries, cost
 * nothing on the pages of accounts that already said yes. The role-model
 * library's 300 KB first-screen test (tests/e2e/role-models.spec.ts) guards it.
 *
 * React.lazy, not next/dynamic: nothing else outside the test pages uses
 * next/dynamic, so its loader (about 1 KB) would be sent with every signed-in
 * page only for this wrapper, and that alone took the role-model library past
 * its 300 KB line (2026-12-19). React is on every page already.
 */
const ConsentAsk = lazy(() => import("./ConsentAsk").then((m) => ({ default: m.ConsentAsk })))

export function ConsentAskLazy() {
  return (
    <Suspense fallback={null}>
      <ConsentAsk />
    </Suspense>
  )
}
