/**
 * "GIVE YOUR DECISION WEIGHT" AND "YOUR DECISION AND QUIT DATE" ON /quit.
 * (21 Dec: day 1 is picked on the decision screen; the craving line is a popup after Next.)
 *
 * His asks (19-20 Dec): build the weight step in place of "What will help you", for every addiction; the decision
 * "should come quite late", together with the quit date, after "What you'll feel"; and (his note, 20 Dec) "it seems the
 * decision here is preset?": the decision is the user's own, nothing pre-filled as if they had already decided.
 * Nothing in the page takes or holds money: someone who slips gives to the charity on its own page (Plans/quit-finish.md, 0s2).
 *
 * The page (`public/quit-tool.html`) keeps its answers under the storage key "qf4"; picking the addiction there opens
 * the page for that user. Its own screen list (part of its hidden review panel) opens any screen directly.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 360, height: 640 } })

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

/** Coaching is hidden until he opens it; `quit-coach` is the preview's switch (js/22-coach.js). */
const coachingOpen = (page: Page) => page.addInitScript(() => sessionStorage.setItem("quit-coach", "1"))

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

// His pick (21 Dec, proposal 1): Your swaps (the 80% exercise) comes between the If-then plan and the weight step.
test("@phone the map lists Your swaps, the weight step, What you'll feel, then the decision and quit date, in that order", async ({ page }) => {
  await openAs(page, { add: "nicotine", prods: ["vape"] })
  const names = await rowNames(page)
  const at = (n: string) => names.indexOf(n)
  expect(at("If-then plan")).toBeGreaterThanOrEqual(0)
  expect(at("Your swaps")).toBe(at("If-then plan") + 1)
  expect(at("Give your decision weight")).toBe(at("Your swaps") + 1)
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

test("@phone picking money to a charity ticks the card and sends no payment", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  const sent: string[] = []
  page.on("request", (r) => {
    if (r.method() !== "GET") sent.push(`${r.method()} ${new URL(r.url()).pathname}`)
  })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Put money on it/ }).click()
  await app.getByTestId("charity-pick").click()
  await expect(app.locator(".wx-sheet")).toContainText("Nothing is charged or held here")
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.locator('.wx-card[data-id="money"]')).toHaveAttribute("aria-pressed", "true")
  expect(sent).toEqual([])
})

test("@phone after a slip, someone who picked a charity gets its own pages to give on, without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] }, {
    wt: { give: true, slip: ["tell"] },
    slip: { when: "yest", where: "Stressed after a work call", voice: "Just one will not hurt" },
  })
  await openScreen(page, "slipdone")
  const give = app.getByTestId("charity-give")
  await expect(give).toContainText("You chose to give")
  await expect(give.getByRole("link", { name: /Ukraine/ })).toHaveAttribute("href", "https://www.icrc.org/en/donate/ukraine")
  await expect(give.getByRole("link", { name: /Gaza/ })).toHaveAttribute("href", "https://www.icrc.org/en/donate/israelgaza")
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(1)
})

test("@phone after a slip, someone who picked no charity is not asked for money", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] }, { wt: { slip: ["tell"] } })
  await openScreen(page, "slipdone")
  await expect(app.locator(".wx-plan")).toBeVisible()
  await expect(app.getByTestId("charity-give")).toHaveCount(0)
})

// His note, 26 Dec: links to give money, "i had not chosen charity". Before 25 Dec the tick (`charity`) only saved a wish.
test("@phone after a slip, an old saved wish for a charity hold does not ask for money", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] }, { wt: { charity: true, slip: ["tell"] } })
  await openScreen(page, "slipdone")
  await expect(app.locator(".wx-plan")).toBeVisible()
  await expect(app.getByTestId("charity-give")).toHaveCount(0)
})

test("@phone a gambler is offered no charity and no money kept by a friend", async ({ page }) => {
  const app = await openAs(page, { add: "gambling", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Put money on it/ }).click()
  await expect(app.getByTestId("charity-pick")).toHaveCount(0)
  await expect(app.locator(".wx-sheet .chip", { hasText: "friend" })).toHaveCount(0)
})

test("@phone a drinker's real-help card carries the doctor line", async ({ page }) => {
  const app = await openAs(page, { add: "alcohol", prods: ["drink"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Get real help/ }).click()
  await expect(app.locator(".wx-sheet")).toContainText("Heavy daily drinkers: see a doctor before you stop")
})

// His note, 21 Dec: "Clear it out" showed the trigger with a line through it, but "we cannot clear out coffee, a break or
// stress, so you built this wrong". It now offers things a person can take out or change: what they use, the way to get it, the path.
test("@phone a weed user's surroundings card offers weed things to take out, not packs or vapes", async ({ page }) => {
  const app = await openAs(page, { add: "weed", prods: ["joint"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Change your surroundings/ }).click()
  await expect(app.locator(".wx-sheet")).toContainText("The stash, papers, grinder and pipe")
  await expect(app.locator(".wx-sheet")).toContainText("Delete your dealer’s number and chats")
  await expect(app.locator(".wx-sheet")).not.toContainText(/pack|vape|nicotine/i)
})

test("@phone the surroundings card has no picture of a trigger crossed out, and no feeling to clear", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Change your surroundings/ }).click()
  const sheet = app.locator(".wx-sheet")
  await expect(sheet.locator(".wx-loop")).toHaveCount(0)
  await expect(sheet).not.toContainText(/coffee|stress|trigger/i)
  await expect(sheet.getByRole("heading", { name: "Take it out" })).toBeVisible()
  await expect(sheet.getByRole("heading", { name: "Make it harder to get" })).toBeVisible()
  await expect(sheet.getByRole("heading", { name: "Change your path" })).toBeVisible()
})

test("@phone a vaper is offered chargers and pods, a drinker bottles, a gambler a betting block", async ({ page }) => {
  for (const [user, words] of [
    [{ add: "nicotine", prods: ["vape"] }, "The chargers"],
    [{ add: "alcohol", prods: ["drink"] }, "No “emergency” bottle"],
    [{ add: "gambling", prods: [] }, "A blocker on betting sites and apps"],
  ] as const) {
    const app = await openAs(page, { ...user, prods: [...user.prods] })
    await openScreen(page, "wcards")
    await app.getByRole("button", { name: /Change your surroundings/ }).click()
    await expect(app.locator(".wx-sheet")).toContainText(words)
  }
})

test("@phone tapping something in the surroundings card ticks the card", async ({ page }) => {
  const app = await openAs(page, { add: "porn", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Change your surroundings/ }).click()
  await app.getByRole("button", { name: "Phone charges outside the bedroom" }).click()
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.locator('.wx-card[data-id="clear"]')).toHaveAttribute("aria-pressed", "true")
})

test("@phone the surroundings card fits one phone screen for every user type", async ({ page }) => {
  test.setTimeout(240_000)
  const types = await userTypes(page)
  const tooTall: string[] = []
  for (const t of types) {
    for (const ph of [{ w: 320, h: 568 }, { w: 360, h: 640 }]) {
      await page.setViewportSize({ width: ph.w, height: ph.h })
      const app = await openAs(page, t)
      await openScreen(page, "wcards")
      await app.getByRole("button", { name: /Change your surroundings/ }).click()
      await expect(app.locator(".wx-sheet")).toBeVisible()
      const measure = () =>
        page.evaluate(() => {
          const s = document.querySelector(".wx-sheet")!
          return s.scrollHeight - s.clientHeight
        })
      await expect.poll(measure, { timeout: 1000 }).toBeLessThanOrEqual(1).catch(() => {})
      const hidden = await measure()
      if (hidden > 1) tooTall.push(`${t.add}/${t.prods.join("+") || "-"} ${ph.w}x${ph.h}: ${hidden}px hidden`)
    }
  }
  expect(tooTall, "popups that need scrolling on a phone").toEqual([])
})

// His ask, 21 Dec: tapping "Get real help" and "Put money on it" should open OUR options (coaching, charity).
test("@phone Get real help opens with our coaching first, and picking it ticks the card", async ({ page }) => {
  await coachingOpen(page)
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Get real help/ }).click()
  const sheet = app.locator(".wx-sheet")
  await expect(sheet.getByTestId("our-coach")).toContainText("Talk to a coach")
  await sheet.getByTestId("our-coach").click()
  await expect(sheet.getByTestId("our-coach")).toHaveAttribute("aria-pressed", "true")
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.locator('.wx-card[data-id="book"]')).toHaveAttribute("aria-pressed", "true")
})

// His ask, 26 Dec: "coaching needs to be sold here, as a really good option".
test("@phone Get real help sells our coaching: the guarantee, and a button that opens the coach and picks it", async ({ page }) => {
  await coachingOpen(page)
  const app = await openAs(page, { add: "gaming", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Get real help/ }).click()
  await expect(app.locator(".wx-sheet")).toContainText("If you're not free of gaming in 30 days")
  await app.getByTestId("open-coach").click()
  await expect(app.getByRole("heading", { name: "30 days, one to one" })).toBeVisible()
  await app.locator(".foot").getByTestId("back").click()
  await expect(app.locator('.wx-card[data-id="book"]')).toHaveAttribute("aria-pressed", "true")
})

test("@phone with coaching open, both popups that offer it fit the smallest phone for every user type", async ({ page }) => {
  test.setTimeout(240_000)
  await coachingOpen(page)
  const types = await userTypes(page)
  await page.setViewportSize({ width: 320, height: 568 })
  const tooTall: string[] = []
  for (const t of types) {
    const app = await openAs(page, t)
    await openScreen(page, "wcards")
    for (const card of ["book", "money"]) {
      await app.locator(`.wx-card[data-id="${card}"]`).click()
      const sheet = app.locator(".wx-sheet")
      await expect(sheet.getByTestId("our-coach")).toBeVisible()
      const measure = () => sheet.evaluate((s) => s.scrollHeight - s.clientHeight)
      await expect.poll(measure, { timeout: 1000 }).toBeLessThanOrEqual(1).catch(() => {})
      const hidden = await measure()
      if (hidden > 1) tooTall.push(`${card} ${t.add}/${t.prods.join("+") || "-"}: ${hidden}px hidden`)
      await sheet.getByRole("button", { name: "Done", exact: true }).click()
    }
  }
  expect(tooTall, "popups that need scrolling on a phone").toEqual([])
})

test("@phone Put money on it opens with our coaching and giving to a charity", async ({ page }) => {
  await coachingOpen(page)
  const app = await openAs(page, { add: "weed", prods: ["joint"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Put money on it/ }).click()
  const sheet = app.locator(".wx-sheet")
  await expect(sheet.getByTestId("our-coach")).toBeVisible()
  await expect(sheet.getByTestId("charity-pick")).toBeVisible()
})

test("@phone a gambler is still offered our coaching under Put money on it", async ({ page }) => {
  await coachingOpen(page)
  const app = await openAs(page, { add: "gambling", prods: [] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Put money on it/ }).click()
  await expect(app.locator(".wx-sheet").getByTestId("our-coach")).toBeVisible()
})

// His yes, 25 Dec: hide "Talk to a coach" in both popups until coaching opens, because it led nowhere.
for (const card of [/Get real help/, /Put money on it/]) {
  test(`@phone while coaching is closed, ${card.source} does not offer it`, async ({ page }) => {
    const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
    await openScreen(page, "wcards")
    await app.getByRole("button", { name: card }).click()
    await expect(app.locator(".wx-sheet")).toBeVisible()
    await expect(app.locator(".wx-sheet")).not.toContainText(/coach/i)
  })
}

// His note, 21 Dec: "dont offer gum, lozenges etc as a get real help, that is not the vibe of what we're doing".
test("@phone a smoker's real help offers a quitline and a doctor, never gum, lozenges or patches", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  await openScreen(page, "wcards")
  await app.getByRole("button", { name: /Get real help/ }).click()
  const sheet = app.locator(".wx-sheet")
  await expect(sheet.getByRole("button", { name: "A call with a free quitline" })).toBeVisible()
  await expect(sheet).not.toContainText(/gum|lozenge|patch/i)
  await expect(sheet).not.toContainText(/before day 1/i)
})

test("@phone each addiction's real help names the support that exists for it", async ({ page }) => {
  for (const [user, name] of [
    [{ add: "alcohol", prods: ["drink"] }, /AA or SMART Recovery/],
    [{ add: "weed", prods: ["joint"] }, /Marijuana Anonymous/],
    [{ add: "gambling", prods: [] }, /Gamblers Anonymous/],
  ] as const) {
    const app = await openAs(page, { ...user, prods: [...user.prods] })
    await openScreen(page, "wcards")
    await app.getByRole("button", { name: /Get real help/ }).click()
    await expect(app.locator(".wx-sheet").getByRole("button", { name })).toBeVisible()
  }
})

test("@phone the slip plan offers a quitline to a smoker and not to a porn user", async ({ page }) => {
  let app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  await openScreen(page, "wslip")
  await app.getByRole("button", { name: /^Get real help/ }).click()
  await expect(app.getByRole("button", { name: "Call a quitline" })).toBeVisible()
  app = await openAs(page, { add: "porn", prods: [] })
  await openScreen(page, "wslip")
  await app.getByRole("button", { name: /^Get real help/ }).click()
  await expect(app.getByRole("button", { name: "Start therapy" })).toBeVisible()
  await expect(app.getByRole("button", { name: "Call a quitline" })).toHaveCount(0)
  await app.getByRole("button", { name: "Done", exact: true }).click()
  await expect(app.getByRole("button", { name: "Block it on all my devices" })).toBeVisible()
})

test("@phone the slip plan offers no gum or patches, and a drinker is offered a meeting", async ({ page }) => {
  let app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  await openScreen(page, "wslip")
  await expect(app.locator(".wx-grid2")).not.toContainText(/gum|patch|lozenge/i)
  app = await openAs(page, { add: "alcohol", prods: ["drink"] })
  await openScreen(page, "wslip")
  await expect(app.locator(".wx-grid2")).not.toContainText(/twice a week/i)
  await app.getByRole("button", { name: /^Get real help/ }).click()
  await expect(app.getByRole("button", { name: "Start AA" })).toBeVisible()
})

// His note (28 Dec 2026): "The button here should open up a menu ... start therapy, start a coaching session, start AA +
// start something else".
test("@phone the slip plan keeps several kinds of help from the menu, his own too, after a reload", async ({ page }) => {
  const app = await openAs(page, { add: "alcohol", prods: ["drink"] })
  await openScreen(page, "wslip")
  await app.getByRole("button", { name: /^Get real help/ }).click()
  await app.getByRole("button", { name: "Start therapy" }).click()
  await app.getByRole("button", { name: "Start AA" }).click()
  await app.getByLabel("Something else").fill("Boxing club")
  await app.getByRole("button", { name: "Done", exact: true }).click()
  const picked = app.getByRole("button", { name: "Get real help: Start therapy, Start AA, Boxing club" })
  await expect(picked).toBeVisible()
  await app.getByTestId("next").click()
  await page.reload()
  await openScreen(page, "wslip")
  await expect(picked).toBeVisible()
})

test("@phone the slip plan's help menu fits one phone screen for every user type", async ({ page }) => {
  test.setTimeout(120_000)
  const tooTall: string[] = []
  for (const t of await userTypes(page)) {
    const app = await openAs(page, t)
    for (const ph of [{ width: 320, height: 568 }, { width: 390, height: 664 }]) {
      await page.setViewportSize(ph)
      await openScreen(page, "wslip")
      await app.getByRole("button", { name: /^Get real help/ }).click()
      await expect(app.locator(".wx-sheet")).toBeVisible()
      const over = await app.locator(".wx-sheet").evaluate((s) => new Promise<number>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(s.scrollHeight - s.clientHeight)))))
      if (over > 1) tooTall.push(`${t.add}/${t.prods.join("+") || "-"} ${ph.width}x${ph.height}: ${over}px`)
      await app.getByRole("button", { name: "Done", exact: true }).click()
    }
  }
  expect(tooTall).toEqual([])
})

test("@phone his line is on the slip plan", async ({ page }) => {
  const app = await openAs(page, { add: "gaming", prods: [] })
  await openScreen(page, "wslip")
  await expect(app.getByText(/ahead of time, while you’re clear-headed/)).toBeVisible()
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
  await app.locator("#wx-dec").pressSequentially(" For my kids.")
  await expect(app.locator("#wx-dec")).toHaveValue("I’ve decided. I’m done with drinking. For my kids.")
  await expect(app.getByRole("button", { name: /^I’ve decided/ })).toBeHidden()
})

// His ask, 21 Dec: the old "Your quit date" screen ("What do you want?") "should be removed"; the decision screen "should
// have a date show up", the craving line comes in a popup after Next, "with our default line/lines, and then an option to
// input themselves what they will say", and "the date is important, because it should feed into the tracker system".
test("@phone the decision screen asks for day 1, and Next waits for both the words and the day", async ({ page }) => {
  const app = await openAs(page, { add: "gaming", prods: [] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I get my evenings back.")
  await expect(app.getByTestId("next")).toBeDisabled()
  await app.locator("#qdate").fill(await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` }))
  await expect(app.getByTestId("next")).toBeEnabled()
  await expect(app.locator(".wx-day-tx")).toContainText("in 5 days")
})

test("@phone a date written in the decision fills day 1", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("from the 30th of january, i will quit")
  await expect(app.locator("#qdate")).toHaveValue(/^\d{4}-01-30$/)
  await expect(app.locator(".wx-day-tx")).toContainText("30 January")
})

test("@phone a day picked by hand is not changed by a date in the words", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "decide")
  const day = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 3); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` })
  await app.locator("#qdate").fill(day)
  await app.locator("#wx-dec").fill("from the 30th of january, i will quit")
  await expect(app.locator("#qdate")).toHaveValue(day)
})

test("@phone Next opens the craving popup with ready lines and room for the user's own", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I stop tomorrow.")
  await app.getByTestId("next").click()
  const sheet = app.getByRole("dialog", { name: "When a craving comes" })
  await expect(sheet).toBeVisible()
  await expect(sheet.locator(".wx-line")).toHaveCount(3)
  await expect(sheet.getByTestId("say-next")).toBeDisabled()
  await sheet.getByPlaceholder("Write your own line").fill("Ten minutes, then it's gone.")
  await expect(sheet.getByTestId("say-next")).toBeEnabled()
  await sheet.getByTestId("say-next").click()
  await expect(app.getByRole("heading", { name: "Until day 1" })).toBeVisible()
})

test("@phone the lines picked for a craving are shown on Craving now?", async ({ page }) => {
  const app = await openAs(page, { add: "alcohol", prods: ["drink"] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I stop tomorrow.")
  await app.getByTestId("next").click()
  await app.locator(".wx-line").first().click()
  await app.getByTestId("say-next").click()
  await openScreen(page, "sos")
  await expect(app.locator(".wx-mine")).toContainText("I have already quit")
})

// His note, 21 Dec (Make your decision, "When a craving comes"): "let users click and input multiple".
test("@phone the craving popup takes several ready lines at once, and Craving now? shows them all", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I stop tomorrow.")
  await app.getByTestId("next").click()
  const lines = app.locator(".wx-lines .wx-line")
  await lines.nth(0).click()
  await lines.nth(2).click()
  await expect(lines.nth(0)).toHaveAttribute("aria-pressed", "true")
  await expect(lines.nth(2)).toHaveAttribute("aria-pressed", "true")
  await app.getByTestId("say-next").click()
  await openScreen(page, "sos")
  await expect(app.locator(".wx-mine-l")).toHaveCount(2)
  await expect(app.locator(".wx-mine")).toContainText("I have already quit")
  await expect(app.locator(".wx-mine")).toContainText("I don’t use nicotine anymore")
})

test("@phone the craving popup takes several lines of the user's own, and one can be removed", async ({ page }) => {
  const app = await openAs(page, { add: "gaming", prods: [] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I stop tomorrow.")
  await app.getByTestId("next").click()
  const own = app.getByPlaceholder("Write your own line")
  await own.fill("It passes.")
  await app.getByRole("button", { name: "Add", exact: true }).click()
  await app.getByPlaceholder("Write your own line").fill("I am the one who decides.")
  await app.getByPlaceholder("Write your own line").press("Enter")
  await expect(app.locator(".wx-mine-row")).toHaveCount(2)
  await app.getByRole("button", { name: "Remove: It passes." }).click()
  await expect(app.locator(".wx-mine-row")).toHaveCount(1)
  await app.getByTestId("say-next").click()
  await openScreen(page, "sos")
  await expect(app.locator(".wx-mine")).toContainText("I am the one who decides.")
  await expect(app.locator(".wx-mine")).not.toContainText("It passes.")
})

test("@phone a single craving line saved before this change still shows on Craving now?", async ({ page }) => {
  const app = await openAs(page, { add: "porn", prods: [] }, { wt: { say: "1", sayOwn: "My own old line." } })
  await openScreen(page, "sos")
  await expect(app.locator(".wx-mine")).toContainText("A craving is a feeling, not an order")
  await expect(app.locator(".wx-mine")).toContainText("My own old line.")
})

test("@phone the craving popup no longer asks what to do then: that moved to the 80% exercise", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["vape"] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I stop tomorrow.")
  await app.getByTestId("next").click()
  await expect(app.getByRole("dialog", { name: "When a craving comes" })).toBeVisible()
  await expect(app.getByText("Then I will…")).toHaveCount(0)
  await expect(app.getByRole("button", { name: "Go for a short walk" })).toHaveCount(0)
})

test("@phone the day picked on the decision is the day Start day 1 counts toward", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["cigarettes"] })
  await openScreen(page, "decide")
  await app.locator("#wx-dec").fill("I stop tomorrow.")
  const tomorrow = await page.evaluate(() => new Date(Date.now() + 864e5).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }))
  await expect(app.locator(".wx-day-tx")).toContainText(tomorrow)
  await app.getByTestId("next").click()
  await app.locator(".wx-line").first().click()
  await app.getByTestId("say-next").click()
  await openScreen(page, "day1")
  await expect(app.locator(".big").first()).toHaveText(tomorrow)
})

test("@phone the old What do you want? screen is gone, and a visit saved on it opens the decision", async ({ page }) => {
  await openAs(page, { add: "nicotine", prods: ["vape"] })
  await page.evaluate(() => localStorage.setItem("qf4", JSON.stringify({ ...JSON.parse(localStorage.getItem("qf4")!), at: "date", tool: "date" })))
  await page.reload()
  const app = page.locator("#app")
  await expect(app.getByRole("heading", { name: "Make your decision" })).toBeVisible()
  await expect(app.getByText("What do you want?")).toHaveCount(0)
})

test("@phone the craving popup and the not-ready popup fit one phone screen", async ({ page }) => {
  test.setTimeout(120_000)
  const tooTall: string[] = []
  for (const t of [{ add: "nicotine", prods: ["cigarettes"] }, { add: "alcohol", prods: ["drink"] }, { add: "porn", prods: [] }]) {
    for (const ph of [{ w: 320, h: 568 }, { w: 360, h: 640 }, { w: 375, h: 548 }]) {
      await page.setViewportSize({ width: ph.w, height: ph.h })
      const app = await openAs(page, t)
      await openScreen(page, "decide")
      await app.locator("#wx-dec").fill("I stop tomorrow.")
      await app.getByTestId("next").click()
      for (const k of ["say", "notyet"]) {
        if (k === "notyet") {
          await app.locator(".wx-x").click()
          await app.getByRole("button", { name: "I’m not ready to decide" }).click()
        }
        await expect(app.locator(".wx-sheet")).toBeVisible()
        // Content the popup hides below its fold, and how far it runs past the bottom of the screen. The popup shrinks
        // itself right after it opens, so this waits up to a second for that before it counts.
        const measure = () =>
          page.evaluate(() => {
            const s = document.querySelector(".wx-sheet")!
            return [s.scrollHeight - s.clientHeight, Math.ceil(s.getBoundingClientRect().bottom - window.innerHeight)]
          })
        await expect.poll(async () => (await measure())[0], { timeout: 1000 }).toBeLessThanOrEqual(1).catch(() => {})
        const [hidden, past] = await measure()
        if (hidden > 1 || past > 0) tooTall.push(`${t.add} ${ph.w}x${ph.h} ${k}: ${hidden}px hidden, ${past}px past`)
      }
    }
  }
  expect(tooTall, "popups that need scrolling on a phone").toEqual([])
})

test("@phone opening Your decision and quit date starts at the decision", async ({ page }) => {
  const app = await openAs(page, { add: "phone", prods: [] })
  // The map draws the places; the page keeps its menu rows beside it, and a tap on one opens that tool.
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('.mrow[data-tool="date"]')!.click())
  await expect(app.getByRole("heading", { name: "Make your decision" })).toBeVisible()
})

test("@phone someone not ready to decide is asked what they are waiting for, and can go back to the map", async ({ page }) => {
  const app = await openAs(page, { add: "nicotine", prods: ["pouches"] })
  await openScreen(page, "decide")
  await app.getByRole("button", { name: "I’m not ready to decide" }).click()
  await expect(app.getByRole("heading", { name: "What are you waiting for?" })).toBeVisible()
  await app.getByRole("button", { name: "Back to the map" }).click()
  await expect(page.locator("#app .mrow").first()).toBeAttached()
  await expect(app.getByRole("dialog")).toHaveCount(0)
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

// His note (28 Dec 2026): the gambling screen "is moving around". Two fitters sized it differently before and after a tap.
test("@phone the slip plan stays where it is when he taps a button", async ({ page }) => {
  await page.setViewportSize({ width: 358, height: 678 })
  const app = await openAs(page, { add: "gambling", prods: [] })
  await openScreen(page, "wslip")
  await page.evaluate(() => document.fonts.ready.then(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))))
  const top = () => app.getByRole("button", { name: /^Get real help/ }).evaluate((e) => Math.round(e.getBoundingClientRect().top))
  const before = await top()
  await app.getByRole("button", { name: "Tell someone close" }).click()
  await expect(app.getByRole("button", { name: "Tell someone close" })).toHaveAttribute("aria-pressed", "true")
  expect(Math.abs((await top()) - before)).toBeLessThanOrEqual(1)
})
