/**
 * ADDRESSES SERVED BY A PLAIN FILE IN `public/`, NOT BY A PAGE IN `app/`.
 *
 * `next.config.mjs` turns each into a rewrite; the route checks
 * (tests/unit/navigation) count these addresses as served when the file exists.
 * Pages link to them with `components/SiteLink.tsx`, never `next/link` (it says why).
 *
 * "Tools for quitting" (Plans/quit-finish.md): a cleaned copy of the prototype,
 * a stopgap until the flow is rebuilt as real pages that save to the account.
 */
export const STATIC_PAGES = {
  "/quit": "/quit-tool.html",
}

/**
 * Whether a link's address is one of the addresses above. A query or a hash
 * after it does not change the page, so "/quit?from=home#top" is one too.
 *
 * @param {string} href
 * @returns {boolean}
 */
export function isStaticPage(href) {
  if (typeof href !== "string" || !href.startsWith("/")) return false
  const path = href.split(/[?#]/, 1)[0]
  return Object.prototype.hasOwnProperty.call(STATIC_PAGES, path)
}
