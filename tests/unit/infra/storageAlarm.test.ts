// @vitest-environment node
/**
 * THE DAILY SIZE ALARM'S ANSWER: /api/healthz/storage.
 *
 * The alarm job opens an issue on anything but 200, so 200 must mean "room
 * left" and nothing else, a failed question must not read as fine, and the
 * public route must not let anyone hammer the database through it.
 */
import { afterEach, describe, expect, it, vi } from "vitest"

import { forgetWelcomeEmailState, welcomeEmailState } from "@/src/db/welcomeEmailRepo"
import { STORAGE_CACHE_MS, forgetStorageState, storageState } from "@/src/db/storageRepo"

vi.mock("@/src/db/server", () => ({ createAdminSupabaseClient: () => ({}) }))

afterEach(() => {
  forgetStorageState()
  forgetWelcomeEmailState()
})

describe("storageState", () => {
  it("says ok when the database has room", async () => {
    expect(await storageState(async () => false, 0)).toBe("ok")
  })

  it("says attention when the database is filling", async () => {
    expect(await storageState(async () => true, 0)).toBe("attention")
  })

  it("says unknown, not ok, when the question fails", async () => {
    expect(await storageState(async () => { throw new Error("down") }, 0)).toBe("unknown")
  })

  it("asks the database at most once per kept period", async () => {
    const ask = vi.fn(async () => false)
    await storageState(ask, 0)
    await storageState(ask, STORAGE_CACHE_MS - 1)
    expect(ask).toHaveBeenCalledTimes(1)
    await storageState(ask, STORAGE_CACHE_MS)
    expect(ask).toHaveBeenCalledTimes(2)
  })
})

describe("GET /api/healthz/storage", () => {
  it("answers 200 only for ok, and 503 otherwise", async () => {
    const { GET } = await import("@/app/api/healthz/storage/route")
    await storageState(async () => false, Date.now())
    await welcomeEmailState(async () => false, Date.now())
    expect((await GET()).status).toBe(200)
    forgetStorageState()
    await storageState(async () => true, Date.now())
    const res = await GET()
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ storage: "attention", welcomeEmail: "ok" })
  })

  it("answers 503 when somebody still waits for the welcome email", async () => {
    const { GET } = await import("@/app/api/healthz/storage/route")
    await storageState(async () => false, Date.now())
    await welcomeEmailState(async () => true, Date.now())
    const res = await GET()
    expect(res.status).toBe(503)
    expect(await res.json()).toEqual({ storage: "ok", welcomeEmail: "late" })
  })

  it("says unknown, not ok, when the welcome email question fails", async () => {
    expect(await welcomeEmailState(async () => { throw new Error("down") }, 0)).toBe("unknown")
  })
})
