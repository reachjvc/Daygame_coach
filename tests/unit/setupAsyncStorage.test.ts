import { expect, it } from "vitest"
import { workAsyncStorage } from "next/dist/server/app-render/work-async-storage.external"

/**
 * Next reads `globalThis.AsyncLocalStorage` once, when its storages are first imported, and keeps a stand-in that
 * throws if it is missing. Files share a worker (vitest.config.ts), so without tests/setup.ts providing it, whichever
 * file imported Next first decided whether later files in that worker failed.
 */
it("Next's request storage works in a test that imports nothing else of Next", () => {
  const store = {} as Parameters<typeof workAsyncStorage.run>[0]
  expect(workAsyncStorage.run(store, () => workAsyncStorage.getStore())).toBe(store)
})
