/** THE VISITOR COOKIE IS SIGNED: ONLY IDS THIS SERVER MADE ARE ACCEPTED (src/quit/answersVisitor.ts). */
import { beforeAll, describe, expect, it } from "vitest"
import { verifyVisitorCookie, visitorCookieName, visitorCookieValue } from "@/src/quit/answersVisitor"

const ID = "5f0c6a1e-2b3c-4d5e-8f90-123456789abc"

beforeAll(() => {
  process.env.SUPABASE_SERVICE_ROLE_KEY ??= "unit-test-key"
})

describe("visitor cookie", () => {
  it("a value the server made reads back as its id", () => {
    expect(verifyVisitorCookie(visitorCookieValue(ID))).toBe(ID)
  })

  it("a made-up id without the server's signature is ignored", () => {
    expect(verifyVisitorCookie(ID)).toBeNull()
    expect(verifyVisitorCookie(`${ID}.not-the-signature`)).toBeNull()
  })

  it("another id with a copied signature is ignored", () => {
    const signature = visitorCookieValue(ID).split(".")[1]
    expect(verifyVisitorCookie(`00000000-0000-4000-8000-000000000000.${signature}`)).toBeNull()
  })

  it("over https the cookie carries the __Host- guard", () => {
    expect(visitorCookieName(true)).toBe("__Host-quit_visitor")
    expect(visitorCookieName(false)).toBe("quit_visitor")
  })
})
