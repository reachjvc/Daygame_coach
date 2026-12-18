import Link from "next/link"
import type { ComponentProps } from "react"
import { isStaticPage } from "@/src/shared/staticPages.mjs"

/**
 * A LINK THAT KNOWS WHICH ADDRESSES ARE NOT PAGES OF THE APP.
 *
 * `next/link` fetches the page it points at in the background (a "prefetch")
 * and asks for it in the app's own format, which only a page in `app/` can
 * answer. An address served by a plain file in `public/` (`STATIC_PAGES` in
 * src/shared/staticPages.mjs, today `/quit`) answers that request with 404.
 * From 16 December 2026 until this link existed, every visit to the front page
 * and /privacy made a failed request to /quit, and the live check
 * (tests/e2e/live/live-smoke.spec.ts) stayed red. A tap on such a link also
 * made a failed request first, before the browser opened the page normally.
 *
 * Here those addresses get a plain `<a>`: nothing in the background, and a tap
 * opens the file as an ordinary page. Every other address keeps `next/link`.
 * Use this wherever a link may point at one of them: a door, a tile or a list
 * row whose address comes from data, or `ROUTES.quit` itself.
 */
export function SiteLink({ href, ...rest }: ComponentProps<"a"> & { href: string }) {
  if (isStaticPage(href)) return <a href={href} {...rest} />
  return <Link href={href} {...rest} />
}
