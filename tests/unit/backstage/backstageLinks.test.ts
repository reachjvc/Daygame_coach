import { describe, expect, it } from "vitest"
import { backstageSections } from "@/src/backstage/backstageLinks"
import { ROUTES } from "@/src/shared/routes"

const links = backstageSections().flatMap((s) => s.links)

describe("backstage: the owner's list of hidden pages", () => {
  it("links the copy space pages", () => {
    const hrefs = links.map((l) => l.href)
    expect(hrefs).toEqual(expect.arrayContaining([ROUTES.planNew, ROUTES.planSandbox, ROUTES.planNewRoleModels]))
  })

  it("has no quit rows: the old quit pages are switched off (2026-12-16)", () => {
    expect(links.filter((l) => l.href.startsWith("/quit"))).toEqual([])
  })

  it("has unique ids and no empty label", () => {
    expect(new Set(links.map((l) => l.id)).size).toBe(links.length)
    for (const l of links) expect(l.label.trim()).not.toBe("")
  })
})
