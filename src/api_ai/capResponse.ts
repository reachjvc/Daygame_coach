import { NextResponse } from "next/server"

import { AiCapReachedError, ClaudeNoAnswerError } from "./aiGuard"
import { AI_NO_ANSWER_MESSAGE } from "./config"

/**
 * The answer a route gives when a person's AI cap is reached: the short line
 * they see, and a code the page can recognise. Null for any other error, which
 * the route handles as before.
 */
export function aiCapReachedResponse(error: unknown): NextResponse | null {
  if (!(error instanceof AiCapReachedError)) return null
  return NextResponse.json({ error: error.message, code: error.code }, { status: 429 })
}

/**
 * The answer a route gives when Claude answered but gave nothing usable
 * (refused, cut off, or empty): a short line and a code the page can
 * recognise, so it is never shown as her line. Null for any other error.
 */
export function aiNoAnswerResponse(error: unknown): NextResponse | null {
  if (!(error instanceof ClaudeNoAnswerError)) return null
  return NextResponse.json({ error: AI_NO_ANSWER_MESSAGE, code: error.code }, { status: 502 })
}
