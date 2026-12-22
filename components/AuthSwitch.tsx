import Link from "next/link"

import { cn } from "@/lib/utils"

/**
 * "SIGN UP | LOG IN" AT THE TOP OF BOTH FORMS (his ask, 2026-12-22: "make the
 * login more obvious").
 *
 * The phone app opens on sign-up for anyone signed out (src/native/appGate.ts),
 * so a returning member lands there too. A small "Already have an account?"
 * line under the form was the only way out, and it was easy to miss. Two
 * halves of one switch, the same look as the app's tabs (components/ui/tabs.tsx),
 * make both doors equally plain. They are links, not tabs: each half is its own
 * page with its own address, so Back, sharing and the emails' links keep working.
 */
export function AuthSwitch({ current, next }: { current: "sign-up" | "log-in"; next?: string | null }) {
  const query = next ? `?next=${encodeURIComponent(next)}` : ""
  const halves = [
    { key: "sign-up", href: "/auth/sign-up", label: "Sign up", testId: "auth-switch-sign-up" },
    { key: "log-in", href: `/auth/login${query}`, label: "Log in", testId: "auth-switch-log-in" },
  ] as const
  return (
    <nav aria-label="Sign up or log in" className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1 text-muted-foreground" data-testid="auth-switch">
      {halves.map((half) => {
        const here = half.key === current
        return (
          <Link
            key={half.key}
            href={half.href}
            replace
            aria-current={here ? "page" : undefined}
            className={cn(
              // 44px tall: the site's tap rule.
              "flex h-11 items-center justify-center rounded-sm text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              here ? "bg-background text-foreground shadow-sm" : "hover:text-foreground",
            )}
            data-testid={half.testId}
          >
            {half.label}
          </Link>
        )
      })}
    </nav>
  )
}
