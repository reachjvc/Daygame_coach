/**
 * EVERY /api/admin ROUTE CHECKS THE ADMIN KEY THROUGH ONE HELPER.
 * A route that compares the header by hand skips the length floor and the
 * constant-time comparison in src/shared/adminKey.ts.
 */
import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

const ADMIN_DIR = join(process.cwd(), "app/api/admin")

function routeFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return routeFiles(path)
    return entry.name === "route.ts" ? [path] : []
  })
}

describe("admin routes", () => {
  const files = routeFiles(ADMIN_DIR)

  it("exist", () => {
    expect(files.length).toBeGreaterThan(0)
  })

  it.each(files)("%s gates on isAdminRequest", (file) => {
    const source = readFileSync(file, "utf8")
    expect(source).toContain("isAdminRequest(")
    expect(source).not.toContain("process.env.ADMIN_SECRET_KEY")
  })
})
