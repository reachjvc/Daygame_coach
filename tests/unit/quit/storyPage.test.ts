/**
 * THE QUIT PAGE CARRIES "YOUR STORY" AS ITS SOURCE BUILDS IT (scripts/quit/inject-story.mjs).
 *
 * `public/quit-tool.html` is one built file; the story is put into it from `src/quit/story/`. A change to that source
 * that was never built into the page would not reach anyone, so this fails until `node scripts/quit/inject-story.mjs` ran.
 */
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { PAGE, buildStoryPage, withoutStory } from "@/scripts/quit/inject-story.mjs"

const page = readFileSync(PAGE, "utf8")

describe("the quit page and its story source", () => {
  it("is exactly what the source builds", () => {
    expect(buildStoryPage(page) === page).toBe(true)
  })

  it("holds the story's code and style once each", () => {
    expect(page.split("/*story:start*/")).toHaveLength(2)
    expect(page.split('<style id="story">')).toHaveLength(2)
  })

  it("builds the same page from the page without the story, so a run twice changes nothing", () => {
    const bare = withoutStory(page)
    expect(bare).not.toContain("/*story:start*/")
    expect(buildStoryPage(bare) === page).toBe(true)
  })

  it("asks the story for the screens of the past-attempts part, and leaves every other part's screens alone", () => {
    expect(page).toContain('if(t.id==="past"&&window.__storyList)return window.__storyList()')
  })

  it("no longer calls the part by its old name where the tool names it", () => {
    expect(page).not.toContain("Next on the road: your past attempts")
    expect(page).not.toContain('["Your past attempts"')
  })
})
