/**
 * BACKSTAGE: EVERY LIVE-BUT-HIDDEN PART OF THE SITE, IN ONE LIST.
 *
 * The owner asked (2026-11-20) for one page only his account opens, so he stops hunting for
 * tools that work on the live site but that no menu shows. The quit rows (hidden tools, the lab,
 * the coaching page) left on 2026-12-16 with the old quit tools: every old quit address now lands
 * on "Tools for quitting" (next.config.mjs).
 *
 * A new hidden page elsewhere (a flag, a preview address) belongs in SECTIONS below.
 */
import { ROUTES } from "@/src/shared/routes"

export interface BackstageLink {
  id: string
  label: string
  note: string
  href: string
}

export interface BackstageSection {
  id: string
  title: string
  links: BackstageLink[]
}

export function backstageSections(): BackstageSection[] {
  return [
    {
      id: "plan",
      title: "Plan (on a copy of your plan)",
      links: [
        { id: "plan-new", label: "New version of the plan", note: "The plan in short screens, with the version switcher. Your real plan is not touched.", href: ROUTES.planNew },
        { id: "plan-sandbox", label: "Today's plan, on the copy", note: "Exactly today's /plan pages, run on the copy. Use it to compare with the new version.", href: ROUTES.planSandbox },
        { id: "plan-new-role-models", label: "Role models, on the copy", note: "The role model library tied to the copy's council.", href: ROUTES.planNewRoleModels },
      ],
    },
    {
      id: "other",
      title: "Other",
      links: [
        { id: "life", label: "Life", note: "The life tools' own page. Off the front page since 26 December.", href: ROUTES.life },
        { id: "dating", label: "Dating", note: "The dating tools' own page. Off the front page since 26 December.", href: ROUTES.dating },
        { id: "ai-usage", label: "AI usage and cost", note: "Needs the admin key to show numbers.", href: "/admin/ai-usage" },
        { id: "articles", label: "Articles", note: "Empty for now; taken off the menus.", href: ROUTES.articles },
      ],
    },
  ]
}
