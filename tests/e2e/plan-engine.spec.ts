import { test, expect as baseExpect } from "./fixtures/test"
import type { Page, Route } from "@playwright/test"
import { Client } from "pg"
import { ROUTES } from "@/src/shared/routes"
import { stackAdmin, testStackEnv } from "./fixtures/stack"

/**
 * THE SAVE ENGINE UNDER /plan/new (Plans/plan-in-steps.md, Phase 5.3), through the real pages on the copy space.
 *
 *   (a) two tabs of one account editing different parts: both land;
 *   (b) offline, then online: the outbox is sent, and was on disk while offline;
 *   (c) a lost reply (the account applies the save, the page never hears): not a false conflict, applied once;
 *   (d) a hard close during a save: the edit is kept and sent on the next open.
 */

const expect = baseExpect.configure({ timeout: 45_000 })
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test.describe.configure({ mode: "serial" })

const BASE = `${ROUTES.planNew}/first`
const NAV = 120_000
const PLAN_API = /\/api\/life-plan\?/

async function giveCopySpace(ownerId: string): Promise<void> {
  const { error } = await stackAdmin().from("plan_sandboxes").upsert({ owner_id: ownerId }, { onConflict: "owner_id", ignoreDuplicates: true })
  if (error) throw new Error(`could not give the account a copy space: ${error.message}`)
}

async function db<T>(run: (c: Client) => Promise<T>): Promise<T> {
  const c = new Client({ connectionString: testStackEnv().DB_URL })
  await c.connect()
  try {
    return await run(c)
  } finally {
    await c.end()
  }
}

/** What the copy space's account holds. */
async function copy(ownerId: string) {
  return db(async (c) => {
    const who = (await c.query(`select sandbox_user_id as id from public.plan_sandboxes where owner_id = $1`, [ownerId])).rows[0]?.id as string | null
    if (!who) return { areas: [] as string[], star: "", revision: 0, applied: 0 }
    const areas = (await c.query(`select a.label from public.life_plan_areas a where a.user_id = $1 and a.archived_at is null`, [who])).rows.map((r) => r.label as string)
    const star = (await c.query(`select text from public.life_plan_north_stars where user_id = $1 order by id limit 1`, [who])).rows[0]?.text as string | undefined
    const plan = (await c.query(`select revision from public.life_plans where user_id = $1`, [who])).rows[0]
    const applied = Number((await c.query(`select count(*) n from public.life_plan_applied_changes where user_id = $1`, [who])).rows[0].n)
    return { areas, star: star ?? "", revision: (plan?.revision as number | undefined) ?? 0, applied }
  })
}

const tid = (page: Page, id: string) => page.getByTestId(id)
const status = (page: Page) => page.getByTestId("save-status")

async function openPicture(page: Page) {
  await page.goto(`${BASE}/direction/picture`, { timeout: NAV })
  await expect(tid(page, "direction-picture")).toBeVisible({ timeout: NAV })
}
async function openAreas(page: Page) {
  await page.goto(`${BASE}/areas/pick`, { timeout: NAV })
  await expect(tid(page, "areas-pick")).toBeVisible({ timeout: NAV })
}
async function writePicture(page: Page, text: string) {
  await tid(page, "picture-text").fill(text)
  await tid(page, "next").click()
}
async function addArea(page: Page, name: string) {
  await tid(page, "area-own").fill(name)
  await tid(page, "area-own-add").click()
}
/** A first edit, so the copy space has a plan row and every later save is a change on it. */
async function warm(page: Page, ownerId: string) {
  const reset = await page.request.post("/api/plan-sandbox/reset")
  expect(reset.status()).toBe(200)
  await openPicture(page)
  await writePicture(page, "A first picture")
  await expect(status(page)).toHaveAttribute("data-state", "saved")
  await expect.poll(async () => (await copy(ownerId)).star).toBe("A first picture")
}
/** The outbox records of the account, read from the browser's own storage. */
async function outbox(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const open = indexedDB.open("dg-plan-outbox", 1)
        open.onerror = () => resolve(-1)
        open.onupgradeneeded = () => resolve(0)
        open.onsuccess = () => {
          const db = open.result
          if (!db.objectStoreNames.contains("records")) return resolve(0)
          const all = db.transaction("records").objectStore("records").getAll()
          all.onsuccess = () => resolve((all.result as Array<{ queue: unknown[]; deferred: unknown }>).reduce((n, r) => n + r.queue.length + (r.deferred ? 1 : 0), 0))
          all.onerror = () => resolve(-1)
        }
      }),
  )
}

test.describe("the save engine on the new version of the plan", () => {
  test.beforeEach(async ({ account }) => {
    await giveCopySpace(account.id)
  })

  test("two tabs editing different parts both land", async ({ page, account }) => {
    test.setTimeout(300_000)
    await warm(page, account.id)
    const other = await page.context().newPage()
    await openAreas(other)
    await openPicture(page)

    // Tab one saves the north star; tab two, opened before that, adds an area.
    await writePicture(page, "From tab one")
    await expect(status(page)).toHaveAttribute("data-state", "saved")
    await addArea(other, "Music")
    await expect(status(other)).toHaveAttribute("data-state", "saved")

    await expect.poll(async () => (await copy(account.id)).star).toBe("From tab one")
    await expect.poll(async () => (await copy(account.id)).areas).toContain("Music")
    // Nothing was thrown away on either side, and neither tab was left asking.
    await expect(other.getByTestId("save-status")).toHaveAttribute("data-state", "saved")
    await other.reload()
    await expect(tid(other, "areas-pick")).toBeVisible({ timeout: NAV })
    await expect(other.getByText("Music").first()).toBeVisible()
    await other.close()
  })

  test("offline, then online: what was typed is on the phone meanwhile, and is sent when the network returns", async ({ page, account, context }) => {
    test.setTimeout(300_000)
    await warm(page, account.id)
    await openAreas(page)
    const before = await copy(account.id)

    await context.setOffline(true)
    await addArea(page, "Written offline")
    await expect(status(page)).toHaveAttribute("data-state", "failed")
    expect(await outbox(page)).toBeGreaterThanOrEqual(1)
    expect((await copy(account.id)).areas).not.toContain("Written offline")
    // The screen still shows what was typed.
    await expect(page.getByText("Written offline").first()).toBeVisible()

    await context.setOffline(false)
    await expect(status(page)).toHaveAttribute("data-state", "saved")
    await expect.poll(async () => (await copy(account.id)).areas).toContain("Written offline")
    expect(await outbox(page)).toBe(0)
    expect((await copy(account.id)).revision).toBe(before.revision + 1)
  })

  test("a lost reply is not a conflict: the save was applied, the page never heard, and the retry lands once", async ({ page, account }) => {
    test.setTimeout(300_000)
    await warm(page, account.id)
    await openAreas(page)
    const before = await copy(account.id)

    let lost = 0
    await page.route(PLAN_API, async (route: Route) => {
      if (route.request().method() !== "PATCH" || lost > 0) return route.continue()
      lost += 1
      await route.fetch() // the account applies it...
      await route.abort("failed") // ...and the reply never arrives
    })
    await addArea(page, "Lands once")
    await expect.poll(async () => (await copy(account.id)).areas).toContain("Lands once")
    await expect(status(page)).toHaveAttribute("data-state", "saved", { timeout: 90_000 })
    const after = await copy(account.id)
    expect(lost).toBe(1)
    expect(after.revision).toBe(before.revision + 1)
    expect(after.areas.filter((a) => a === "Lands once")).toHaveLength(1)
    expect(after.applied).toBe(before.applied + 1)
    // No "changed somewhere else" on the page.
    await expect(page.getByText(/also changed somewhere else/i)).toHaveCount(0)
    await page.unroute(PLAN_API)
  })

  test("a hard close during a save keeps the edit, and the next open sends it", async ({ page, account, context }) => {
    test.setTimeout(300_000)
    await warm(page, account.id)
    await openAreas(page)
    const before = await copy(account.id)

    let seen: () => void = () => {}
    const reached = new Promise<void>((r) => (seen = r))
    await page.route(PLAN_API, async (route: Route) => {
      if (route.request().method() !== "PATCH") return route.continue()
      seen() // the save is on its way and is never answered
      await new Promise(() => {})
    })
    await addArea(page, "Closed mid save")
    await reached
    expect((await copy(account.id)).areas).not.toContain("Closed mid save")
    // The request cannot be delivered from here on, so only the outbox can carry the edit to the next open.
    await context.setOffline(true)
    await page.close()
    await context.setOffline(false)
    expect((await copy(account.id)).areas).not.toContain("Closed mid save")

    const again = await context.newPage()
    await openAreas(again)
    await expect(again.getByText("Closed mid save").first()).toBeVisible()
    await expect(status(again)).toHaveAttribute("data-state", "saved")
    await expect.poll(async () => (await copy(account.id)).areas).toContain("Closed mid save")
    expect((await copy(account.id)).revision).toBe(before.revision + 1)
    expect(await outbox(again)).toBe(0)
    // Once, and a further open finds nothing waiting.
    await again.reload()
    await expect(status(again)).toHaveAttribute("data-state", "saved")
    expect(await outbox(again)).toBe(0)
    const after = await copy(account.id)
    expect(after.areas.filter((a) => a === "Closed mid save")).toHaveLength(1)
    expect(after.revision).toBe(before.revision + 1)
  })
})
