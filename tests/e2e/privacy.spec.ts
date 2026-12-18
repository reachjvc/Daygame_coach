/**
 * /privacy and the sign-up privacy link, signed out, 390x844.
 * (Moved out of tests/e2e/quit/ on 2026-12-16, when the old quit pages were switched off.)
 * Read-only. Tagged @phone so it runs on the phone project too.
 */

import { test, expect, SIGNED_OUT } from "./fixtures/test"
import type { Page } from "@playwright/test"
import { mkdirSync } from "node:fs"

test.use({ storageState: SIGNED_OUT, viewport: { width: 390, height: 844 } })

const SHOTS = process.env.QUIT_SHOTS_DIR
const tag = (page: Page) => (page.context().browser()?.browserType().name() ?? "x")

async function noSidewaysScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
}

async function shot(page: Page, name: string) {
  if (!SHOTS) return
  mkdirSync(SHOTS, { recursive: true })
  await page.screenshot({ path: `${SHOTS}/${name}-${tag(page)}.png`, fullPage: true })
}

test("@phone /privacy loads with its seven sections, the phone app one among them", async ({ page }) => {
  const res = await page.goto("/privacy")
  expect(res?.status()).toBe(200)
  await expect(page.getByRole("heading", { level: 1, name: "Privacy" })).toBeVisible()
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(7)
  await expect(page.getByRole("heading", { level: 2, name: "In the phone app" })).toBeVisible()
  await noSidewaysScroll(page)
  await shot(page, "privacy")
})

test("@phone /privacy says Tools for quitting answers stay in the tab until you choose", async ({ page }) => {
  await page.goto("/privacy")
  await expect(page.getByRole("heading", { level: 2, name: "What Tools for quitting saves" })).toBeVisible()
  await expect(page.getByText(/only in this open tab until you choose/)).toBeVisible()
})

test("@phone /privacy leads to the delete-your-account page, signed out", async ({ page }) => {
  await page.goto("/privacy")
  await page.getByRole("link", { name: "How to delete your account" }).click()
  await expect(page).toHaveURL(/\/delete-account$/)
  await expect(page.getByRole("heading", { level: 1, name: /Delete your .* account/ })).toBeVisible()
})

test("@phone sign-up shows the privacy link", async ({ page }) => {
  await page.goto("/auth/sign-up")
  const link = page.getByTestId("signup-privacy-link")
  await expect(link).toBeVisible()
  await noSidewaysScroll(page)
  await shot(page, "signup")
  await link.click()
  await expect(page).toHaveURL(/\/privacy$/)
})
