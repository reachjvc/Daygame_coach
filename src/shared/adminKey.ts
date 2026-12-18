/**
 * THE ADMIN KEY, CHECKED.
 *
 * Every `/api/admin` route answers only a request whose `X-Admin-Key` header
 * equals `ADMIN_SECRET_KEY`. The routes have no limit on wrong guesses, so the
 * key itself must be too long to guess: a key shorter than
 * `ADMIN_KEY_MIN_LENGTH` is treated as no key, and with no key every request is
 * refused. A missing or weak key must never mean "open".
 *
 * Both sides are hashed before the comparison, so it takes the same time
 * whatever the guess and whatever its length.
 */

import { createHash, timingSafeEqual } from "node:crypto"

export const ADMIN_KEY_MIN_LENGTH = 32

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest()
}

export function adminKeyMatches(given: string | null, expected: string | undefined): boolean {
  if (!expected || expected.length < ADMIN_KEY_MIN_LENGTH) return false
  if (!given) return false
  return timingSafeEqual(digest(given), digest(expected))
}

export function isAdminRequest(request: Request): boolean {
  return adminKeyMatches(request.headers.get("X-Admin-Key"), process.env.ADMIN_SECRET_KEY)
}
