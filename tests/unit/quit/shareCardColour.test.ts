// @vitest-environment node
import { readFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { describe, expect, it } from "vitest"
import { SHARE_NUMBER_COLOUR } from "@/src/quit/shareCard"

describe("the lies test share image", () => {
  it("draws its number in the site's Quit colour", () => {
    const css = readFileSync(join(resolve(__dirname, "../../.."), "app/globals.css"), "utf8")
    const quit = css.match(/--facet-quit:\s*(#[0-9a-fA-F]{6})/)?.[1]
    expect(SHARE_NUMBER_COLOUR.toLowerCase()).toBe(quit?.toLowerCase())
  })
})
