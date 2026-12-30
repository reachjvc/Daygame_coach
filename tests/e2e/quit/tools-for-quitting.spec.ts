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
import { emailedAuthLink, emailedLoginLink, freshAddress, openEmailedLink, strongPassword } from "../helpers/authEmail"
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

/**
 * No animations: for a test about what a screen says or where a button goes. The hero's walks and the level-up scene
 * took such a test past its 60 s on the nightly's iPhone runner. hero.spec.ts and the map tests below watch them move.
 */
const still = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" })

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
  // the answers come from the account (his note, 2026-12-18). The link opens on
  // a Continue page; the helper taps it, as the person does.
  const mailApp = await otherPhone(browser)
  expect(await openEmailedLink(mailApp, await emailedAuthLink(email, "signup"))).toBe("/quit")
  await expect.poll(() => answerOn(mailApp)).toBe("kept-at-sign-up")
  await expect(mailApp.getByTestId("save-button")).toHaveText("Saved")

  // The page he signed up on said "Check email" for good (his note, 2026-12-26): it now logs itself in.
  await expect(page.getByTestId("save-button")).toHaveText("Saved", { timeout: 20000 })
  await expect(sheet.getByRole("heading", { name: "You're in" })).toBeVisible()
})

/** Sign up from the save sheet, up to "One tap left". */
async function signUpFromSheet(page: Page, email: string) {
  const sheet = await openSaveSheet(page)
  await sheet.getByRole("button", { name: /Make a free account/ }).click()
  await sheet.getByLabel("Email").fill(email)
  await fillSecret(sheet.getByLabel("Password"), strongPassword())
  await sheet.getByTestId("save-agree").check()
  await sheet.getByRole("button", { name: "Create free account and save" }).click()
  await expect(sheet.getByRole("heading", { name: "One tap left" })).toBeVisible({ timeout: 15000 })
  return sheet
}

// His report (2026-12-26): after confirming a new account he was "taken back to a step behind where i was already".
// The email link opens a new tab; what was answered between the sign-up and the tap lived in the first tab only.
test("@phone answers given after the sign-up are there when the email link opens in a new tab", async ({ page }) => {
  test.slow() // a sign-up, an email and a log-in
  const email = freshAddress("quit-later")
  await page.goto("/quit")
  await answer(page, "at-sign-up")
  const sheet = await signUpFromSheet(page, email)
  await sheet.getByRole("button", { name: "Keep going" }).click()
  await answer(page, "after-sign-up")

  const linkTab = await page.context().newPage()
  expect(await openEmailedLink(linkTab, await emailedAuthLink(email, "signup"))).toBe("/quit")
  await expect(linkTab.getByTestId("save-button")).toHaveText("Saved", { timeout: 15000 })
  await expect.poll(() => answerOn(linkTab)).toBe("after-sign-up")
  await expect.poll(() => answerOn(page)).toBe("after-sign-up")
})

test("@phone an answer given after the sign-up survives a slow save in the tab the email link opened", async ({ page }) => {
  test.slow() // a sign-up, an email and a log-in
  const email = freshAddress("quit-slow")
  await page.goto("/quit")
  await answer(page, "at-sign-up")
  const sheet = await signUpFromSheet(page, email)
  await sheet.getByRole("button", { name: "Keep going" }).click()
  await answer(page, "after-sign-up")

  // The link tab's save is held until the first tab has read the account's older copy.
  const linkTab = await page.context().newPage()
  const firstTabRead = page.waitForResponse((r) => r.url().endsWith("/api/quit/answers") && r.request().method() === "GET" && r.ok())
  await linkTab.route("**/api/quit/answers", async (route) => {
    if (route.request().method() === "PUT") await firstTabRead
    await route.continue()
  })
  await openEmailedLink(linkTab, await emailedAuthLink(email, "signup"))
  await firstTabRead
  await expect(page.getByTestId("save-button")).toHaveText("Saved", { timeout: 15000 })
  await expect(linkTab.getByTestId("save-button")).toHaveText("Saved", { timeout: 15000 })
  await expect.poll(() => answerOn(page)).toBe("after-sign-up")
  await expect.poll(() => answerOn(linkTab)).toBe("after-sign-up")
})

test("@phone 'Start again' on a waiting sign-up leaves no answers on the phone", async ({ page }) => {
  await page.goto("/quit")
  await answer(page, "not-for-this-phone")
  const sheet = await signUpFromSheet(page, freshAddress("quit-again"))
  await sheet.getByRole("button", { name: /Start again/ }).click()
  await expect(sheet.getByRole("button", { name: /Make a free account/ })).toBeVisible()
  expect(await answerOn(page)).toBe("not-for-this-phone")

  const newTab = await page.context().newPage()
  await newTab.goto("/quit")
  expect(await answerOn(newTab)).toBeNull()
})

for (const { days, kept } of [
  { days: 6, kept: "waiting" },
  { days: 8, kept: null },
]) {
  test(`@phone a sign-up unconfirmed for ${days} days ${kept ? "still keeps" : "no longer keeps"} its answers on the phone`, async ({ page }) => {
    await page.goto("/auth/login") // a page without the save script, so its keys can be set and read as they are
    await page.evaluate((age) => {
      localStorage.setItem("qfmode", "account")
      localStorage.setItem("qfsync", JSON.stringify({ pending: true, pendingEmail: "sam@example.com", pendingAt: Date.now() - age, dirty: false }))
      localStorage.setItem("qfe2e", "waiting")
    }, days * 86_400_000)
    await page.goto("/quit")
    await expect(page.getByTestId("save-button")).toHaveText(kept ? "Check email" : "Save")
    await page.goto("/auth/login")
    expect(await answerOn(page)).toBe(kept)
  })
}

test("@phone a sign-up from the sheet with an email that has an account: same screen, and the owner gets a log-in link", async ({ page, browser, throwawayAccount }) => {
  test.slow() // a sign-up, an email and a log-in
  // The sheet never says the email has an account (that would tell a stranger who is quitting);
  // the owner's inbox does (src/shared/existingAccount.ts, his pick 2026-12-24).
  await page.goto("/quit")
  const sheet = await openSaveSheet(page)
  await sheet.getByRole("button", { name: /Make a free account/ }).click()
  await sheet.getByLabel("Email").fill(throwawayAccount.email)
  await fillSecret(sheet.getByLabel("Password"), strongPassword())
  await sheet.getByTestId("save-agree").check()
  await sheet.getByRole("button", { name: "Create free account and save" }).click()
  await expect(sheet.getByRole("heading", { name: "One tap left" })).toBeVisible({ timeout: 15000 })

  const mailApp = await otherPhone(browser)
  expect(await openEmailedLink(mailApp, await emailedLoginLink(throwawayAccount.email))).toBe("/quit")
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

/** Nicotine picked, one page of beliefs rated 5, and on past the last belief screen: the book arrives. */
async function reachTheBook(page: Page) {
  await still(page)
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="g-feel"]')?.click())
  const rows = app.locator(".rrow")
  await expect(rows.first()).toBeVisible()
  for (let i = 0; i < (await rows.count()); i++) await rows.nth(i).locator("button", { hasText: /^5$/ }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="own8"]')?.click())
  const ready = page.getByRole("dialog", { name: "Your book is ready" })
  await expect(async () => {
    if (await ready.isVisible()) return
    await app.getByRole("button", { name: /^(Next|Tap the world to go on)$/ }).click({ timeout: 2000 })
    await expect(ready).toBeVisible({ timeout: 4000 })
  }).toPass({ timeout: 40000 })
  return ready
}

// His ask (2026-12-26): "we need to make the book more obvious". The save sheet used to cover the book's arrival.
test("@phone after the beliefs the book gets its own moment, and reading it then offers to keep it once", async ({ page }) => {
  const ready = await reachTheBook(page)
  await expect(page.getByTestId("save-sheet")).toHaveCount(0)
  await ready.getByRole("button", { name: "Read it now" }).click()
  const book = page.getByRole("dialog", { name: "Your book" })
  await expect(book).toBeVisible()
  await book.getByRole("button", { name: "Close the book" }).click()
  const sheet = page.getByTestId("save-sheet")
  await expect(sheet.getByRole("heading", { name: "Keep your book?" })).toBeVisible()
  await expect(sheet.getByText("Free", { exact: true })).toBeVisible()
  await sheet.getByRole("button", { name: "Continue without saving" }).click()
  await expect(sheet).toHaveCount(0)
})

test("@phone the book's card fits a small phone without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const ready = await reachTheBook(page)
  await expect(ready.getByRole("button", { name: "Continue" })).toBeInViewport({ ratio: 1 })
  await expect(ready.getByRole("heading", { name: "Your book is ready" })).toBeInViewport({ ratio: 1 })
})

test("@phone an account with saving on is sent its book once it has one, with its ratings", async ({ page, throwawayAccount }) => {
  await signIn(page, throwawayAccount)
  // This server has no email key, so it says it cannot send; the page is told it can, and what it would send is caught here.
  await page.route("**/api/quit/answers", async (route) => {
    if (route.request().method() !== "GET") return route.continue()
    const res = await route.fetch()
    await route.fulfill({ response: res, json: { ...(await res.json()), canEmail: true } })
  })
  const asks: { again: boolean; book: { chapters: { items: { n: number }[] }[] } }[] = []
  await page.route("**/api/quit/book", (route) => {
    asks.push(route.request().postDataJSON())
    return route.fulfill({ json: { sent: true } })
  })
  const ready = await reachTheBook(page)
  await expect(ready.getByText("It is in your email too.")).toBeVisible()
  expect(asks).toHaveLength(1)
  expect(asks[0]!.again).toBe(false)
  expect(asks[0]!.book.chapters.flatMap((c) => c.items.map((i) => i.n))).toContain(5)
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
  await still(page)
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
// pages ("Skip to the 10-minute mark (review only)"; gone since the clock counts up, 22 Dec). No review-only button shows.
test("@phone Craving now shows visitors no review-only button", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  // The page's own screen list (part of its hidden review panel) opens the screen directly.
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sos"]')?.click())
  await expect(page.getByRole("heading", { name: "Craving now?" })).toBeVisible()
  await expect(page.getByRole("button", { name: /review only/ })).toBeHidden()
})

// (A weed user was once offered nicotine patches and gum as something that "helped" on past tries. The past-attempts part
// is Your story now; its lists are checked in tests/unit/quit/story.test.ts, "offers nicotine aids only to people quitting nicotine".)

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

// His note (21 Dec 2026): Craving now "needs major work ... we need to actually fill it out". Its tiles only described
// their tools; now a tile opens the tool itself (src/quit/page/js/15-sos-tools.js).
const openCraving = async (page: Page) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.locator("#app .tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="sos"]')?.click())
  await expect(page.getByRole("heading", { name: "Craving now?" })).toBeVisible()
}

test("@phone Craving now: a tile opens a working tool, and Back goes back to the tools", async ({ page }) => {
  await openCraving(page)
  await page.getByRole("button", { name: /^Bubble wrap/ }).click()
  await page.locator("#app .s2-b").first().click()
  await expect(page.locator("#app").getByText("1 popped")).toBeVisible()
  await page.getByRole("button", { name: "Back to tools" }).click()
  await expect(page.getByRole("button", { name: /^Bubble wrap/ })).toBeVisible()
})

test("@phone Craving now: a person to text is kept with the answers", async ({ page }) => {
  await openCraving(page)
  await page.getByRole("button", { name: /^Text your people/ }).click()
  await page.getByLabel("Name").fill("Sam")
  await page.getByLabel("Phone number").fill("+45 12 34 56 78")
  await page.getByRole("button", { name: "Save this person" }).click()
  await expect(page.getByRole("link", { name: "Text Sam" })).toHaveAttribute("href", /^sms:\+4512345678\?&body=Craving/)
  // "qf" keys are the ones the save script keeps (src/quit/answers.ts)
  const kept = await page.evaluate(() => sessionStorage.getItem("qfsos") ?? localStorage.getItem("qfsos"))
  expect(JSON.parse(kept ?? "{}").people).toEqual([{ name: "Sam", num: "+45 12 34 56 78" }])
})

// His rule (CLAUDE.md, 19 Dec): every screen fits one phone screen, small phones too.
test("@phone Craving now fits a small phone without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await openCraving(page)
  const fits = () => page.evaluate(() => document.scrollingElement!.scrollHeight <= window.innerHeight + 1)
  expect(await fits()).toBe(true)
  await page.getByRole("button", { name: /^Path puzzle/ }).click()
  expect(await fits()).toBe(true)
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

// The page offers saving once per tab, as the book lands (tested above); a test about something else marks it as shown.
const skipSaveOffer = (page: Page) => page.addInitScript(() => sessionStorage.setItem("quit-offer", "1"))

// The page ignores a tap in the first moment a screen shows (so a double tap cannot skip it): tap until the map is there.
const backToMap = async (page: Page) =>
  expect(async () => {
    const bag = page.getByRole("button", { name: "Open your book" })
    if (await bag.isVisible()) return
    // A screen inside a tool says Next; every tool's last screen ends with a small picture of the world, and
    // tapping it goes on (his note, 21 Dec).
    await page.locator("#app").getByRole("button", { name: /^(Next|Tap the world to go on)$/ }).click({ timeout: 5000 })
    await expect(bag).toBeVisible({ timeout: 3000 })
  }).toPass({ timeout: 30000 })

// His 👍 (2026-12-18, round 5 page) on the chest and the bag: after the last belief screen he is back on the map and
// his book is top right, where the journal icon was.
test("@phone after the last belief screen the book is at the top", async ({ page }) => {
  await still(page)
  await page.route("**/api/quit/answers", (r) => r.abort())
  await skipSaveOffer(page)
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="own8"]')?.click())
  await expect(page.getByTestId("own8-input")).toBeVisible()
  await backToMap(page)
  await expect(page.getByRole("button", { name: "Open your book" })).toBeVisible()
})

// His 👍 (2026-12-18, round 5 page) on the book's tabs: Answers, Why beliefs matter, Thinking traps.
// His note (2026-12-26): "when theres only one thing, there ... just immediately ope nthe book when clicked".
test("@phone one tap on the book opens it, with three tabs", async ({ page }) => {
  await still(page)
  await page.route("**/api/quit/answers", (r) => r.abort())
  await skipSaveOffer(page)
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Nicotine" }).click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="own8"]')?.click())
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  const book = page.getByRole("dialog", { name: "Your book" })
  await expect(book.getByRole("tab")).toHaveText(["Answers", "Why beliefs matter", "Thinking traps"])
  await book.getByRole("tab", { name: "Thinking traps" }).click()
  // His yes on round 8 (choice r8-traps): the tab holds our 12 traps, each a fold with its name.
  await expect(book.locator("summary", { hasText: "All or nothing thinking" })).toBeVisible()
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

// His round 6 taps (2026-12-19) on the Why screen: "make sure it fits on one screen, without having to scroll". All 14 kinds
// of user: five ways of taking nicotine, three of weed, and each other addiction.
const WHY_USERS: [add: string, product?: string][] = [
  ["Nicotine", "Cigarettes"], ["Nicotine", "Roll-ups"], ["Nicotine", "Vape"], ["Nicotine", "Nicotine pouches"], ["Nicotine", "Cigars or pipe"],
  ["Alcohol"], ["Weed", "Joints"], ["Weed", "Vape pen"], ["Weed", "Edibles"],
  ["Porn"], ["Gambling"], ["Gaming"], ["Phone & social media"], ["Something else"],
]

async function openWhy(page: Page, add: string, product?: string) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: add }).first().click()
  if (product) await app.locator(".tile", { hasText: product }).first().click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="why"]')?.click())
  await expect(app.getByRole("heading", { name: /^Why do you want to quit/ })).toBeVisible()
  return app
}
const whyTiles = (app: ReturnType<Page["locator"]>) => app.locator(".why-tiles .wt")

for (const [add, product] of WHY_USERS) {
  test(`@phone the Why screen fits one phone screen for ${product ?? add}`, async ({ page }) => {
    const app = await openWhy(page, add, product)
    const next = app.getByRole("button", { name: "Next", exact: true })
    await expect(next).toBeVisible()
    const m = await page.evaluate(() => {
      const nx = [...document.querySelectorAll<HTMLElement>("#app button")].filter((b) => b.textContent?.trim() === "Next").pop()!
      const tiles = [...document.querySelectorAll<HTMLElement>(".why-tiles .wt")]
      return {
        scrolls: document.scrollingElement!.scrollHeight - window.innerHeight,
        nextBottom: nx.getBoundingClientRect().bottom - window.innerHeight,
        shortestTile: Math.min(...tiles.map((t) => t.getBoundingClientRect().height)),
        smallestText: Math.min(...tiles.map((t) => parseFloat(getComputedStyle(t).fontSize))),
      }
    })
    expect(m.scrolls).toBeLessThanOrEqual(1)
    expect(m.nextBottom).toBeLessThanOrEqual(0)
    expect(m.shortestTile).toBeGreaterThanOrEqual(44)
    expect(m.smallestText).toBeGreaterThanOrEqual(14)
  })
}

// His taps: "lets not have this at all" (Boost my energy), "lets not have this" (Stop planning my day around it), and
// the line "Pick all that fit. Every reason feeds your fire." goes.
for (const [add, product] of WHY_USERS) {
  test(`@phone ${product ?? add} is offered no dropped reason and no old line under the Why title`, async ({ page }) => {
    const app = await openWhy(page, add, product)
    const tiles = await whyTiles(app).allTextContents()
    expect(tiles.length).toBeGreaterThan(4)
    expect(tiles.join("|")).not.toMatch(/Boost my energy|Stop planning my day/)
    await expect(app.getByText("Pick all that fit")).toHaveCount(0)
  })
}

// His taps: the reasons added or dropped per kind of user. Each row: who, what they must see, what they must not.
const WHY_TILES: [add: string, product: string | undefined, sees: string[], not: string[]][] = [
  ["Alcohol", undefined, ["For my partner or kids", "Less anxiety (hangxiety)"], []],
  ["Weed", "Joints", ["Be there for my partner or kids", "Less anxiety and paranoia"], []],
  ["Gaming", undefined, ["For my partner or family", "Get my time back"], ["Get in shape"]],
  ["Phone & social media", undefined, ["Stop wasting my time"], []],
  ["Something else", undefined, ["For my family or friends", "Stop wasting my time", "Stop hiding it"], []],
  ["Nicotine", "Cigarettes", ["Breathe and run again", "To look and smell better"], ["Stop vaping in secret", "Less anxiety"]],
  ["Nicotine", "Roll-ups", ["Breathe and run again"], ["Stop vaping in secret"]],
  ["Nicotine", "Cigars or pipe", ["To look and smell better"], ["Breathe and run again", "Stop vaping in secret"]],
  ["Nicotine", "Vape", ["Calm my head and my heart", "Stop vaping in secret"], ["To look and smell better", "Breathe and run again"]],
  ["Nicotine", "Nicotine pouches", ["Less anxiety"], ["Stop vaping in secret", "Calm my head and my heart", "To look and smell better"]],
]
// His round 7 taps (2026-12-19): yes = do what the research says. "I was high all day" only for pen and cart users.
// His notes on "Feel like myself again" and "Like myself better": covered inside a reason already there.
WHY_TILES.push(
  ["Porn", undefined, ["Stop it getting more extreme", "No more shame after"], ["Look women in the eye"]],
  ["Gambling", undefined, ["Stop chasing my losses"], []],
  ["Gaming", undefined, ["It's not even fun anymore"], ["Get my evenings back"]],
  ["Phone & social media", undefined, ["Stop feeling played by the apps"], []],
  ["Weed", "Vape pen", ["I was high all day"], []],
  ["Weed", "Joints", [], ["I was high all day"]],
  ["Weed", "Edibles", [], ["I was high all day"]],
  ["Nicotine", "Cigarettes", ["Take back control, feel like myself", "Be more attractive to women"], ["To take back control"]],
)
for (const [add, product, sees, not] of WHY_TILES) {
  test(`@phone the Why tiles for ${product ?? add} follow his taps (${[...sees, ...not].join(", ").slice(0, 60)})`, async ({ page }) => {
    const app = await openWhy(page, add, product)
    const tiles = await whyTiles(app).allTextContents()
    for (const t of sees) expect(tiles.map((x) => x.trim())).toContain(t)
    for (const t of not) expect(tiles.map((x) => x.trim())).not.toContain(t)
  })
}

// His tap (2026-12-19) on "It is not that bad": cigarette, roll-up and cigar/pipe users read his four paragraphs; vape and
// pouch users keep the answer they had, but it opens with what they said (his round 7 note on "You said you use a lighter
// version th...": "this seems like a leftover").
for (const [product, startsWith, notThis] of [
  ["Cigarettes", "You said it is not that bad", "lighter version"],
  ["Roll-ups", "You said it is not that bad", "lighter version"],
  ["Cigars or pipe", "You said it is not that bad", "lighter version"],
  ["Vape", "You said it is not that bad", "You said you use a lighter version"],
  ["Nicotine pouches", "You said it is not that bad", "You said you use a lighter version"],
] as const) {
  test(`@phone the "not that bad" answer for ${product}`, async ({ page }) => {
    await still(page)
    await page.route("**/api/quit/answers", (r) => r.abort())
    await skipSaveOffer(page)
    await page.goto("/quit")
    const app = page.locator("#app")
    await app.locator(".tile", { hasText: "Nicotine" }).click()
    await app.locator(".tile", { hasText: product }).first().click()
    await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="og-harm"]')?.click())
    const rows = app.locator(".rrow")
    await expect(rows.first()).toBeVisible()
    for (let i = 0; i < (await rows.count()); i++) await rows.nth(i).locator("button", { hasText: /^5$/ }).click()
    await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="own8"]')?.click())
    await backToMap(page)
    await page.getByRole("button", { name: "Open your book" }).click()
    const book = page.getByRole("dialog", { name: "Your book" })
    await expect(book.getByText(startsWith, { exact: false }).first()).toBeAttached()
    await expect(book.getByText(notThis, { exact: false })).toHaveCount(0)
  })
}

// His notes (2026-12-19): "on the phone belief page, it no longer fits on one phone screen ... This is something we
// should make a hard failure check against", then "it should be on all phones, and it should work whether i use the app
// or a browser on my phone". Round 9 (16 Dec) brought back the 1-5 buttons under each belief, and five such rows ran up
// to 96px past a phone screen. The page now measures each rating screen on the phone it is on and tightens it step by
// step until it fits. Every rating screen, for every user type the page knows (read from the page's own data, so a new
// type is checked without editing this test), must show its Back and Next buttons without scrolling on each phone below.
// Heights are what a browser leaves for the page (Playwright's phone list); the app shows the same page with more room.
const PHONES = [
  { name: "iPhone SE, 1st", width: 320, height: 568 },
  { name: "iPhone SE 2/3 in Safari", width: 375, height: 548 },
  { name: "small Android", width: 360, height: 640 },
  { name: "iPhone 13 mini", width: 375, height: 629 },
  { name: "iPhone 14", width: 390, height: 664 },
  { name: "iPhone 15", width: 393, height: 659 },
  { name: "Pixel 4", width: 353, height: 745 },
  { name: "iPhone 15 Pro Max", width: 430, height: 739 },
  { name: "Pixel 7", width: 412, height: 839 },
  { name: "iPhone 14, whole screen (the app)", width: 390, height: 844 },
]

test("@phone every belief rating screen fits on one phone screen", async ({ page }) => {
  test.setTimeout(240_000)
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const types = await page.evaluate(() => {
    const data = JSON.parse(document.getElementById("qfdata")!.textContent!) as {
      add: Record<string, { prods?: { id: string }[] }>
    }
    return Object.entries(data.add).flatMap(([add, a]) =>
      a.prods?.length ? a.prods.map((p) => ({ add, prods: [p.id] })) : [{ add, prods: [] as string[] }],
    )
  })
  expect(types.length, "the page lists its user types").toBeGreaterThan(5)

  const tooTall: string[] = []
  let checked = 0
  for (const t of types) {
    // The page keeps its answers under "qf4"; picking the addiction and the way of taking it there opens the page
    // for that user without walking the screens before the beliefs.
    await page.setViewportSize(PHONES[0])
    await page.evaluate(({ add, prods }) => {
      const saved = JSON.parse(localStorage.getItem("qf4") || "{}")
      localStorage.setItem("qf4", JSON.stringify({ ...saved, add, prods, at: "menu" }))
    }, t)
    await page.reload()
    await page.evaluate(() => document.fonts.ready)
    // The page's own screen list (part of its hidden review panel) names every rating screen this user gets.
    const screens = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLButtonElement>(".map button[data-k]")]
        .map((b) => b.dataset.k!)
        .filter((k) => /^(g-|og-)/.test(k)),
    )
    expect(screens.length, `${t.add} ${t.prods.join("")} has rating screens`).toBeGreaterThan(0)
    for (const phone of PHONES) {
      await page.setViewportSize(phone)
      for (const k of screens) {
        await page.evaluate((key) => {
          window.scrollTo(0, 0)
          document.querySelector<HTMLButtonElement>(`.map button[data-k="${key}"]`)!.click()
        }, k)
        await expect(page.locator("#app .rlist .rrow").first()).toBeVisible()
        // Where the Back and Next row ends, against the bottom of the screen (positive = he has to scroll).
        const over = await page.evaluate(() => {
          const foot = document.querySelector("#app .foot")!.getBoundingClientRect()
          return Math.ceil(foot.bottom + window.scrollY - window.innerHeight)
        })
        checked++
        if (over > 0) tooTall.push(`${phone.name} (${phone.width}x${phone.height}) ${t.add}/${t.prods.join("+") || "-"} ${k}: ${over}px too tall`)
      }
    }
  }
  expect(checked, "rating screens were measured").toBeGreaterThan(100)
  expect(tooTall, "belief rating screens that need scrolling on a phone").toEqual([])
})

// His note (2026-12-21) on What you'll feel, and when: "these you should bunch up. No reason to use red so much, if many
// of them peak in week one. Also, as ive repeatedly said, lets not just cite one study." The screen shows one group of
// feelings at a time (feelings that peak together share a group), in grey, and every claim names its studies. Like every
// screen it must fit the phone: Back and Next stay on screen for every user type, every group and every phone above.
async function openFeel(page: Page, t: { add: string; prods: string[] }) {
  await page.evaluate(({ add, prods }) => {
    const saved = JSON.parse(localStorage.getItem("qf4") || "{}")
    localStorage.setItem("qf4", JSON.stringify({ ...saved, add, prods, at: "menu" }))
  }, t)
  await page.reload()
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLButtonElement>('.map button[data-k="feel"]')!.click()
  })
  await expect(page.getByRole("heading", { name: "What you'll feel, and when" })).toBeVisible()
}

test("@phone What you'll feel fits one phone screen for every user, group and phone", async ({ page }) => {
  test.setTimeout(480_000)
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const types = await page.evaluate(() => {
    const data = JSON.parse(document.getElementById("qfdata")!.textContent!) as { add: Record<string, { prods?: { id: string }[] }> }
    return Object.entries(data.add).flatMap(([add, a]) => (a.prods?.length ? a.prods.map((p) => ({ add, prods: [p.id] })) : [{ add, prods: [] as string[] }]))
  })
  const tooTall: string[] = []
  let checked = 0
  for (const t of types) {
    await page.setViewportSize(PHONES[0])
    await openFeel(page, t)
    for (const phone of PHONES) {
      await page.setViewportSize(phone)
      const tabs = page.locator("#app .ft button")
      const n = Math.max(await tabs.count(), 1)
      for (let i = 0; i < n; i++) {
        if (await tabs.count()) await tabs.nth(i).click()
        // the small world under the screen sizes itself to the room left in the next frame
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        const over = await page.evaluate(() => {
          const foot = document.querySelector("#app .foot")!.getBoundingClientRect()
          return Math.ceil(foot.bottom + window.scrollY - window.innerHeight)
        })
        checked++
        if (over > 0) tooTall.push(`${phone.name} (${phone.width}x${phone.height}) ${t.add}/${t.prods.join("+") || "-"} group ${i + 1}: ${over}px too tall`)
      }
    }
  }
  expect(checked, "feel screens were measured").toBeGreaterThan(100)
  expect(tooTall, "What you'll feel screens that need scrolling on a phone").toEqual([])
})

// His note (2026-12-21, later): "I dont like the different tabs, the things to expect are not highlighted in a very visual
// way". The screen is one timeline: every stage on screen at once, its feelings as icon chips, a tap opens the studies.
test("@phone What you'll feel shows every stage at once and opens a stage's studies in a sheet", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await openFeel(page, { add: "weed", prods: ["joint"] })
  const app = page.locator("#app")
  await expect(app.getByText("cigarette", { exact: false })).toHaveCount(0)
  await expect(app.locator('[role="tab"]')).toHaveCount(0)
  await expect(app.locator(".froad .fbtn")).toHaveCount(4)
  await expect(app.locator(".froad .fchip", { hasText: "Vivid dreams" })).toBeVisible()
  await app.locator(".froad .fbtn").first().click()
  const sheet = page.getByRole("dialog", { name: "The hard first days" })
  await expect(sheet).toBeVisible()
  await sheet.getByText(/^Sources \(\d+\)$/).click()
  expect(await sheet.locator("details a.fr:visible").count()).toBeGreaterThanOrEqual(2)
  await page.keyboard.press("Escape")
  await expect(sheet).toHaveCount(0)
})

// His note (2026-12-26): "people will still have an urge a long time ahead ... We do not need to mention studies."
test("@phone What you'll feel still has a stage for a gamer who is months in", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.evaluate(() => {
    const d = new Date(Date.now() - 200 * 864e5)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const saved = JSON.parse(localStorage.getItem("qf4") || "{}")
    localStorage.setItem("qf4", JSON.stringify({ ...saved, start: iso }))
  })
  await openFeel(page, { add: "gaming", prods: [] })
  await expect(page.locator("#app .fstop.now")).toContainText("When it calls you back")
})

test("@phone What you'll feel marks the stage the user is in", async ({ page }) => {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  await page.evaluate(() => {
    const d = new Date(Date.now() - 2 * 864e5)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    const saved = JSON.parse(localStorage.getItem("qf4") || "{}")
    localStorage.setItem("qf4", JSON.stringify({ ...saved, start: iso }))
  })
  await openFeel(page, { add: "nicotine", prods: ["cigarettes"] })
  const now = page.locator("#app .fstop.now")
  await expect(now).toHaveCount(1)
  await expect(now).toContainText("The hardest days")
  await expect(now).toContainText("You are here · day 3")
})

// ---- His round 7 marks (2026-12-19) ----
async function startAs(page: Page, add: string, product?: string) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await skipSaveOffer(page)
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: add }).first().click()
  if (product) await app.locator(".tile", { hasText: product }).first().click()
  return app
}
const openScreen = (page: Page, key: string) =>
  page.evaluate((k) => document.querySelector<HTMLButtonElement>(`.map button[data-k="${k}"]`)?.click(), key)

// "in step 6/6, it should say next, and not next past attempts or back to the menu. It should just go to the menu with the book"
// (round 7), then "these buttons at the bottom is not necessary. I would rather see the world ... they can move on
// through clicking on the world" (21 Dec): a tool's last screen has no buttons at the bottom, only the small world.
test("@phone a tool's last screen ends with the small world, and tapping it goes to the map", async ({ page }) => {
  const app = await startAs(page, "Nicotine", "Cigarettes")
  await openScreen(page, "own8")
  await expect(page.getByTestId("own8-input")).toBeVisible()
  await expect(app.locator(".foot").getByRole("button")).toHaveCount(1)
  await expect(app.getByRole("button", { name: "Tap the world to go on" })).toBeVisible()
  await backToMap(page) // taps the small world until the map shows
  await expect(page.getByRole("button", { name: "Open your book" })).toBeVisible()
})

// "the book says a next step, but it should not do so, it should just go back to the map with the actual next step"
test("@phone the book ends with Back to the map and names no next step", async ({ page }) => {
  await still(page)
  await startAs(page, "Nicotine", "Cigarettes")
  await openScreen(page, "own8")
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  const book = page.getByRole("dialog", { name: "Your book" })
  await expect(book.getByRole("button", { name: /^Next/ })).toHaveCount(0)
  await book.getByRole("button", { name: "Back to the map" }).click()
  await expect(book).toHaveCount(0)
  await expect(page.getByRole("button", { name: "Open your book" })).toBeVisible()
})

// His round 8 note: "after reading the book, and going back to the map, it should go straight to the understand it steps,
// with the character moving, not to the whole map where they have to click understand it". Since the map starts close on
// the start camp (19 Dec), that camp is the Understand it steps: back from the book it shows, Your story next.
test("@phone back from the book the map shows the Understand it camp with the next step marked", async ({ page }) => {
  await startAs(page, "Nicotine", "Cigarettes")
  await openScreen(page, "own8")
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  await page.getByRole("dialog", { name: "Your book" }).getByRole("button", { name: "Back to the map" }).click()
  const map = page.locator("#app .w-map")
  await expect(map.locator(".mz5-title")).toHaveText(/Understand it/)
  await expect(map.locator('.mz5-stop.mz5-main[data-tool="past"]')).toBeVisible()
})

// His round 8 note on "How often do you watch porn?": "this screen is just slightly too long to fit on the phone screen".
test("@phone the porn How often screen fits one phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }) // a phone in every project; the computer layout is its own
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.goto("/quit")
  const app = page.locator("#app")
  await app.locator(".tile", { hasText: "Porn" }).first().click()
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.map button[data-k="qamt"]')?.click())
  await expect(app.getByRole("heading", { name: "How often do you watch porn?" })).toBeVisible()
  await app.getByRole("button", { name: "Once a day", exact: true }).click()
  await app.getByRole("button", { name: "10–20 minutes" }).click()
  const over = await page.evaluate(() => {
    const nx = [...document.querySelectorAll<HTMLElement>("#app button")].filter((b) => b.textContent?.trim() === "Next").pop()!
    return Math.max(document.scrollingElement!.scrollHeight - window.innerHeight, nx.getBoundingClientRect().bottom - window.innerHeight)
  })
  expect(over).toBeLessThanOrEqual(1)
})

// Found 19 Dec (round 8): selecting words on /quit showed our review kit's "✎ Note on this" button to visitors.
test("@phone selecting words shows visitors no note button", async ({ page }) => {
  await page.goto("/quit")
  const title = page.locator("#app").getByRole("heading", { name: "What do you want to quit?" })
  await title.click({ clickCount: 3 })
  await expect.poll(() => page.evaluate(() => getSelection()?.toString().length ?? 0)).toBeGreaterThan(0)
  // the kit's button is on the page from the start; visitors must never see it, selection or not
  await expect(page.locator(".hl-btn")).toHaveCSS("display", "none")
})

// Rate every belief 5 (fully believe), so the book holds every answer this user can read.
async function bookWithEveryAnswer(page: Page, add: string, product?: string) {
  await still(page)
  const app = await startAs(page, add, product)
  const screens = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLButtonElement>(".map button[data-k]")].map((b) => b.dataset.k!).filter((k) => /^(g-|og-)/.test(k)),
  )
  for (const k of screens) {
    await openScreen(page, k)
    const rows = app.locator(".rrow")
    await expect(rows.first()).toBeVisible()
    for (let i = 0; i < (await rows.count()); i++) await rows.nth(i).locator("button", { hasText: /^5$/ }).click()
  }
  await openScreen(page, "own8")
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  const book = page.getByRole("dialog", { name: "Your book" })
  await expect(book.getByRole("heading").first()).toBeAttached()
  return book
}

// The lines he cut "for all": none is left in any answer.
const CUT_LINES = [
  "Take a second and name it", // "just delete this ... for all the answers"
  "Keep the moment. It was never", // "delete this line for all"
  "Ask someone who stopped years ago", // "many cigarette smokers mentions always missing it"
  "The feeling of company was the itch", // "remove this for all"
  "Same people. Same genes", // "try a rewrite, sounds a little too AI"
  "Quit thinking “poor me”", // "this sentence does not make sense"
  "What are you waiting for?", // "defer it to a later step in the flow"
  "And notice how the rewards spread", // round 9, "Cut it for them too?": yes
]
for (const [add, product] of [["Nicotine", "Cigarettes"], ["Nicotine", "Vape"], ["Alcohol", undefined], ["Porn", undefined]] as const) {
  test(`@phone the book for ${product ?? add} has none of the lines he cut`, async ({ page }) => {
    test.setTimeout(90_000)
    const book = await bookWithEveryAnswer(page, add, product)
    for (const line of CUT_LINES) await expect(book.getByText(line, { exact: false }), line).toHaveCount(0)
  })
}

// "this doesnt work for vape, it would be "the next hit of the vape""; ""finish one" is not applicable to vaping"
test("@phone a vape user's answers speak of a hit of the vape, not of finishing one", async ({ page }) => {
  test.setTimeout(90_000)
  const book = await bookWithEveryAnswer(page, "Nicotine", "Vape")
  await expect(book.getByText("The next hit of the vape ends it", { exact: false }).first()).toBeAttached()
  await expect(book.getByText("The next one ends it", { exact: false })).toHaveCount(0)
  await expect(book.getByText("finish one", { exact: false })).toHaveCount(0)
  // "vaping would probably feel good immediately": the first-one line is not for vape users
  await expect(book.getByText("Think back to your very first one", { exact: false })).toHaveCount(0)
})

test("@phone a smoker's answers keep the first-one line", async ({ page }) => {
  test.setTimeout(90_000)
  const book = await bookWithEveryAnswer(page, "Nicotine", "Cigarettes")
  await expect(book.getByText("Think back to your very first one", { exact: false }).first()).toBeAttached()
})

// "What are you waiting for?": "lets not have this, but defer it to a later step in the flow". It sits under
// "I'm not ready to decide" on the decision screen (the old "Not ready yet" chip left with Your quit date, 21 Dec).
test("@phone not ready to decide asks what you are waiting for", async ({ page }) => {
  const app = await startAs(page, "Nicotine", "Cigarettes")
  await openScreen(page, "decide")
  await app.getByRole("button", { name: "I’m not ready to decide" }).click()
  await expect(app.getByRole("heading", { name: "What are you waiting for?" })).toBeVisible()
})

// notes r7-bel-new "probably also porn" and r7-bel-pain "should probably come up to something else too, since that could be opiods"
for (const [add, screen, label] of [
  ["Porn", "g-fun", "find something new and exciting"],
  ["Something else", "g-body", "deal with pain"],
  // round 9, his yes on two new body-and-head beliefs
  ["Gaming", "g-body", "Gaming quiets my head"],
  ["Phone & social media", "g-body", "Scrolling turns my brain off"],
] as const) {
  test(`@phone ${add} users rate "${label}" and read an answer to it`, async ({ page }) => {
    const app = await startAs(page, add)
    await openScreen(page, screen)
    const row = app.locator(".rrow", { hasText: label })
    await expect(row).toBeVisible()
    await row.locator("button", { hasText: /^5$/ }).click()
    await openScreen(page, "own8")
    await backToMap(page)
    await page.getByRole("button", { name: "Open your book" }).click()
    const book = page.getByRole("dialog", { name: "Your book" })
    const answer = book.locator("article", { hasText: label })
    await expect(answer).toBeAttached()
    expect((await answer.innerText()).length, "a written answer, not an empty card").toBeGreaterThan(200)
  })
}

// His 👍 on round 7's time picture B, "Your year, month by month": hours show as the months of a year emptying.
test("@phone a gamer's time cost shows the year month by month", async ({ page }) => {
  await startAs(page, "Gaming")
  await openScreen(page, "qcost")
  const months = page.locator(".w-months i")
  await expect(months).toHaveCount(12)
  await expect(months.first()).toHaveText("Jan")
  await expect(months.last()).toHaveText("Dec")
})

// ---- His round 9 marks (2026-12-19) ----
// Open the map as this user, past the start screens (the page keeps its answers under "qf4"; rv 2 = ratings 5 is "agree").
async function mapAs(page: Page, add: string, extra: Record<string, unknown> = {}) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await skipSaveOffer(page)
  await page.goto("/quit")
  await page.evaluate(
    ({ add, extra }) => localStorage.setItem("qf4", JSON.stringify({ add, prods: [], at: "menu", amtDone: true, rv: 2, ...extra })),
    { add, extra },
  )
  await page.reload()
  return page.locator("#app")
}

// choice r9-merge-4 = a: "not that bad" and "not that much" are one line, so step 4 rates 4 beliefs.
test("@phone belief step 4 rates four beliefs, with not that bad and not that much as one", async ({ page }) => {
  const app = await startAs(page, "Porn")
  await openScreen(page, "og-harm")
  await expect(app.locator(".rrow").first()).toBeVisible()
  await expect(app.locator(".rrow")).toHaveCount(4)
  await expect(app.locator(".rrow", { hasText: "It is not that bad. I don’t do it that much." })).toHaveCount(1)
})

// notes/r9-merge: "lets bunch quitting will feel awful, i dont have the willpower together instead. Lets drop the ", and
// cannot quit" from the addictive personality"
test("@phone belief step 5 rates four beliefs, with feel awful and willpower as one", async ({ page }) => {
  const app = await startAs(page, "Alcohol")
  await openScreen(page, "og-hard")
  await expect(app.locator(".rrow").first()).toBeVisible()
  await expect(app.locator(".rrow")).toHaveCount(4)
  await expect(app.locator(".rrow", { hasText: "Quitting will feel awful, and I don’t have the willpower." })).toHaveCount(1)
  await expect(app.locator(".rrow", { hasText: "I have an addictive personality." })).toHaveCount(1)
  await expect(app.locator(".rrow", { hasText: "cannot quit" })).toHaveCount(0)
})

// Someone who rated the two old beliefs before the merge keeps the higher rating on the merged line, so its answer is in his book.
test("@phone a rating saved on an old belief carries over to the merged line in the book", async ({ page }) => {
  await mapAs(page, "alcohol", { orate: { safer: 2, onlywhen: 5 }, bookReady: true })
  await page.getByRole("button", { name: "Open your book" }).click()
  const answer = page.getByRole("dialog", { name: "Your book" }).locator("article", { hasText: "It is not that bad. I don’t do it that much." })
  await expect(answer).toBeAttached()
  await expect(answer.getByLabel(/You said 5 of 5/)).toBeAttached()
})

// notes/r9-good, his words "the need for porn"
test("@phone the porn book says what goes is the need for porn", async ({ page }) => {
  test.setTimeout(90_000)
  const book = await bookWithEveryAnswer(page, "Porn")
  await expect(book.getByText("What goes is the need for porn", { exact: false }).first()).toBeAttached()
})

// choice r9-map = c: under the map, the next step, one tap away.
test("@phone under the map the next step opens in one tap", async ({ page }) => {
  await mapAs(page, "porn")
  const next = page.getByTestId("next-step")
  await expect(next).toContainText("Beliefs")
  await next.click()
  await expect(page.locator("#app").getByRole("heading", { name: "What do you believe about porn?" })).toBeVisible()
})

// The map fit a 360x740 phone with no scrolling before the next step came under it; it still does.
test("@phone the map and its next step fit a 360x740 phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await mapAs(page, "porn")
  await expect(page.getByTestId("next-step")).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(1)
})

// ---- The map starts close, then zooms out (his ask and pick, 2026-12-19) ----
// "start by only showing the start here area, and be more zoomed in, then zoom out once the 2 steps are done, so that at
// least the next step can be seen". His pick: the floating islands idea in the campfire look.
async function markDone(page: Page, tools: string[]) {
  await page.evaluate((tools) => {
    const w = JSON.parse(localStorage.getItem("qfw3") || "{}")
    w.tools = Object.fromEntries(tools.map((t) => [t, true]))
    localStorage.setItem("qfw3", JSON.stringify(w))
    const f = JSON.parse(localStorage.getItem("qf4") || "{}")
    f.seen = Object.fromEntries(tools.map((t) => [t, true]))
    localStorage.setItem("qf4", JSON.stringify(f))
  }, tools)
  await page.reload()
}

test("@phone the map starts close on the start camp, with only its two steps", async ({ page }) => {
  await mapAs(page, "nicotine")
  const map = page.locator("#app .w-map")
  await expect(map.locator(".mz5-s1")).toBeVisible()
  await expect(map.locator(".mz5-stop")).toHaveCount(2)
  await expect(map.locator('.mz5-stop.mz5-main[data-tool="beliefs"]')).toBeVisible()
})

test("@phone after both start steps the map zooms out once, to show the next step", async ({ page }) => {
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs", "past"])
  const map = page.locator("#app .w-map")
  await expect(map.locator(".mz5-rev")).toHaveCount(1)
  await expect(map.locator(".mz5-stop.mz5-main")).toHaveAttribute("data-tool", "how")
  await page.reload()
  await expect(map.locator(".mz5-s2")).toBeVisible()
  await expect(map.locator(".mz5-rev")).toHaveCount(0)
})

// His note (2026-12-21): "The character does not cross the bridge immediately when i go to the new world ... Make sure
// every step of the process makes sense, so the character moves with what is happening".
// How far (in screen pixels) the hero's feet are from the next step's marker; he stands just beside it.
const heroFromNext = (page: Page) =>
  page.evaluate(() => {
    const h = document.querySelector("#app .mz5-hero")!.getBoundingClientRect()
    const b = document.querySelector("#app .mz5-stop.mz5-main .mz5-badge")!.getBoundingClientRect()
    return Math.round(Math.hypot(h.x + h.width / 2 - (b.x + b.width / 2), h.bottom - b.bottom))
  })

test("@phone after the zoom-out the hero crosses the bridge to the next step", async ({ page }) => {
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs", "past"])
  await expect(page.locator("#app .mz5-rev")).toHaveCount(1)
  // he starts on the camp, far from the next step on the other island, and ends beside it
  expect(await heroFromNext(page)).toBeGreaterThan(100)
  // The page waits up to 9 s for the screen to be calm, then builds the bridge and walks him over it: on a slow
  // iPhone runner that passes 15 s.
  await expect.poll(() => heroFromNext(page), { timeout: 30000 }).toBeLessThan(40)
})

test("@phone back on the map the hero stands at the next step, not at the bridge", async ({ page }) => {
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs", "past"])
  await expect(page.locator("#app .mz5-rev")).toHaveCount(1)
  await page.reload() // the zoom-out plays once; this is the map after it
  await expect(page.locator("#app .mz5-s2.mz5-settled")).toBeVisible()
  await expect(page.locator("#app .mz5-rev")).toHaveCount(0)
  expect(await heroFromNext(page)).toBeLessThan(40)
})

// His note (2026-12-21): "why is the hero blacked out here". The map's hero is a copy of a hidden one; every colour it
// uses must be defined inside the map's hero itself, or a browser may paint it as a dark outline.
test("@phone the map's hero has his own colours, not the hidden copy's", async ({ page }) => {
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs", "past"])
  await page.reload()
  const borrowed = await page.evaluate(() => {
    const h = document.querySelector("#app .mz5-hero svg")!
    const ids = [...h.outerHTML.matchAll(/url\(#([^)]+)\)/g)].map((m) => m[1])
    return ids.filter((id) => !h.contains(document.getElementById(id)))
  })
  expect(borrowed).toEqual([])
})

// His note (2026-12-21): "we could make a cool animation where now the first island goes in the background, and he moves
// onto the next one, with the same 'plan it further on' being a visible tease. On each island, i also need to see each spot".
const isleWidth = (page: Page, i: number) =>
  page.evaluate((i) => document.querySelector(`#app .mz5-isle[data-isle="${i}"]`)!.getBoundingClientRect().width, i)

// His pick (21 Dec, "Glide"): "the planet youre currently on should be even more visible ... more in focus, and the past
// and future are like more distant islands". After the camp, How people quit is a stop on the bridge to Plan it.
test("@phone after the move on from the camp, the camp sits further off in the mist", async ({ page }) => {
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs", "past"])
  await expect(page.locator("#app .mz5-settled")).toBeVisible({ timeout: 30000 })
  await expect(page.locator('#app .mz5-isle[data-isle="0"]')).toHaveClass(/mz6-dist/)
  await expect(page.locator('#app .mz5-stop.mz5-main')).toHaveAttribute("data-tool", "how")
  await expect(page.locator('#app .mz5-stop[data-tool="beliefs"]')).toHaveClass(/mz5-back/)
  await expect(page.locator("#app .mz5-farname")).toContainText("Plan it")
})

test("@phone the Plan it island shows a stone for each of its steps, and the camera holds it", async ({ page }) => {
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs", "past", "how"])
  await expect(page.locator("#app .mz5-settled")).toBeVisible({ timeout: 30000 })
  for (const id of ["ifthen", "swaps", "weight", "symptoms", "date"]) {
    const stone = page.locator(`#app .mz5-stop[data-tool="${id}"]`)
    await expect(stone, id).toHaveAttribute("data-isle", "1")
    await expect(stone.locator(".mz5-badge"), id).toBeVisible()
  }
  await expect(page.locator('#app .mz5-stop.mz5-main')).toHaveAttribute("data-tool", "ifthen")
  await expect(page.locator('#app .mz5-isle[data-isle="1"]')).not.toHaveClass(/mz6-dist/)
  const mapWidth = await page.evaluate(() => document.querySelector("#app .mz5")!.getBoundingClientRect().width)
  expect(await isleWidth(page, 1), "his island fills most of the map's width").toBeGreaterThan(mapWidth * 0.6)
})

// His pick (21 Dec, proposal 1): Start day 1 is a gate on the bridge with his date on it, shut until day 1; the options
// (Craving now, Today's lesson, Check-in, Had a slip?) stand around Your record on one hub island, "Your day", and are
// never "the next step".
test("@phone with day 1 ahead the gate is the next step, shows his date, and the hub waits behind it", async ({ page }) => {
  await mapAs(page, "nicotine")
  await page.evaluate(() => {
    const f = JSON.parse(localStorage.getItem("qf4") || "{}")
    const d = new Date()
    d.setDate(d.getDate() + 9)
    f.when = "own"
    f.dateOwn = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    localStorage.setItem("qf4", JSON.stringify(f))
  })
  await markDone(page, ["beliefs", "past", "how", "ifthen", "swaps", "weight", "symptoms", "date"])
  await expect(page.locator("#app .mz5-settled")).toBeVisible({ timeout: 30000 })
  const gate = page.locator('#app .mz5-stop.mz5-main[data-tool="day1"]')
  await expect(gate).toContainText(/Opens \d+ \w+/)
  await expect(page.locator("#app .mz6-gate:not(.mz6-open)")).toHaveCount(1)
  await expect(page.locator('#app .mz5-stop[data-tool="sos"]')).toBeDisabled()
  await expect(page.getByTestId("next-step")).toContainText("Start day 1")
})

test("@phone once day 1 has started, the next step is Your day's middle, even after Craving now was used", async ({ page }) => {
  await mapAs(page, "nicotine")
  await page.evaluate(() => {
    const f = JSON.parse(localStorage.getItem("qf4") || "{}")
    const d = new Date()
    f.start = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`
    localStorage.setItem("qf4", JSON.stringify(f))
  })
  await markDone(page, ["beliefs", "past", "how", "ifthen", "swaps", "weight", "symptoms", "date", "sos", "lesson"])
  await expect(page.locator("#app .mz5-settled")).toBeVisible({ timeout: 30000 })
  await expect(page.locator("#app .mz5-stop.mz5-main")).toHaveAttribute("data-tool", "record")
  await expect(page.getByTestId("next-step")).toContainText("Your record")
  await expect(page.locator("#app .mz6-gate.mz6-open")).toHaveCount(1)
  for (const id of ["sos", "lesson", "checkin", "slip"]) await expect(page.locator(`#app .mz5-stop[data-tool="${id}"]`), id).toBeEnabled()
})

// His note (2026-12-21): "it skipped a step, since i had already used the craving now tool, that should not happen".
// A step of the path used early (What you'll feel before the If-then plan) is not a step walked: the map still takes him
// to the If-then plan, and later to What you'll feel in its place.
test("@phone a step used early is not skipped: the map still takes him to it", async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0 // the page ignores a tap in a screen's first moment
  })
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs", "past", "how"])
  await expect(page.locator("#app .mz5-settled")).toBeVisible({ timeout: 30000 })
  await page.locator('#app .mz5-stop[data-tool="symptoms"] .mz5-badge').click()
  await expect(page.getByRole("heading", { name: /What you.ll feel/ }).first()).toBeVisible()
  await page.locator("button.mw").click()
  await expect(page.locator("#app .w-map")).toBeVisible()
  await expect(page.locator("#app .mz5-stop.mz5-main")).toHaveAttribute("data-tool", "ifthen")
  await expect(page.locator('#app .mz5-stop[data-tool="symptoms"]')).not.toHaveClass(/mz5-done/)
})

// Coming back from a step can level the hero up; the level-up scene covers the map. The zoom-out waits for it to close,
// so it is not played unseen behind it. (Back from Your story with only Beliefs done crosses a level.)
test("@phone the zoom-out waits until the level-up scene has closed", async ({ page }) => {
  await mapAs(page, "nicotine")
  await markDone(page, ["beliefs"])
  await page.locator('#app .mz5-stop[data-tool="past"] .mz5-badge').click()
  await expect(page.locator("#app .mz5")).toHaveCount(0)
  await page.evaluate(() => {
    ;(window as unknown as { __qfDebug: () => { S: { seen: Record<string, boolean> } } }).__qfDebug().S.seen.past = true
  })
  await page.locator("#app").getByRole("button", { name: "Menu", exact: true }).click()
  const levelUp = page.locator(".hx-ov")
  await expect(levelUp).toBeVisible()
  await expect(page.locator("#app .mz5-rev.mz5-hold")).toHaveCount(1)
  await levelUp.click() // "Tap to skip"
  await expect(page.locator("#app .mz5-hold")).toHaveCount(0)
})

// The islands show the start, the next step and the place after it; every other tool stays one tap away.
test("@phone All places shows every place, and Craving now? opens from it", async ({ page }) => {
  await mapAs(page, "nicotine")
  await page.getByTestId("map-all").click()
  const map = page.locator("#app .w-map")
  await map.locator(".w-lm", { hasText: "Your day" }).click()
  await expect(map.locator(".w-region").getByRole("button", { name: /Craving now\?/ })).toBeVisible()
})

// ---- His notes of 2026-12-20: after the rating screens he picks up to 5 beliefs; they go first in the book ----
// A saved user on the last rating screen ("In your own words"), as if he had rated every belief the way `rating` says.
async function onLastRating(
  page: Page,
  rating: (id: string, i: number) => number,
  extra: { own8?: { t: string; n: number }[]; pick7?: unknown; pick7For?: string } = {},
) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await skipSaveOffer(page)
  await page.goto("/quit")
  await page.evaluate(
    ({ ratingSrc, extra }) => {
      const data = JSON.parse(document.getElementById("qfdata")!.textContent!) as {
        helps: { cards: { id: string }[] }
        others: { beliefs: { id: string }[] }
      }
      const rate = new Function("id", "i", `return (${ratingSrc})(id, i)`) as (id: string, i: number) => number
      const rated = (ids: string[]) => Object.fromEntries(ids.map((id, i) => [id, rate(id, i)]))
      const saved = {
        rv: 2, add: "nicotine", prods: ["cigarettes"], amtDone: true, tool: "beliefs", at: "own8",
        rate: rated(data.helps.cards.map((c) => c.id)),
        orate: rated(data.others.beliefs.map((b) => b.id)),
        own8: extra.own8 ?? [],
        ...(extra.pick7 === undefined ? {} : { pick7: extra.pick7 }),
        ...(extra.pick7For === undefined ? {} : { pick7For: extra.pick7For }),
      }
      localStorage.setItem("qf4", JSON.stringify(saved))
    },
    { ratingSrc: rating.toString(), extra },
  )
  await page.reload()
  await expect(page.getByTestId("own8-input")).toBeVisible()
}
// The pick screen's Next, tapped until the screen is there (the page ignores a tap in a screen's first moment).
const toPickScreen = async (page: Page) =>
  expect(async () => {
    if (await page.getByTestId("pick7-count").isVisible()) return
    await page.getByTestId("next").click({ timeout: 5000 })
    await expect(page.getByTestId("pick7-count")).toBeVisible({ timeout: 3000 })
  }).toPass({ timeout: 30000 })
const rows = (page: Page) => page.getByTestId("pick7-row")
const rowWith = (page: Page, text: string) => rows(page).filter({ hasText: text })

test("@phone the pick screen lists only the beliefs rated 4 or 5", async ({ page }) => {
  // relax and cope are the 4 and the 5; every other belief is a 3, except "feel good", which is a 2
  await onLastRating(page, (id) => ({ relax: 4, cope: 5, enjoy: 2 })[id as "relax"] ?? 3)
  await toPickScreen(page)
  await expect(rows(page)).toHaveText([/cope with stress and anxiety/, /helps me relax/])
})

test("@phone his own words rated 4 or 5 are on the pick list, marked, and the ones rated lower are not", async ({ page }) => {
  await onLastRating(page, () => 3, { own8: [{ t: "It is my only break.", n: 5 }, { t: "It is fine.", n: 2 }] })
  await toPickScreen(page)
  await expect(rows(page)).toHaveCount(1)
  await expect(rows(page).first()).toContainText("It is my only break.")
  await expect(rows(page).first()).toContainText("your words")
})

// His ask (2026-12-30): the "In your own words" screen becomes a page in a book, "beliefs that the user rated 4 or 5 each
// be a bulletpoint", with a line at the top for new ones, "which each becomes a new bulletpoint".
const pageLines = (page: Page) => page.getByTestId("belief-page").getByRole("listitem")

test("@phone the beliefs page lists what he rated 4 or 5, strongest first", async ({ page }) => {
  await onLastRating(page, (id) => ({ relax: 4, cope: 5, enjoy: 2 })[id as "relax"] ?? 3)
  await expect(page.getByRole("heading", { name: "Beliefs currently keeping me addicted" })).toBeVisible()
  await expect(pageLines(page)).toHaveText([/cope with stress and anxiety/, /helps me relax/])
})

test("@phone a belief he writes becomes the top line of the page, and Remove takes it off", async ({ page }) => {
  await onLastRating(page, (id) => (id === "relax" ? 4 : 3))
  await page.getByTestId("own8-input").fill("It is my only break")
  await page.getByTestId("own8-add").click()
  await expect(pageLines(page)).toHaveText([/It is my only break/, /helps me relax/])
  await expect(page.getByTestId("own8-input")).toHaveValue("")
  await page.getByRole("button", { name: "Remove: It is my only break" }).click()
  await expect(pageLines(page)).toHaveText([/helps me relax/])
})

test("@phone a belief he writes on the page can be picked on the next screen without rating it", async ({ page }) => {
  await onLastRating(page, () => 3)
  await page.getByTestId("own8-input").fill("It is my only break")
  await page.getByTestId("own8-input").press("Enter")
  await toPickScreen(page)
  await expect(rows(page)).toHaveText([/It is my only break/])
})

test("@phone Next keeps a belief he typed without tapping Add", async ({ page }) => {
  await onLastRating(page, () => 3)
  await page.getByTestId("own8-input").fill("It is my only break")
  await toPickScreen(page)
  await expect(rows(page)).toHaveText([/It is my only break/])
})

test("@phone a belief of his own that he once rated low is on the page, so he can remove it", async ({ page }) => {
  await onLastRating(page, () => 3, { own8: [{ t: "It is my only break", n: 3 }] })
  await page.getByRole("button", { name: "Remove: It is my only break" }).click()
  await expect(page.getByText("It is my only break")).toHaveCount(0)
})

test("@phone writing a picked belief again in other capitals keeps it picked", async ({ page }) => {
  await onLastRating(page, () => 3, { own8: [{ t: "it is my only break", n: 5 }], pick7: ["w:it is my only break"], pick7For: "nicotine" })
  await page.getByTestId("own8-input").fill("It is my only BREAK")
  await page.getByTestId("own8-add").click()
  await toPickScreen(page)
  await expect(rows(page).first()).toHaveAttribute("aria-pressed", "true")
})

test("@phone the beliefs page fits every phone screen when he believes everything and wrote 5 himself", async ({ page }) => {
  const own8 = ["a", "b", "c", "d", "e"].map((x) => ({ t: `My own belief ${x}, which is a longer line so that it wraps on a small phone.`, n: 5 }))
  await onLastRating(page, () => 5, { own8 })
  for (const phone of PHONES) {
    await page.setViewportSize(phone)
    await expect
      .poll(() => page.evaluate(() => Math.ceil(document.querySelector("#app .foot")!.getBoundingClientRect().bottom + window.scrollY - window.innerHeight)), { message: phone.name })
      .toBeLessThanOrEqual(0)
  }
})

test("@phone he can pick 5 beliefs and not a sixth, and a tap on a picked one takes it off", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  const count = page.getByTestId("pick7-count")
  await expect(count).toHaveText("0 of 5 picked")
  for (let i = 0; i < 5; i++) await rows(page).nth(i).click()
  await expect(count).toHaveText("5 of 5 picked")
  await rows(page).nth(5).click()
  await expect(rows(page).nth(5)).toHaveAttribute("aria-pressed", "false")
  await expect(count).toContainText("That’s 5")
  await rows(page).nth(2).click()
  await expect(rows(page).nth(2)).toHaveAttribute("aria-pressed", "false")
  await expect(count).toHaveText("4 of 5 picked")
})

test("@phone after picking he goes straight on to the map with the book, no questions in between", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  await rowWith(page, "helps me relax").click()
  await backToMap(page)
  await expect(page.getByRole("button", { name: "Open your book" })).toBeVisible()
})

test("@phone the picked beliefs come first in the book, in the order picked", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  await rowWith(page, "helps me reward myself").click()
  await rowWith(page, "helps me relax").click()
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  const book = page.getByRole("dialog", { name: "Your book" })
  await expect(book.locator("h3.b7-cht").first()).toHaveText("The ones you believe most")
  await expect(book.locator(".b7-ch").first().locator("article h4")).toHaveText(["Smoking helps me reward myself", "Smoking helps me relax"])
})

// His notes of 2026-12-26: "i dont like this part of the book. We need a different way of showing it" (a health bar per
// belief) and "these chapters can also look better". Both became one list of chapter cards.
test("@phone the first chapter card names his picks, in the order picked", async ({ page }) => {
  await onLastRating(page, (id) => (id === "relax" ? 4 : 5))
  await toPickScreen(page)
  await rowWith(page, "helps me relax").click()
  await rowWith(page, "helps me feel good").click()
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  const first = page.getByRole("dialog", { name: "Your book" }).getByTestId("book-chapter").first()
  await expect(first).toContainText("The ones you believe most")
  await expect(first.locator(".bc-pick")).toHaveText(["Relax", "Feel good"])
})

test("@phone a tap on a chapter card opens that chapter", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  await rowWith(page, "helps me relax").click()
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  const book = page.getByRole("dialog", { name: "Your book" })
  const third = book.locator("h3.b7-cht").nth(2)
  await expect(third).not.toBeInViewport()
  await book.getByTestId("book-chapter").nth(2).click()
  await expect(third).toBeInViewport()
})

test("@phone a belief he picked shows once in the book, not again in its old chapter", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  await rowWith(page, "helps me relax").click()
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  await expect(page.getByRole("dialog", { name: "Your book" }).locator("article h4", { hasText: /^Smoking helps me relax$/ })).toHaveCount(1)
})

test("@phone with no picks the book is as it was, with no picks chapter", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  await expect(page.getByRole("dialog", { name: "Your book" }).locator("h3.b7-cht", { hasText: "The ones you believe most" })).toHaveCount(0)
})

test("@phone nothing rated 4 or 5 and no words of his own: the last rating screen goes straight to the map", async ({ page }) => {
  await onLastRating(page, () => 3)
  await backToMap(page)
  await expect(page.getByTestId("pick7-count")).toHaveCount(0)
})

test("@phone the picks are saved with the answers when he goes on", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  await rowWith(page, "helps me relax").click()
  await rowWith(page, "helps me cope with stress").click()
  await backToMap(page)
  const saved = await page.evaluate(() => (JSON.parse(localStorage.getItem("qf4")!) as { pick7: string[] }).pick7)
  expect(saved).toEqual(["relax", "cope"])
})

test("@phone a save from before the pick screen (no picks) opens with nothing picked", async ({ page }) => {
  await onLastRating(page, () => 5)
  await toPickScreen(page)
  await expect(page.getByTestId("pick7-count")).toHaveText("0 of 5 picked")
})

test("@phone a damaged list of picks in a save keeps only the beliefs he can still pick, at most 5", async ({ page }) => {
  await onLastRating(page, (id) => (id === "reward" || id === "cope" || id === "relax" ? 5 : 3), {
    pick7: ["relax", "nonsense", 7, null, "relax", "enjoy", "cope", "a", "b", "c", "d"],
  })
  await toPickScreen(page)
  await expect(page.getByTestId("pick7-count")).toHaveText("2 of 5 picked")
  await expect(rowWith(page, "helps me relax")).toHaveAttribute("aria-pressed", "true")
  await expect(rowWith(page, "helps me cope with stress")).toHaveAttribute("aria-pressed", "true")
})

test("@phone picks made for another addiction are not carried over to this one", async ({ page }) => {
  await onLastRating(page, () => 5, { pick7: ["relax", "cope"], pick7For: "alcohol" })
  await toPickScreen(page)
  await expect(page.getByTestId("pick7-count")).toHaveText("0 of 5 picked")
})

test("@phone his own words with a line break in them can be picked and lead the book", async ({ page }) => {
  await onLastRating(page, () => 3, { own8: [{ t: "First line\nsecond line", n: 5 }] })
  await toPickScreen(page)
  await rows(page).first().click()
  await backToMap(page)
  await page.getByRole("button", { name: "Open your book" }).click()
  const book = page.getByRole("dialog", { name: "Your book" })
  await expect(book.locator("h3.b7-cht").first()).toHaveText("The ones you believe most")
  await expect(book.locator(".b7-ch").first().locator("article h4")).toContainText(["First line"])
})

test("@phone a pick list that is not even a list is ignored", async ({ page }) => {
  await onLastRating(page, () => 5, { pick7: "relax" })
  await toPickScreen(page)
  await expect(page.getByTestId("pick7-count")).toHaveText("0 of 5 picked")
})

// His rule: every screen fits one phone screen, small phones too. The list is the longest it can be (every belief rated
// 5, five of his own); it scrolls inside the screen, so Back and Next stay on screen and the page itself does not scroll.
const PICK_PHONES = [
  { name: "360x640", width: 360, height: 640 },
  { name: "320x568", width: 320, height: 568 },
  { name: "390x844", width: 390, height: 844 },
]
for (const phone of PICK_PHONES) {
  test(`@phone the pick screen fits one phone screen at ${phone.name}`, async ({ page }) => {
    await page.setViewportSize(phone)
    const own8 = ["a", "b", "c", "d", "e"].map((x) => ({ t: `My own belief ${x}, which is a longer line so that it wraps on a small phone.`, n: 5 }))
    await onLastRating(page, () => 5, { own8 })
    await toPickScreen(page)
    await expect(rows(page).first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    const fit = await page.evaluate(() => {
      const foot = document.querySelector("#app .foot")!.getBoundingClientRect()
      return { footBottom: Math.ceil(foot.bottom), height: window.innerHeight, pageScrolls: document.documentElement.scrollHeight > window.innerHeight + 1 }
    })
    expect(fit.footBottom, "Back and Next end inside the screen").toBeLessThanOrEqual(fit.height)
    expect(fit.pageScrolls, "the page itself does not scroll").toBe(false)
  })
}
