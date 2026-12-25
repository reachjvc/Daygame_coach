/**
 * NEXT READS `globalThis.AsyncLocalStorage` ONCE, WHEN ITS MODULES FIRST LOAD.
 *
 * The real server sets it before anything else (next/dist/server/
 * node-environment-baseline). Without it Next keeps a fake that throws
 * "Invariant: AsyncLocalStorage accessed in runtime where it is not available".
 * Test files share a worker (`isolate: false`), so which file loaded Next first
 * decided whether paging.test.ts and ciWorkflows.test.ts failed (2026-12-25).
 */
import { AsyncLocalStorage } from "node:async_hooks"

Object.assign(globalThis, { AsyncLocalStorage })
