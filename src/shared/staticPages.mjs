/**
 * ADDRESSES SERVED BY A PLAIN FILE IN `public/`, NOT BY A PAGE IN `app/`.
 *
 * `next.config.mjs` turns each into a rewrite; the route checks
 * (tests/unit/navigation) count these addresses as served when the file exists.
 *
 * "Tools for quitting" (Plans/quit-finish.md): a cleaned copy of the prototype,
 * a stopgap until the flow is rebuilt as real pages that save to the account.
 */
export const STATIC_PAGES = {
  "/quit/nicotine": "/quit-tool.html",
}
