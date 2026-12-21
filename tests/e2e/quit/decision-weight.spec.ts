/**
 * "GIVE YOUR DECISION WEIGHT" AND "YOUR DECISION AND QUIT DATE" ON /quit.
 *
 * His asks (19-20 Dec): build the weight step in place of "What will help you", for every addiction; the decision
 * "should come quite late", together with the quit date, after "What you'll feel"; and (his note, 20 Dec) "it seems the
 * decision here is preset?": the decision is the user's own, nothing pre-filled as if they had already decided.
 * Nothing in the page takes or holds money: the charity hold is an idea whose wish is saved (Plans/quit-finish.md, 0s2).
 *
 * The page (`public/quit-tool.html`) keeps its answers under the storage key "qf4"; picking the addiction there opens
 * the page for that user. Its own screen list (part of its hidden review panel) opens any screen directly.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT } from "../fixtures/test"

test.use({ storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

type UserType = { add: string; prods: string[] }

/** Open the page as a user type, on the map, with the tap-guard off (it ignores a tap in a screen's first moment). */
async function openAs(page: Page, user: UserType, extra: Record<string, unknown> = {}) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => {
    sessionStorage.setItem("quit-offer", "1")
    ;(window as unknown as { __tapGuard: number }).__tapGuard = 0
  })
  await page.goto("/quit")
  await page.evaluate(
    ({ user, extra }) => localStorage.setItem("qf4", JSON.stringify({ ...user, at: "menu", amtDone: true, ...extra })),
    { user, extra },
  )
  await page.reload()
  await expect(page.locator("#app .mrow").first()).toBeAttached()
  return page.locator("#app")
}

const openScreen = (page: Page, key: string) =>
  page.evaluate((k) => {
    window.scrollTo(0, 0)
    document.querySelector<HTMLButtonElement>(`.map button[data-k="${k}"]`)!.click()
  }, key)

/** Every user type the page knows, read from the page's own data (a new type is checked without editing this file). */
async function userTypes(page: Page): Promise<UserType[]> {
  await page.goto("/quit")
  return page.evaluate(() => {
    const data = JSON.parse(document.getElementById("qfdata")!.textContent!) as { add: Record<string, { prods?: { id: string }[] }> }
    return Object.entries(data.add).flatMap(([add, a]) => (a.prods?.length ? a.prods.map((p) => ({ add, prods: [p.id] })) : [{ add, prods: [] as string[] }]))
  })
}

const rowNames = (page: Page) => page.locator("#app .mrow b").allTextContents()

test("@phone the map lists the weight step, What you'll feel, then the decision and quit date, in that order", async ({ page }) => {
  await openAs(page, { add: "nicotine", prods: ["vape"] })
  const names = await rowNames(page)
  const at = (n: string) => names.indexOf(n)
  expect(at("If-then plan")).toBeGreaterThanOrEqual(0)
  expect(at("Give your decision weight")).toBe(at("If-then plan") + 1)
  expect(at("What you'll feel, and when")).toBe(at("Give your decision weight") + 1)
  expect(at("Your decision and quit date")).toBe(at("What you'll feel, and when") + 1)
})

test("@phone What will help you is gone from the map, and the three grey placeholders its cards replace with it", async ({ page }) => {
  await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  const names = await rowNames(page)
  for (const gone of ["What will help you", "Clear-out list", "Tell someone", "Money on the line"]) expect(names).not.toContain(gone)
})

test("@phone a visit saved inside the old What will help you step opens the map", async ({ page }) => {
  await openAs(page, { add: "nicotine", prods: ["vape"] }, { at: "aids", tool: "aids" })
  await expect(page.locator("#app").getByRole("heading", { name: /^Quit nicotine/ })).toBeVisible()
})

test("@phone every user type gets the six cards, with its own words", async ({ page }) => {
  test.setTimeout(120_000)
  const types = await userTypes(page)
  expect(types.length, "the page lists its user types").toBeGreaterThan(10)
  for (const t of types) {
    const app = await openAs(page, t)
    await openScreen(page, "wcards")
    await expect(app.getByRole("heading", { name: "Give your decision weight" }), `${t.add}/${t.prods.join("+")}`).toBeVisible()
    await expect(app.locator(".wx-card")).toHaveCount(6)
    await app.getByRole("button", { name: /Get real help/ }).click()
    // Each user type has its own help buttons: at least one besides "Done".
    expect(await app.locator(".wx-sheet .chip").count(), `${t.add}/${t.prods.join("+")} help buttons`).toBeGreaterThan(0)
  }
})

test("@phone the cards, the slip plan and the decision fit one phone screen, on every user type and phone", async ({ page }) => {
  test.setTimeout(240_000)
  const types = await userTypes(page)
  const phones = [
    { w: 320, h: 568 },
    { w: 360, h: 640 },
    { w: 375, h: 548 },
    { w: 390, h: 664 },
  ]
  const tooTall: string[] = []
  let checked = 0
  for (const t of types) {
    await openAs(page, t)
    for (const ph of phones) {
      await page.setViewportSize({ width: ph.w, height: ph.h })
      for (const k of ["wcards", "wslip", "decide"]) {
        await openScreen(page, k)
        await expect(page.locator("#app .foot")).toBeVisible()
        // Where the Back and Next row ends, against the bottom of the screen (positive = he has to scroll).
        const over = await page.evaluate(() => Math.ceil(document.querySelector("#app .foot")!.getBoundingClientRect().bottom + window.scrollY - window.innerHeight))
        const sideways = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
        checked++
        if (over > 0 || sideways) tooTall.push(`${t.add}/${t.prods.join("+") || "-"} ${ph.w}x${ph.h} ${k}: ${over}px too tall${sideways ? ", sideways scroll" : ""}`)
      }
    }
  }
  expect(checked, "screens were measured").toBeGreaterThan(150)
  expect(tooTall, "screens that need scrolling on a phone").toEqual([])
})

test("@phone the decided card comes first and starts ticked (his ask, 21 Dec), so Next is open", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "wcards")
  const first = app.locator(".wx-card").first()
  await expect(first).toHaveAttribute("data-id", "decided")
  await expect(first).toHaveAttribute("aria-pressed", "true")
  await expect(app.getByTestId("next")).toBeEnabled()
})

test("@phone with the decided card unticked, Next waits for one card", async ({ page }) => {
  const app = await openAs(page, { add: "weed", prods: ["joint"] })
  await openScreen(page, "wcards")
  await app.locator('.wx-card[data-id="decided"]').click()
  await expect(app.locator('.wx-card[data-id="decided"]')).toHaveAttribute("aria-pressed", "false")
  await expect(app.getByTestId("next")).toBeDisabled()
  await app.getByRole("button", { name: /Something new/ }).click()
  await app.getByRole("textbox", { name: "Something new" }).fill("I tell my brother")
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.getByTestId("next")).toBeEnabled()
})

test("@phone the tell card writes a message with the name typed, and ticks", async ({ page }) => {
  const app = await openAs(page, { add: "porn", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Tell someone/ }).click()
  await app.getByPlaceholder("Who? A first name").fill("Sam")
  await expect(app.locator(".wx-msg")).toContainText("Hey Sam, I'm quitting porn")
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.locator('.wx-card[data-id="tell"]')).toHaveAttribute("aria-pressed", "true")
})

test("@phone the charity hold is an idea: tapping it saves a wish, sends nothing and ticks no card", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  const sent: string[] = []
  page.on("request", (r) => {
    if (r.method() !== "GET") sent.push(`${r.method()} ${new URL(r.url()).pathname}`)
  })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Put money on it/ }).click()
  const idea = app.getByTestId("charity-idea")
  await idea.click()
  await expect(idea).toHaveAttribute("aria-pressed", "true")
  await expect(app.locator(".wx-sheet")).toContainText("Nothing is charged or held here")
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.locator('.wx-card[data-id="money"]')).toHaveAttribute("aria-pressed", "false")
  expect(sent).toEqual([])
})

test("@phone a gambler is offered no charity hold and no money kept by a friend", async ({ page }) => {
  const app = await openAs(page, { add: "gambling", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Put money on it/ }).click()
  await expect(app.getByTestId("charity-idea")).toHaveCount(0)
  await expect(app.locator(".wx-sheet .chip", { hasText: "friend" })).toHaveCount(0)
})

test("@phone a drinker's real-help card carries the doctor line", async ({ page }) => {
  const app = await openAs(page, { add: "alcohol", prods: ["drink"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Get real help/ }).click()
  await expect(app.locator(".wx-sheet")).toContainText("Heavy daily drinkers: see a doctor before you stop")
})

test("@phone a weed user's clear-out card names weed things, not packs or vapes", async ({ page }) => {
  const app = await openAs(page, { add: "weed", prods: ["joint"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Clear it out/ }).click()
  await expect(app.locator(".wx-sheet")).toContainText("Throw out the stash, papers and grinder")
  await expect(app.locator(".wx-sheet")).not.toContainText(/pack|vape|nicotine/i)
})

test("@phone the slip plan offers a quitline to a smoker and not to a porn user", async ({ page }) => {
  let app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  await openScreen(page, "wslip")
  await expect(app.getByRole("button", { name: "Call a quitline" })).toBeVisible()
  app = await openAs(page, { add: "porn", prods: [] })
  await openScreen(page, "wslip")
  await expect(app.getByRole("button", { name: "Call a quitline" })).toHaveCount(0)
  await expect(app.getByRole("button", { name: "Make the blocker stricter" })).toBeVisible()
})

test("@phone his line is on the slip plan", async ({ page }) => {
  const app = await openAs(page, { add: "gaming", prods: [] })
  await openScreen(page, "wslip")
  await expect(app.getByText("Having a plan for a slip is just smart strategy")).toBeVisible()
})

test("@phone the decision box starts empty: nothing is pre-filled, and Next waits for the user's words", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "decide")
  await expect(app.locator("#wx-dec")).toHaveValue("")
  await expect(app.getByTestId("next")).toBeDisabled()
})

test("@phone tapping a starting line puts it in the box to be edited, and the lines step aside once the words are the user's own", async ({ page }) => {
  const app = await openAs(page, { add: "alcohol", prods: ["drink"] })
  await openScreen(page, "decide")
  await app.getByRole("button", { name: /^I’ve decided/ }).click()
  await expect(app.locator("#wx-dec")).toHaveValue("I’ve decided. I’m done with drinking.")
  await expect(app.getByTestId("next")).toBeEnabled()
  await app.locator("#wx-dec").pressSequentially(" For my kids.")
  await expect(app.locator("#wx-dec")).toHaveValue("I’ve decided. I’m done with drinking. For my kids.")
  await expect(app.getByRole("button", { name: /^I’ve decided/ })).toBeHidden()
})

test("@phone the decision goes on to the quit date and is shown there in the user's words", async ({ page }) => {
  const app = await openAs(page, { add: "gaming", prods: [] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I get my evenings back.")
  await app.getByTestId("next").click()
  await expect(app.getByRole("heading", { name: "Your quit date" })).toBeVisible()
  await expect(app.locator(".wx-yours")).toContainText("I get my evenings back.")
})

test("@phone opening Your decision and quit date starts at the decision", async ({ page }) => {
  const app = await openAs(page, { add: "phone", prods: [] })
  // The map draws the places; the page keeps its menu rows beside it, and a tap on one opens that tool.
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.mrow[data-tool="date"]')!.click())
  await expect(app.getByRole("heading", { name: "Make your decision" })).toBeVisible()
})

test("@phone someone not ready to decide can go straight to the quit date", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["pouches"] })
  await openScreen(page, "decide")
  await app.getByRole("button", { name: "I’m not ready to decide" }).click()
  await expect(app.getByRole("heading", { name: "Your quit date" })).toBeVisible()
})

test("@phone the decision is kept: typed words survive a reload", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("From today I stop for good.")
  await page.reload()
  await expect(page.locator("#app #wx-dec")).toHaveValue("From today I stop for good.")
})

test("@phone the slip plan the user made is shown where a slip is saved", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] }, { wt: { slip: ["Start again right away"], slipOwn: "Call my sister" } })
  await openScreen(page, "slipdone")
  await expect(app.locator(".wx-plan")).toContainText("Your plan for a slip: Start again right away · Call my sister")
})

test("@phone the slip plan's first pick stays when the name is typed later", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] }, { wt: { slip: ["tell"], name: "Sam" } })
  await openScreen(page, "slipdone")
  await expect(app.locator(".wx-plan")).toContainText("Tell Sam")
})

test("@phone a starting line for one addiction is not carried over as the decision of another", async ({ page }) => {
  const app = await openAs(page, { add: "alcohol", prods: ["drink"] }, { wt: { dec: "I’ve decided. I’m done with nicotine." } })
  await openScreen(page, "decide")
  await expect(app.locator("#wx-dec")).toHaveValue("")
})

test("@phone words the user wrote are kept when the addiction is another one", async ({ page }) => {
  const app = await openAs(page, { add: "alcohol", prods: ["drink"] }, { wt: { dec: "My own words." } })
  await openScreen(page, "decide")
  await expect(app.locator("#wx-dec")).toHaveValue("My own words.")
})

test("@phone a card sheet left open does not come back when the user returns", async ({ page }) => {
  const app = await openAs(page, { add: "porn", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Get real help/ }).click()
  await expect(app.locator(".wx-sheet")).toBeVisible()
  await openScreen(page, "wslip")
  await openScreen(page, "wcards")
  await expect(app.locator(".wx-sheet")).toHaveCount(0)
})

test("@phone a message that could not be copied is not counted as sent", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("no")) } }))
  const app = await openAs(page, { add: "porn", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Tell someone/ }).click()
  await app.getByRole("button", { name: "Copy the message" }).click()
  await expect(app.getByRole("button", { name: /Could not copy/ })).toBeVisible()
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.locator('.wx-card[data-id="tell"]')).toHaveAttribute("aria-pressed", "false")
})
