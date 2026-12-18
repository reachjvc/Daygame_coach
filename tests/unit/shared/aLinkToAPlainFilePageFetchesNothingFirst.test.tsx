// @vitest-environment jsdom

/**
 * A LINK TO AN ADDRESS SERVED BY A PLAIN FILE FETCHES NOTHING IN THE BACKGROUND.
 *
 * `next/link` prefetches its page in the app's own format, and an address served
 * by a file in `public/` (STATIC_PAGES, today /quit) answers that with 404: the
 * live check was red from 16 December 2026 for it (components/SiteLink.tsx).
 * Next's link is stood in for by a marked <a>, so each case sees which one drew it.
 */
import type { ComponentProps } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, render, screen } from "@testing-library/react"

vi.mock("next/link", async () => {
  const { createElement } = await import("react")
  return {
    default: ({ href, ...rest }: ComponentProps<"a"> & { href: string }) => createElement("a", { href, "data-next-link": "", ...rest }),
  }
})

import { SiteLink } from "@/components/SiteLink"
import { STATIC_PAGES } from "@/src/shared/staticPages.mjs"
import { ROUTES } from "@/src/shared/routes"

afterEach(cleanup)

const FILE_PAGES = Object.keys(STATIC_PAGES)

function drawn(href: string) {
  render(<SiteLink href={href} className="row" data-testid="the-link">go</SiteLink>)
  return screen.getByTestId("the-link")
}

describe("SiteLink", () => {
  it.each(FILE_PAGES.flatMap((p) => [p, `${p}?from=%2Ftools`, `${p}#top`]))("%s gets a plain link", (href) => {
    const link = drawn(href)
    expect(link).toHaveAttribute("href", href)
    expect(link).toHaveAttribute("class", "row")
    expect(link).not.toHaveAttribute("data-next-link")
  })

  it.each([ROUTES.life, ROUTES.pricing, ...FILE_PAGES.flatMap((p) => [`${p}/more`, `${p}more`, `https://example.com${p}`])])(
    "%s keeps Next's link",
    (href) => {
      const link = drawn(href)
      expect(link).toHaveAttribute("href", href)
      expect(link).toHaveAttribute("data-next-link")
    },
  )
})
