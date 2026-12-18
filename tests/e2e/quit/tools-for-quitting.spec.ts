/**
 * TOOLS FOR QUITTING: ONE PAGE AT /quit, ITS ANSWERS SAVED ONLY WHEN ASKED.
 *
 * His asks: the quit flow is called "Tools for quitting" and "the old tools
 * should not work" (2026-12-16); "a user should see a button, that will have
 * them make an account and then save the data, and we shouldnt save it unless
 * they want" (2026-12-17; Plans/save-with-consent.md). `/quit` serves
 * `public/quit-tool.html` (next.config.mjs rewrites); every old quit address
 * answers "not found". `public/quit-save.js` keeps the page's answers (its
 * `qf*` storage keys) in the tab, on the phone, or on the account.
 *
 * The save tests write a key of their own (`qfe2e`) the way the page writes
 * its answers, so they check the keeping and saving, not the flow's screens.
 */
import type { Browser, Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, signIn } from "../fixtures/test"
import { emailedAuthLink, freshAddress, openEmailedLink, strongPassword } from "../helpers/authEmail"
import { fillSecret } from "../helpers/secret"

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

/** Write an answer the way the page does. */
async function answer(page: Page, value: string): Promise<void> {
  await page.evaluate((v) => localStorage.setItem("qfe2e", v), value)
}

/** The answer this page holds, once its saved copy has been read (it may reload once to show it). */
async function answerOn(page: Page): Promise<string | null> {
  return page.evaluate(() => localStorage.getItem("qfe2e")).catch(() => null)
}

/** A fresh browser with nothing in its storage (another phone). */
async function otherPhone(browser: Browser): Promise<Page> {
  const context = await browser.newContext({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })
  return context.newPage()
}

/** Every write to the answers route this page makes, from now on. */
function savesFrom(page: Page): string[] {
  const seen: string[] = []
  page.on("request", (r) => {
    if (r.url().includes("/api/quit/") && r.method() !== "GET") seen.push(`${r.method()} ${new URL(r.url()).pathname}`)
  })
  return seen
}

async function openSaveSheet(page: Page) {
  await page.getByTestId("save-button").click()
  return page.getByTestId("save-sheet")
}

test("@phone before any choice, an answer stays in this tab: not sent, not on the phone", async ({ page }) => {
  const saves = savesFrom(page)
  await page.goto("/quit")
  await expect(page.getByTestId("save-button")).toHaveText("Save")
  await answer(page, "tab-only")
  await page.reload()
  expect(await answerOn(page)).toBe("tab-only")

  const newTab = await page.context().newPage()
  await newTab.goto("/quit")
  expect(await answerOn(newTab)).toBeNull()
  expect(saves).toEqual([])
})

test("@phone keep on this phone: the answer is there in a new tab, and nothing is sent", async ({ page }) => {
  const saves = savesFrom(page)
  await page.goto("/quit")
  await answer(page, "on-this-phone")
  const sheet = await openSaveSheet(page)
  await sheet.getByRole("button", { name: /Keep on this phone only/ }).click()
  await expect(page.getByTestId("save-button")).toHaveText("On this phone")

  const newTab = await page.context().newPage()
  await newTab.goto("/quit")
  expect(await answerOn(newTab)).toBe("on-this-phone")
  expect(saves).toEqual([])
})

test("@phone the account button stays off until the box is ticked", async ({ page }) => {
  await page.goto("/quit")
  const sheet = await openSaveSheet(page)
  await sheet.getByRole("button", { name: /Make a free account/ }).click()
  const go = sheet.getByRole("button", { name: "Create free account and save" })
  await expect(go).toBeDisabled()
  await sheet.getByTestId("save-agree").check()
  await expect(go).toBeEnabled()
})

test("@phone a sign-up from the sheet keeps the answers; the email link works in another browser", async ({ page, browser }) => {
  test.slow() // a sign-up, an email and a log-in
  const email = freshAddress("quit-sheet")
  const password = strongPassword()
  await page.goto("/quit")
  await answer(page, "kept-at-sign-up")
  const sheet = await openSaveSheet(page)
  await sheet.getByRole("button", { name: /Make a free account/ }).click()
  await sheet.getByLabel("Email").fill(email)
  await fillSecret(sheet.getByLabel("Password"), password)
  await sheet.getByTestId("save-agree").check()
  await sheet.getByRole("button", { name: "Create free account and save" }).click()
  await expect(sheet.getByRole("heading", { name: "One tap left" })).toBeVisible({ timeout: 15000 })

  // People often tap the email link in another browser or the mail app, where
  // this tab's answers are out of reach. The link signs that browser in, and
  // the answers come from the account (his note, 2026-12-18).
  const mailApp = await otherPhone(browser)
  expect(await openEmailedLink(mailApp, await emailedAuthLink(email, "signup"))).toBe("/quit")
  await expect.poll(() => answerOn(mailApp)).toBe("kept-at-sign-up")
  await expect(mailApp.getByTestId("save-button")).toHaveText("Saved")
})

test("@phone signed in without the quit yes: nothing is sent until the box is ticked, then the answer saves", async ({ page, browser, accountWithoutYes }) => {
  await signIn(page, accountWithoutYes)
  const saves = savesFrom(page)
  await page.clock.install()
  const read = page.waitForResponse((r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "GET")
  await page.goto("/quit")
  await read
  await answer(page, "after-the-tick")
  await page.clock.runFor(5000) // runs every waiting timer now: a save would have gone out
  await page.evaluate(() => 0)
  expect(saves).toEqual([])

  const sheet = await openSaveSheet(page)
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "PUT" && r.ok())
  await sheet.getByTestId("save-agree").check()
  await sheet.getByRole("button", { name: "Save", exact: true }).click()
  await saved
  await expect(page.getByTestId("save-button")).toHaveText("Saved")

  const other = await otherPhone(browser)
  await signIn(other, accountWithoutYes)
  await other.goto("/quit")
  await expect.poll(() => answerOn(other)).toBe("after-the-tick")
})

test("@phone an account that said yes at sign-up saves without asking again", async ({ page, throwawayAccount }) => {
  await signIn(page, throwawayAccount)
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "PUT" && r.ok())
  await page.goto("/quit")
  await answer(page, "said-yes-at-sign-up")
  await saved
  await expect(page.getByTestId("save-button")).toHaveText("Saved")
})

test("@phone deleting the saved answers erases them: another phone gets nothing", async ({ page, browser, throwawayAccount }) => {
  await signIn(page, throwawayAccount)
  const saved = page.waitForResponse((r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "PUT" && r.ok())
  await page.goto("/quit")
  await answer(page, "to-be-deleted")
  await saved

  const sheet = await openSaveSheet(page)
  await sheet.getByTestId("save-delete").click()
  await sheet.getByTestId("save-delete-confirm").click()
  await expect(sheet.getByRole("heading", { name: "Deleted" })).toBeVisible()
  await expect(page.getByTestId("save-button")).toHaveText("Save")

  const other = await otherPhone(browser)
  await signIn(other, throwawayAccount)
  const read = other.waitForResponse((r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "GET" && r.ok())
  await other.goto("/quit")
  await read
  expect(await answerOn(other)).toBeNull()
})

test("@phone the sheet offers saving once, when the belief tool hands over the journal", async ({ page }) => {
  await page.clock.install()
  await page.goto("/quit")
  await page.evaluate(() => localStorage.setItem("qf4", JSON.stringify({ at: "bgot" })))
  await page.clock.runFor(1000) // the offer waits 0.9 s for the page to draw the journal
  const sheet = page.getByTestId("save-sheet")
  await expect(sheet.getByRole("heading", { name: "Keep your journal?" })).toBeVisible()
  await expect(sheet.getByText("Free", { exact: true })).toBeVisible()
  await sheet.getByRole("button", { name: "Continue without saving" }).click()

  await page.evaluate(() => localStorage.setItem("qf4", JSON.stringify({ at: "bgot", again: 1 })))
  await page.clock.runFor(1000)
  await expect(sheet).toHaveCount(0)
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
  await nextUntil(app.getByRole("heading", { name: /How much/ }))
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

test("@phone the save sheet closes with its X, a tap beside it, or Escape", async ({ page }) => {
  await page.goto("/quit")
  const sheet = await openSaveSheet(page)
  await sheet.getByTestId("save-close").click()
  await expect(sheet).toHaveCount(0)

  await openSaveSheet(page)
  await page.mouse.click(195, 40) // the page above the sheet
  await expect(sheet).toHaveCount(0)

  await openSaveSheet(page)
  await page.keyboard.press("Escape")
  await expect(sheet).toHaveCount(0)
})
