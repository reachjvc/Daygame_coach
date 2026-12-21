/**
 * THE QUIT PAGE CARRIES THE IF-THEN PLAN AS ITS SOURCE BUILDS IT (scripts/quit/inject-ifthen.mjs).
 *
 * `public/quit-tool.html` is one built file; the If-then plan screen is put into it from `src/quit/ifthen/`. A change to
 * that source that was never built into the page would not reach anyone, so this fails until
 * `node scripts/quit/inject-ifthen.mjs` ran.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { PAGE, buildIfthenPage, withoutIfthen } from "@/scripts/quit/inject-ifthen.mjs"
import { buildStoryPage, withoutStory } from "@/scripts/quit/inject-story.mjs"

const page = readFileSync(PAGE, "utf8")

describe("the quit page and its if-then source", () => {
  it("is exactly what the source builds", () => {
    expect(buildIfthenPage(page) === page).toBe(true)
  })

  it("holds the screen's code and style once each", () => {
    expect(page.split("/*ifthen:start*/")).toHaveLength(2)
    expect(page.split('<style id="ifthen">')).toHaveLength(2)
  })

  it("builds the same page from the page without it, so a run twice changes nothing", () => {
    const bare = withoutIfthen(page)
    expect(bare).not.toContain("/*ifthen:start*/")
    expect(buildIfthenPage(bare) === page).toBe(true)
  })

  it("no longer holds the earlier screen's words", () => {
    expect(page).not.toContain("Nothing to build on yet")
    expect(page).not.toContain("and your timeline. Pick what you")
  })

  it("agrees with the story's build whichever of the two ran last", () => {
    expect(buildStoryPage(page) === page).toBe(true)
    expect(buildIfthenPage(buildStoryPage(withoutStory(page))) === page).toBe(true)
  })
})
