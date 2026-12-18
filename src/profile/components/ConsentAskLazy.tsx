"use client"

import dynamic from "next/dynamic"

/**
 * ConsentAsk, fetched only when it is shown. ConsentGate sits in the layout of
 * every signed-in page, and a client component a server component imports is
 * sent with every page of that layout, shown or not (next/dynamic from a server
 * component does not split it: node_modules/next/dist/docs/01-app/02-guides/lazy-loading.md).
 * Through this client wrapper the ask, and the log-out button it carries, cost
 * nothing on the pages of accounts that already said yes. The role-model
 * library's 300 KB first-screen test (tests/e2e/role-models.spec.ts) guards it.
 */
export const ConsentAskLazy = dynamic(() => import("./ConsentAsk").then((m) => m.ConsentAsk))
