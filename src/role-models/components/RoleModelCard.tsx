"use client"

import Link from "next/link"
import type { CSSProperties } from "react"

import { type GalleryCardData, initialsOf } from "../format"
import { useRoleModelHref } from "../RoleModelsHome"

/**
 * The category's colours, set once on whatever holds the cards. 232 cards each carrying their own copy
 * made the page some KB heavier on a phone.
 */
export function categoryColors(color: string): CSSProperties {
  return {
    "--cat": color,
    "--cat-edge": `${color}99`,
    "--cat-line": `${color}66`,
    "--cat-glow": `${color}33`,
    "--cat-band": `linear-gradient(135deg, ${color}40, ${color}14)`,
  } as CSSProperties
}

/**
 * One person in the gallery, in the look of the old test gallery
 * (/test/role-models) the owner liked: a dark card with a band in the
 * category's colour, big initials, the name, and value words in their life
 * plan colours. Fixed size, and the whole card is one link, so it works the
 * same by touch, keyboard and mouse. Hover only adds a glow; nothing appears
 * only on hover (D7). The picture itself is still the one placeholder until
 * the look is decided (D6): when it is, the band is where it goes.
 * Its holder sets the category's colours (`categoryColors`).
 */
export function RoleModelCard({
  card,
  category,
  valueColors,
}: {
  card: GalleryCardData
  category: { label: string }
  valueColors: Record<string, string>
}) {
  const roleModelHref = useRoleModelHref()
  return (
    <Link
      href={roleModelHref(card.id)}
      // 232 profiles: prefetching each one that scrolls into view costs the phone data nobody asked for
      prefetch={false}
      className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-gradient-to-b from-zinc-800/50 to-zinc-900 text-left outline-none transition-[border-color,box-shadow] duration-300 hover:border-[var(--cat-edge)] hover:shadow-[0_8px_32px_var(--cat-glow)] focus-visible:ring-2 focus-visible:ring-[var(--cat-edge)]"
      data-testid={`role-model-card-${card.id}`}
    >
      <div
        className="relative flex h-28 items-center justify-center border-b border-[var(--cat-line)] [background:var(--cat-band)]"
        aria-hidden="true"
      >
        <span className="text-5xl font-bold text-[var(--cat)] opacity-60">
          {initialsOf(card.name)}
        </span>
        <span className="absolute right-3 top-2 text-[11px] text-white/45">{card.years}</span>
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-b from-transparent to-zinc-900/80" />
      </div>
      <div className="flex flex-1 flex-col p-4 pt-3">
        <span className="text-base font-bold text-white">{card.name}</span>
        <span className="text-xs text-[var(--cat)]">
          {category.label}
        </span>
        <span className="mt-2 line-clamp-2 text-sm italic leading-snug text-white/60">{card.tagline}</span>
        <span className="mt-auto flex flex-wrap gap-1.5 pt-3">
          {card.values.map((v) => {
            const vc = valueColors[v] ?? "#94a3b8"
            return (
              <span
                key={v}
                className="rounded border border-current/33 bg-current/12 px-2 py-0.5 text-xs"
                style={{ color: vc }}
              >
                {v}
              </span>
            )
          })}
        </span>
      </div>
    </Link>
  )
}
