/**
 * "HOW PEOPLE QUIT" ON /quit (tool `how`, screen `hope`; source SCR.hope in src/quit/page/js/20-screens.js, words in
 * src/quit/page/data/how.json).
 *
 * His notes: "here is a cigarette fact, but i had chosen vaping" (25 Dec), and "it needs to be tailored to each addiction /
 * sub addiction chosen" (26 Dec). One page per addiction, with own facts per kind; five rows on one phone screen, a tap
 * opens a row's facts with who was counted and the studies.
 */
import type { Page } from "@playwright/test"
import { test, expect, SIGNED_OUT, STILL } from "../fixtures/test"

test.use({ ...STILL, storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

async function openHow(page: Page, add: string, prods: string[]) {
  await page.route("**/api/quit/answers", (r) => r.abort())
  await page.addInitScript(() => sessionStorage.setItem("quit-offer", "1"))
  await page.goto("/quit")
  await page.evaluate((a) => localStorage.setItem("qf4", JSON.stringify({ ...a, amtDone: true, rv: 2, at: "hope", tool: "how" })), { add, prods })
  await page.reload()
  return page.locator("#app")
}

test("@phone someone who only vapes sees no smoking facts on How people quit", async ({ page }) => {
  const app = await openHow(page, "nicotine", ["vape"])
  await expect(app.getByRole("heading", { level: 2 })).toHaveText("Most people hooked on nicotine get free of it")
  await expect(app).toContainText("young vapers")
  await expect(app).not.toContainText(/smok(?!ers: it climbs)|cigarette/i)
})

test("@phone a smoker sees the smoking facts, and none about vaping", async ({ page }) => {
  const app = await openHow(page, "nicotine", ["cigarettes"])
  await expect(app.getByRole("heading", { level: 2 })).toHaveText("More Americans have quit than still smoke")
  await expect(app).toContainText("About 10 years")
  await expect(app).not.toContainText(/vap/i)
})

test("@phone a drinker gets the alcohol page, with the doctor line", async ({ page }) => {
  const app = await openHow(page, "alcohol", ["drink"])
  await expect(app.getByRole("heading", { level: 2 })).toHaveText("Most people hooked on alcohol get free of it")
  await expect(app).toContainText("see a doctor first")
  await expect(app).not.toContainText(/hooked on nicotine|smok|taper/i)
})

test("@phone weed shows the cough to joint smokers only", async ({ page }) => {
  await expect(await openHow(page, "weed", ["joint"])).toContainText("The cough goes")
  const edible = await openHow(page, "weed", ["edible"])
  await expect(edible).toContainText("Eaten THC too")
  await expect(edible).not.toContainText("The cough goes")
})

test("@phone a tap on a row opens its facts, who was counted and the studies", async ({ page }) => {
  const app = await openHow(page, "gambling", [])
  const row = app.getByRole("button", { name: /What helps/ })
  await row.click()
  const sheet = page.getByRole("dialog", { name: "What helps" })
  await expect(sheet).toContainText("Close every door")
  await expect(sheet).toContainText("Counted: 27 trials")
  await expect(sheet.getByRole("link").first()).toHaveAttribute("href", /^https:\/\//)
  await page.keyboard.press("Escape")
  await expect(sheet).toHaveCount(0)
  await expect(row).toBeFocused()
})

// His rule: every screen fits one phone screen, small phones too.
const KINDS: [string, string[]][] = [
  ["nicotine", ["cigarettes", "roll", "vape", "pouches", "cigar"]],
  ["alcohol", ["drink"]],
  ["weed", ["joint", "pen", "edible"]],
  ["porn", [""]],
  ["gambling", [""]],
  ["gaming", [""]],
  ["phone", [""]],
  ["other", [""]],
]
for (const [add, kinds] of KINDS) {
  test(`@phone the ${add} page fits one phone screen, on small phones too`, async ({ page }) => {
    const tooTall: string[] = []
    for (const kind of kinds) {
      await openHow(page, add, kind ? [kind] : [])
      await page.evaluate(() => document.fonts.ready)
      for (const [width, height] of [[320, 568], [375, 548], [375, 629], [390, 664], [412, 839]]) {
        await page.setViewportSize({ width, height })
        // the small world under the rows sizes itself to the room left in the next frame
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        const over = await page.evaluate(() => Math.ceil(document.querySelector("#app .foot")!.getBoundingClientRect().bottom + window.scrollY - window.innerHeight))
        if (over > 0) tooTall.push(`${kind || add} ${width}x${height}: ${over}px too tall`)
      }
    }
    expect(tooTall).toEqual([])
  })
}
