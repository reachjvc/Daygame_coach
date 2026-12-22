import type React from "react"
import { BrandMark, PartBadge } from "@/components/BrandMark"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { BRAND } from "@/src/shared/brand"
import { AuthSwitch } from "@/components/AuthSwitch"

/**
 * The frame of the five sign-in pages (Plans/rebrand-10kdaysclub.md, Phase 4b):
 * a glow in the umbrella colour behind a large mark, the name in heavy type, and
 * the form on a card with a colour bar on top. Built only from the app's own
 * parts (card, input, button), rule R5 of docs/product/look.md. The pages pass
 * their own title, line and form, so their words and fields stay theirs.
 * `tagline` is W60, shown on sign up and log in only. `switcher` puts the
 * "Sign up | Log in" switch (components/AuthSwitch.tsx) at the top of the card,
 * on those same two pages.
 */
export function AuthShell({
  title,
  description,
  tagline = false,
  switcher,
  children,
}: {
  title: React.ReactNode
  description: React.ReactNode
  tagline?: boolean
  switcher?: { current: "sign-up" | "log-in"; next?: string | null }
  children: React.ReactNode
}) {
  return (
    // Every screen fits one phone screen (CLAUDE.md). Height steps make that hold
    // on short screens: under 860px tall the mark shrinks and the three part
    // badges go; under 820px (most Androids, an iPhone SE, a laptop) the mark
    // sits beside the name, and the tagline and the card's small line go; under
    // 600px (the oldest small iPhones) the sign-up/log-in switch alone names
    // the form.
    <div className="relative isolate flex min-h-dvh w-full flex-col items-center justify-start overflow-hidden bg-background px-5 pb-6 pt-8 sm:justify-center sm:px-10 sm:py-12 [@media(max-height:820px)]:pt-4">
      {/* the glow: one soft pool of the umbrella colour behind the mark */}
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 -z-10 h-[26rem] w-[40rem] max-w-[160vw] -translate-x-1/2 rounded-full bg-primary/25 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-72 bg-gradient-to-b from-primary/10 to-transparent" />

      <div className="flex w-full max-w-sm flex-col gap-7 [@media(max-height:860px)]:gap-5 [@media(max-height:820px)]:gap-3">
        <div className="flex flex-col items-center gap-4 text-center [@media(max-height:860px)]:gap-3">
          {/* the mark above the name; on a short screen, beside it */}
          <div className="flex flex-col items-center gap-4 [@media(max-height:860px)]:gap-3 [@media(max-height:820px)]:flex-row">
            <div className="rounded-[23%] shadow-[0_14px_44px_-6px] shadow-primary/60 ring-1 ring-primary/40">
              <BrandMark size={84} className="block [@media(min-height:821px)_and_(max-height:860px)]:size-16 [@media(max-height:820px)]:size-10" />
            </div>
            <span className="text-3xl font-extrabold leading-none tracking-tight text-foreground [@media(max-height:820px)]:text-2xl" data-testid="auth-brand-name">
              {BRAND.name}
            </span>
          </div>
          {tagline && (
            <p className="max-w-[32ch] text-balance text-sm leading-relaxed text-muted-foreground [@media(max-height:820px)]:hidden" data-testid="auth-tagline">
              {BRAND.description}
            </p>
          )}
          <div aria-hidden="true" className="flex items-center gap-2 [@media(max-height:860px)]:hidden">
            <PartBadge part="life" size={18} />
            <PartBadge part="quit" size={18} />
            <PartBadge part="dating" size={18} />
          </div>
        </div>

        <Card className="gap-5 [@media(max-height:820px)]:gap-3 overflow-hidden border-primary/30 bg-card/90 pt-0 shadow-xl shadow-primary/10 backdrop-blur sm:gap-6 sm:pt-0 [&_[data-slot=button]]:h-12 [&_[data-slot=button]]:text-base [&_[data-slot=button]]:font-semibold [&_[data-slot=input]]:h-12 [&_[data-slot=input]]:bg-background/60">
          <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-primary via-primary/70 to-primary" />
          {switcher && (
            <div className="px-4 pt-1 sm:px-6">
              <AuthSwitch current={switcher.current} next={switcher.next} />
            </div>
          )}
          <CardHeader className={switcher ? "pt-0" : "pt-1"}>
            <CardTitle className={`text-3xl font-bold tracking-tight [@media(max-height:860px)]:text-2xl ${switcher ? "[@media(max-height:600px)]:sr-only" : ""}`}>{title}</CardTitle>
            <CardDescription className="text-sm [@media(max-height:820px)]:hidden">{description}</CardDescription>
          </CardHeader>
          <CardContent>{children}</CardContent>
        </Card>
      </div>
    </div>
  )
}
