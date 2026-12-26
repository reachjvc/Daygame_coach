// @vitest-environment jsdom

/**
 * The front page, the part pages and the prices page (Plans/rebrand-10kdaysclub.md, Phase 5).
 */
import { afterEach, describe, expect, it, vi } from "vitest"
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react"

const replace = vi.fn()
const path = "/"
vi.mock("next/navigation", () => ({ usePathname: () => path, useRouter: () => ({ push: vi.fn(), replace }) }))
vi.mock("@/src/db/signOutRequest", () => ({ signOut: vi.fn() }))

import { HomePage } from "@/src/home/components/HomePage"
import { PricingPage } from "@/src/home/components/PricingPage"
import { DatingPage } from "@/src/home/components/DatingPage"
import { LifePage } from "@/src/home/components/LifePage"
import { PRODUCTS } from "@/src/home/products"
import { PAYWALL_HREF } from "@/src/hometab"
import { ROUTES, isPublicPage } from "@/src/shared/routes"

afterEach(() => {
  cleanup()
  replace.mockClear()
  window.location.hash = ""
})

describe("the front page", () => {
  it("has one thing to do: open the quit tools", () => {
    render(<HomePage />)
    expect(within(screen.getByRole("main")).getByRole("link", { name: "Start free" })).toHaveAttribute("href", ROUTES.quit)
  })

  it("offers log in to a visitor, not to someone signed in", () => {
    render(<HomePage />)
    expect(screen.getByRole("link", { name: "Log in" })).toHaveAttribute("href", "/auth/login")
    cleanup()
    render(<HomePage isLoggedIn />)
    expect(screen.queryByRole("link", { name: "Log in" })).toBeNull()
  })

  it("shows Dating and Life as coming, and still leads to the quit tools from there", () => {
    render(<HomePage />)
    for (const [tab, title] of [["Dating Coming next", "Meet her for real."], ["Life Coming later", "Build the life you want."]]) {
      fireEvent.click(screen.getByRole("button", { name: new RegExp(tab.replace(" ", "\\s*")) }))
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(title)
      expect(screen.getByRole("link", { name: "Start with quitting, free" })).toHaveAttribute("href", ROUTES.quit)
    }
  })

  it("never speaks of 10,000 days", () => {
    render(<HomePage />)
    expect(screen.getByRole("main").textContent).not.toMatch(/10[,. ]?000/)
  })

  it("sends an old /#pricing link on to the prices page", () => {
    window.location.hash = "#pricing"
    render(<HomePage />)
    expect(replace).toHaveBeenCalledWith(ROUTES.pricing)
  })

  it("has no prices on it any more", () => {
    render(<HomePage />)
    expect(screen.queryByText(PRODUCTS[0].name)).toBeNull()
  })
})

describe("prices", () => {
  it("lists the three plans with the new feature lines", () => {
    render(<PricingPage isLoggedIn={false} />)
    const plans = screen.getAllByTestId("pricing-plan")
    expect(plans).toHaveLength(3)
    for (const p of plans) expect(within(p).getByText("Everything that is free stays free")).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Prices" })).toBeInTheDocument()
  })

  it("is where every lock leads", () => {
    expect(PAYWALL_HREF).toBe(ROUTES.pricing)
  })
})

describe("the part doors", () => {
  it("the Dating door keeps today's pitch and points at prices, not at a checkout", () => {
    render(<DatingPage isLoggedIn={false} />)
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Master Daygame From Home")
    expect(screen.getAllByTestId("dating-card")).toHaveLength(5)
    for (const a of screen.getAllByRole("link", { name: "See prices" })) expect(a).toHaveAttribute("href", ROUTES.pricing)
    expect(screen.queryByText("Get Instant Access")).toBeNull()
  })

  it("the Life door shows the four life tools", () => {
    render(<LifePage isLoggedIn={false} />)
    expect(screen.getAllByTestId("life-card")).toHaveLength(4)
    expect(screen.getByRole("link", { name: "Start free" })).toHaveAttribute("href", "/auth/sign-up")
  })

  it("all three open signed out", () => {
    for (const p of [ROUTES.life, ROUTES.dating, ROUTES.pricing]) expect(isPublicPage(p)).toBe(true)
    expect(isPublicPage("/lifeline")).toBe(false)
  })
})
