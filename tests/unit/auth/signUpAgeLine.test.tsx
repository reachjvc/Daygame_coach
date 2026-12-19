// @vitest-environment jsdom
/**
 * THE SIGN-UP PAGE SAYS "18 OR OLDER" (Plans/app.md, step 9).
 *
 * The store's data note and the Play target-audience answer say the app is for
 * adults and that sign-up states it. This renders the page a new person sees
 * (site and app alike: it is one page) and reads the words off the screen.
 */
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"

import SignUpPage from "@/app/auth/sign-up/page"
import { AGE_LINE } from "@/src/shared/consentWordings"

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock("@/src/db", () => ({ createBrowserSupabaseClient: () => ({ auth: {} }) }))

afterEach(cleanup)

describe("sign-up page", () => {
  it("tells the person they must be 18 or older", () => {
    render(<SignUpPage />)
    expect(screen.getByText(new RegExp(AGE_LINE.replace(/[.]/g, "\\."))).textContent).toMatch(/18 or older/)
  })
})
