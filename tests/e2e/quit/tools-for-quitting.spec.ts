/**
 * TOOLS FOR QUITTING: ONE PAGE AT /quit, ITS ANSWERS SAVED AS YOU GO.
 *
 * His asks: the quit flow is called "Tools for quitting" and "the old tools
 * should not work" (2026-12-16); "change the URL, delete the old URL, ... save
 * immediately for the user, and on signup save for the account" (2026-12-17).
 * `/quit` serves `public/quit-tool.html` (next.config.mjs rewrites); every old
 * quit address answers "not found". `public/quit-save.js` sends the page's
 * answers (its `qf*` storage keys) to `/api/quit/answers`.
 *
 * The save tests write a key of their own (`qfe2e`) the way the page writes
 * its answers, so they check the saving and not the flow's screens.
 */
import type { Browser, BrowserContext, Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, signIn } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

test("@phone /quit opens Tools for quitting", async ({ page }) => {
  const res = await page.goto("/quit")
  expect(res?.status()).toBe(200)
  await expect(page).toHaveTitle(/^Tools for quitting/)
})

// His note (2026-12-17): "i dont get why the yellow button is there". The page is built from the review
// prototype; its "look here" list of choices is a review part and must stay hidden for visitors.
test("@phone /quit shows visitors no review list of choices", async ({ page }) => {
  await page.goto("/quit")
  await expect(page.getByRole("heading", { name: "What do you want to quit?" })).toBeVisible()
  await expect(page.getByTestId("look-here")).toBeHidden()
})

const OLD = ["/quit/nicotine", "/quit/nicotine/beliefs", "/quit/lab", "/quit/coaching", "/quit/weed"]

for (const old of OLD) {
  test(`@phone old address ${old} is not found`, async ({ page }) => {
    const res = await page.goto(old)
    expect(res?.status()).toBe(404)
  })
}

/** Write an answer the way the page does, and wait until the server has it. */
async function answerAndWaitForSave(page: Page, value: string): Promise<void> {
  const saved = page.waitForResponse(
    (r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "PUT" && r.ok(),
  )
  await page.evaluate((v) => localStorage.setItem("qfe2e", v), value)
  await saved
}

/** The answer this page holds, once its saved copy has been read (it may reload once to show it). */
async function answerOn(page: Page): Promise<string | null> {
  return page.evaluate(() => localStorage.getItem("qfe2e")).catch(() => null)
}

/** A fresh browser with nothing in its storage, optionally carrying some cookies or signed in. */
async function freshPage(browser: Browser, cookies: Awaited<ReturnType<BrowserContext["cookies"]>> = []): Promise<Page> {
  const context = await browser.newContext({ storageState: { cookies, origins: [] }, viewport: { width: 390, height: 844 } })
  return context.newPage()
}

test("@phone without an account, an answer is saved and comes back in a browser that lost it", async ({ page, browser }) => {
  await page.goto("/quit")
  await answerAndWaitForSave(page, "saved-as-visitor")

  // Same visitor cookie, empty storage: what a browser that cleared its storage sees.
  const again = await freshPage(browser, await page.context().cookies())
  await again.goto("/quit")
  await expect.poll(() => answerOn(again)).toBe("saved-as-visitor")
})

test("@phone answers given before logging in move into the account", async ({ page, browser, throwawayAccount }) => {
  await page.goto("/quit")
  await answerAndWaitForSave(page, "moved-into-account")

  await signIn(page, throwawayAccount)
  const read = page.waitForResponse((r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "GET" && r.ok())
  await page.goto("/quit")
  await read
  // The server moved the visitor's answers and dropped the visitor cookie.
  expect((await page.context().cookies()).map((c) => c.name)).not.toContain("quit_visitor")

  // Another device: signed in to the same account, nothing in its storage.
  const other = await freshPage(browser)
  await signIn(other, throwawayAccount)
  await other.goto("/quit")
  await expect.poll(() => answerOn(other)).toBe("moved-into-account")
})

// His note (2026-12-18): the "In your own words" screen "and beyond" showed only its header. "Start over" built a
// fresh answer set without the own-words list, so the screen broke on it. Start over, then open that screen.
test("@phone after Start over, the own-words screen still shows its box", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const again = page.getByRole("button", { name: "Start over" })
  await again.click()
  await again.click()
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  // The page's own screen list (part of its hidden review panel) opens the screen directly.
  await page.evaluate(() => {
    const go = [...document.querySelectorAll<HTMLButtonElement>(".map button")].find((b) => b.innerText.trim() === "Own words")
    go?.click()
  })
  await expect(page.getByTestId("own8-input")).toBeVisible()
})

// His note (2026-12-18) on the map of tools: drop the big "Not nicotine? Change what you're quitting" button, "we need
// to find another solution to changing it". A small "Change" link next to the title takes the user back to the start.
test("@phone the map's Change link goes back to choosing what to quit", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  // The warrior walks between screens and Next waits for him, so each step taps Next until the next screen is there.
  const nextUntil = async (shown: ReturnType<Page["locator"]>) =>
    expect(async () => {
      if (await shown.isVisible()) return
      await app.getByRole("button", { name: /^Next/ }).click({ timeout: 5000 })
      await expect(shown).toBeVisible({ timeout: 3000 })
    }).toPass({ timeout: 30000 })
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await app.locator(".tile", { hasText: "Cigarettes" }).click()
  await nextUntil(app.getByRole("button", { name: "It is affecting my health" }))
  await app.getByRole("button", { name: "It is affecting my health" }).click()
  await nextUntil(app.getByRole("heading", { name: "What do you spend on it?" }))
  const tools = app.getByRole("button", { name: "See your tools" })
  await nextUntil(tools)
  const change = app.getByRole("button", { name: "Change what you're quitting" })
  await expect(async () => {
    if (await change.isVisible()) return
    await tools.click({ timeout: 5000 })
    await expect(change).toBeVisible({ timeout: 3000 })
  }).toPass({ timeout: 30000 })
  await change.click()
  await expect(app.getByRole("heading", { name: "What do you want to quit?" })).toBeVisible()
})

// His note (2026-12-18, round 4 page) on "How much, and what does it cost?": "just have them input a price, with the
// toggles for days and week remaining". One box per product: what he spends, a day or a week; no count x price.
test("@phone the cost question takes one spend, a day or a week, and the big number follows it", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  const nextUntil = async (shown: ReturnType<Page["locator"]>) =>
    expect(async () => {
      if (await shown.isVisible()) return
      await app.getByRole("button", { name: /^Next/ }).click({ timeout: 5000 })
      await expect(shown).toBeVisible({ timeout: 3000 })
    }).toPass({ timeout: 30000 })
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await app.locator(".tile", { hasText: "Cigarettes" }).click()
  await nextUntil(app.getByRole("heading", { name: "What do you spend on it?" }))
  const spend = app.getByRole("textbox", { name: "What you spend on cigarettes" })
  await expect(spend).not.toHaveValue("")
  await expect(app.getByText(/Price for one/)).toHaveCount(0)
  await spend.fill("70")
  await app.getByRole("button", { name: "a week" }).click()
  await nextUntil(app.getByText("$3,650", { exact: true }).first())
})

// His note (2026-12-18, round 1 page) on the start screen: "i dont like the empty space at the bottom". His pick: the
// scene grows into it. On a phone the start screen fills the whole screen.
test("@phone the start screen leaves no empty space at the bottom", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await expect(page.locator("#app .tile", { hasText: "Nicotine" })).toBeVisible()
  // Before his pick the choices ended about 190px above the bottom of a 390x844 phone; now the scene takes that space.
  const gap = await page.evaluate(() => window.innerHeight - document.querySelector("#app .grid")!.getBoundingClientRect().bottom)
  expect(gap).toBeLessThan(60)
})

// Audit of every screen per user type (2026-12-18): "Craving now?" showed visitors a button meant only for review
// pages ("Skip to the 10-minute mark (review only)"). It stays hidden on the live page.
test("@phone Craving now shows visitors no review-only button", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  // The page's own screen list (part of its hidden review panel) opens the screen directly.
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sos"]')?.click())
  await expect(page.getByRole("heading", { name: "Craving now?" })).toBeVisible()
  await expect(page.getByRole("button", { name: /review only/ })).toBeHidden()
})

// Same audit: someone quitting weed was offered nicotine patches and gum as something that "helped" on past tries.
// Nicotine aids are only offered to people quitting nicotine.
test("@phone a weed user's past tries offer no nicotine patches or gum", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Weed" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="tries"]')?.click())
  await expect(app.getByText("What helped, even for a while?").first()).toBeVisible()
  await expect(app.getByRole("button", { name: "Kept busy" }).first()).toBeVisible()
  await expect(app.getByRole("button", { name: "Patches, nicotine gum or lozenges" })).toHaveCount(0)
})

// Same audit: "What you'll feel" listed nicotine withdrawal for everyone and no warning for drinkers. Alcohol users see
// his line (fit2-withdraw-alcohol) at the top: stopping heavy daily drinking can be dangerous without a doctor.
test("@phone an alcohol user's What you'll feel opens with the doctor line", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Alcohol" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="feel"]')?.click())
  await expect(app.getByRole("heading", { name: "What you'll feel, and when" })).toBeVisible()
  await expect(app.getByText("Heavy daily drinkers: see a doctor before you stop.")).toBeVisible()
})

// Same audit (a fresh check of the review page): before any tile is picked, Craving now showed an empty grey bar where
// the picked tile's help appears. Nothing shows there until a tile is picked.
test("@phone Craving now shows no empty box before a tile is picked", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sos"]')?.click())
  await expect(page.getByRole("heading", { name: "Craving now?" })).toBeVisible()
  await expect(page.locator("#app .shelf + .box")).toBeHidden()
})

// His note (2026-12-18, round 5 page) on the spend box: "drop the tapping". He types the amount; no − and + buttons.
test("@phone the spend box is typed into, with no − and + buttons", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="qamt"]')?.click())
  await expect(app.getByRole("textbox", { name: "What you spend on cigarettes" })).toBeVisible()
  await expect(app.getByRole("button", { name: "Less" })).toHaveCount(0)
  await expect(app.getByRole("button", { name: "More" })).toHaveCount(0)
})

// The page ignores a tap in the first moment a screen shows (so a double tap cannot skip it): tap until the map is there.
const backToMap = async (page: Page) =>
  expect(async () => {
    const bag = page.getByRole("button", { name: "Open your bag" })
    if (await bag.isVisible()) return
    await page.locator("#app").getByRole("button", { name: "Back to the menu" }).click({ timeout: 5000 })
    await expect(bag).toBeVisible({ timeout: 3000 })
  }).toPass({ timeout: 30000 })

// His 👍 (2026-12-18, round 5 page) on the chest and the bag: after the last belief screen he is back on the map and
// the book is in his bag, top right, where the journal icon was.
test("@phone after the last belief screen the book is in the bag", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="own8"]')?.click())
  await expect(page.getByTestId("own8-input")).toBeVisible()
  await backToMap(page)
  await page.getByRole("button", { name: "Open your bag" }).click()
  await expect(page.getByRole("dialog", { name: "Your bag" })).toBeVisible()
  await expect(page.getByTestId("read-book")).toBeVisible()
})

// His 👍 (2026-12-18, round 5 page) on the book's tabs: Answers, Why beliefs matter, Thinking traps.
test("@phone the book opens from the bag with three tabs", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="own8"]')?.click())
  await backToMap(page)
  await page.getByRole("button", { name: "Open your bag" }).click()
  await page.getByTestId("read-book").click()
  const book = page.getByRole("dialog", { name: "Your book" })
  await expect(book.getByRole("tab")).toHaveText(["Answers", "Why beliefs matter", "Thinking traps"])
  await book.getByRole("tab", { name: "Thinking traps" }).click()
  await expect(book.getByText("All or nothing")).toBeVisible()
})

// His 👍 and note (2026-12-18, round 5 page) on "Have you tried to stop before?": "not tried, tried once, tried 2-5
// times, tried 5-10 times, tried 10+ times".
test("@phone tried before offers his five answers", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="tried"]')?.click())
  await expect(app.getByRole("heading", { name: "Have you tried to stop before?" })).toBeVisible()
  for (const a of ["Not tried", "Tried once", "Tried 2-5 times", "Tried 5-10 times", "Tried 10+ times"])
    await expect(app.getByRole("button", { name: a, exact: true })).toBeVisible()
})
