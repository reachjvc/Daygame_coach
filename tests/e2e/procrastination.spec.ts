import { randomUUID } from "node:crypto"
import { test, expect } from "./fixtures/test"
import { stackAdmin } from "./fixtures/stack"
import { waitForHydration } from "./helpers/hydration"
import { ROUTES } from "@/src/shared/routes"

/**
 * PROCRASTINATION EXPLORATION (src/procrastination): write a reason once, tap it
 * again to count another mark; each mark keeps the Time Log task that was running.
 */
test.describe("procrastination exploration", () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test("a reason tapped again counts two, keeps the running task, survives a reload and can be undone", async ({ page, account }) => {
    const admin = stackAdmin()
    expect((await admin.from("procrastination_marks").delete().eq("user_id", account.id)).error).toBeNull()
    const existing = await admin.from("timetrack_workspaces").select("id").eq("user_id", account.id).is("deleted_at", null).maybeSingle()
    let workspaceId = existing.data?.id as string | undefined
    if (!workspaceId) {
      const made = await admin.from("timetrack_workspaces").insert({ user_id: account.id }).select("id").single()
      expect(made.error).toBeNull()
      workspaceId = made.data!.id as string
    }
    const entryId = randomUUID()
    const started = await admin.from("timetrack_entries").insert({ id: entryId, user_id: account.id, workspace_id: workspaceId, description: "Writing the script", started_at: new Date(Date.now() - 60_000).toISOString() })
    expect(started.error).toBeNull()

    try {
      await page.goto(ROUTES.procrastination)
      await waitForHydration(page)
      await expect(page.getByTestId("procrastination-task")).toContainText("Writing the script")

      await page.getByRole("textbox", { name: "Why do you want to stop?" }).fill("Checking my phone")
      await page.getByRole("button", { name: "Mark" }).click()
      const reason = page.getByTestId("procrastination-reason").filter({ hasText: "Checking my phone" })
      await expect(reason.getByTestId("procrastination-count")).toHaveText("1")
      await reason.click()
      await expect(reason.getByTestId("procrastination-count")).toHaveText("2")
      await expect(page.getByTestId("procrastination-mark").first()).toContainText("During: Writing the script")
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)

      await page.reload()
      await expect(reason.getByTestId("procrastination-count")).toHaveText("2")
      await page.getByTestId("procrastination-undo").first().click()
      await expect(reason.getByTestId("procrastination-count")).toHaveText("1")
      await page.reload()
      await expect(reason.getByTestId("procrastination-count")).toHaveText("1")
    } finally {
      await admin.from("timetrack_entries").delete().eq("id", entryId)
      await admin.from("procrastination_marks").delete().eq("user_id", account.id)
    }
  })
})
