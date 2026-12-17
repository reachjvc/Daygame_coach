/**
 * WHAT EVERY "TOOLS FOR QUITTING" WRITE MUST BE, BEFORE IT IS READ
 * (`/api/quit/answers`, `/api/quit/signup`, `/api/consent`).
 *
 * Only from this site, only JSON when there is a body, and never bigger than
 * the route reads. A body without a length is capped as it is read.
 */

import { NextResponse, type NextRequest } from "next/server"

const NO_STORE = { "cache-control": "no-store" }

/** A JSON answer that no cache keeps. */
export function json(body: unknown, status = 200, headers: Record<string, string> = {}): NextResponse {
  return NextResponse.json(body, { status, headers: { ...NO_STORE, ...headers } })
}

/**
 * The refusal for a write that is not from this site, not JSON, or over
 * `maxBytes` by its declared length; null when it may be read.
 * `maxBytes` 0: the write carries no body (a DELETE), so its type is not checked.
 */
export function fromThisSite(request: NextRequest, maxBytes: number): NextResponse | null {
  const origin = request.headers.get("origin")
  if (origin !== null && origin !== request.nextUrl.origin) return new NextResponse(null, { status: 403 })
  if (maxBytes === 0) return null
  const type = (request.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase()
  if (type !== "application/json") return new NextResponse(null, { status: 415 })
  if (Number(request.headers.get("content-length") ?? "0") > maxBytes) return new NextResponse(null, { status: 413 })
  return null
}

/** The caller's network address as the host in front of us reports it. */
export function addressOf(request: NextRequest): string {
  return (request.headers.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || "unknown"
}

/** The body as text, or null once it passes `max` bytes (read in pieces, so a body without a length is capped too). */
export async function readCapped(request: NextRequest, max: number): Promise<string | null> {
  if (!request.body) return ""
  const reader = request.body.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return null
    }
    parts.push(value)
  }
  return new TextDecoder().decode(Buffer.concat(parts))
}

/** The JSON body, or a refusal (413 too big, 400 not JSON). */
export async function readJson(request: NextRequest, max: number): Promise<{ body: unknown } | { refused: NextResponse }> {
  const text = await readCapped(request, max)
  if (text === null) return { refused: new NextResponse(null, { status: 413 }) }
  try {
    return { body: JSON.parse(text) }
  } catch {
    return { refused: new NextResponse(null, { status: 400 }) }
  }
}
