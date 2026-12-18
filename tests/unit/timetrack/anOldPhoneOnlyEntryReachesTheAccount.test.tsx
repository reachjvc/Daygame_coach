// @vitest-environment jsdom
/**
 * AN ENTRY KEPT ONLY ON A PHONE FROM BEFORE THE ACCOUNT MARK DOES NOT LOOK SAVED WHEN IT IS NOT.
 *
 * Time Log QA u5-r2-07: an old phone copy (no account mark) opened by an account that already
 * had its own workspace showed every old entry, said "Saved to your account", and the account
 * held none of them.
 */

import { act, cleanup } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest"

import { STORAGE_KEY } from "@/src/timetrack/config"
import { stateToRows } from "@/src/timetrack/timetrackMapperService"

import { renderDevice, wait } from "./deviceHarness"
import { fakeAccount } from "./fakeAccount"
import { baseState, entry } from "./helpers"

const USER = "user-1"

beforeEach(() => {
  window.localStorage.clear()
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-08-10T12:00:00.000Z"))
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  window.localStorage.clear()
})

const ghosts = () =>
  baseState({
    workspace: { ...baseState().workspace, id: "old-ws" },
    entries: ["a", "b", "c"].map((n, i) => entry(`ghost-${n}`, "2026-08-08", `0${8 + i}:00`, `0${8 + i}:30`, { description: `GHOST ${n}` })),
  })

function accountWithOneEntry() {
  const accountState = baseState({ entries: [entry("acc", "2026-08-09", "09:00", "10:00", { description: "On the account" })] })
  const account = fakeAccount(stateToRows(accountState, USER), { userId: USER })
  vi.stubGlobal("fetch", vi.fn(account.fetch))
  return { account, accountState }
}

describe("an old phone copy with no account mark, opened by an account that has data", () => {
  test("offers to upload the entries only the phone holds", async () => {
    accountWithOneEntry()
    const old = ghosts()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(old))
    const device = renderDevice(old, { account: USER })
    await wait(5_000)

    expect(device.sync().importOffer?.items.map((i) => i.description).sort()).toEqual(["GHOST a", "GHOST b", "GHOST c"])
  })

  test("uploads them when the offer is accepted", async () => {
    const { account } = accountWithOneEntry()
    const old = ghosts()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(old))
    const device = renderDevice(old, { account: USER })
    await wait(5_000)
    act(() => device.sync().acceptImport(["ghost-a", "ghost-b", "ghost-c"]))
    await wait(5_000)

    expect(["ghost-a", "ghost-b", "ghost-c"].filter((id) => account.entry(id))).toHaveLength(3)
  })

  test("Upload all sends only what the account lacks, not its own entries again", async () => {
    const { account } = accountWithOneEntry()
    const old = ghosts()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(old))
    const device = renderDevice(old, { account: USER })
    await wait(5_000)
    const sentBefore = account.posts.length
    act(() => device.sync().acceptImport(undefined))
    await wait(5_000)

    const sent = account.posts.slice(sentBefore).flatMap((post) => (post.body.rows?.timetrack_entries ?? []).map((row) => String(row.id)))
    expect(sent.sort()).toEqual(["ghost-a", "ghost-b", "ghost-c"])
  })

  test("sends nothing when the offer is declined", async () => {
    const { account } = accountWithOneEntry()
    const old = ghosts()
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(old))
    const device = renderDevice(old, { account: USER })
    await wait(5_000)
    act(() => device.sync().declineImport())
    await wait(5_000)

    expect(["ghost-a", "ghost-b", "ghost-c"].filter((id) => account.entry(id))).toHaveLength(0)
  })
})

describe("a phone that is in step with its account", () => {
  test("is offered nothing", async () => {
    const { accountState } = accountWithOneEntry()
    const device = renderDevice(accountState, { account: USER })
    await wait(5_000)

    expect(device.sync().importOffer).toBeNull()
  })
})
