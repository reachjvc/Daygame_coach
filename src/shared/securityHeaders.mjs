/**
 * THE SECURITY HEADERS EVERY ANSWER OF THE SITE CARRIES (next.config.mjs).
 *
 * Added by the security review of the phone app, 2026-12-18. The phone app is
 * this site in a native shell, so the same pages are what the app shows.
 *
 * - `frame-ancestors 'none'` (and `X-Frame-Options: DENY` for old browsers): no
 *   other site may show ours inside a frame. Nothing of ours is framed.
 * - `base-uri 'self'`, `object-src 'none'`: an injected tag cannot redirect
 *   every relative link or load a plug-in.
 * - `nosniff`: a browser never guesses a file's type, so an uploaded or typed
 *   text cannot be run as a script.
 * - `Referrer-Policy`: other sites learn that a click came from us, never which
 *   page (a path can name what the person is quitting).
 *
 * NOT here: a rule for where scripts may come from. The pages carry inline
 * scripts (the quit tool is one), so a strict one needs a nonce pass first.
 */
export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
]
