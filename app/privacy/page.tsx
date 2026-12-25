import { SiteLink } from "@/components/SiteLink"
import { privacyDoc, privacyEmail, tooltextDoc, visibleItems } from "@/src/quit/privacyText"
import withdraw from "@/src/quit/data/withdraw.json"
import { ROUTES } from "@/src/shared/routes"

export const metadata = { title: privacyDoc.title }

export default function PrivacyPage() {
  const t = tooltextDoc.privacy
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <main className="mx-auto max-w-[640px] px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]">
        <SiteLink href={ROUTES.quit} className="flex min-h-11 items-center text-sm text-muted-foreground">
          {t.backToTools}
        </SiteLink>
        <h1 className="mt-1 text-2xl font-semibold leading-tight">{privacyDoc.title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{privacyDoc.draftLine}</p>
        {privacyDoc.sections.map((s) => (
          <section key={s.id} className="mt-6" aria-labelledby={`p-${s.id}`}>
            <h2 id={`p-${s.id}`} className="text-lg font-semibold">
              {s.heading}
            </h2>
            <ul className="mt-2 flex flex-col gap-2">
              {visibleItems(s.items, privacyEmail).map((i) => (
                <li key={i.text} className="leading-relaxed">
                  {i.text}
                </li>
              ))}
            </ul>
            {s.id === "coach" && (
              <SiteLink href={ROUTES.withdraw} className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">
                {withdraw.title}
              </SiteLink>
            )}
            {/* The steps, signed out, on their own page: the web link the Play Store asks for (Plans/app.md, step 5b). */}
            {s.id === "delete" && (
              <SiteLink href="/delete-account" className="mt-2 inline-flex min-h-11 items-center underline underline-offset-4">
                {t.deleteLink}
              </SiteLink>
            )}
          </section>
        ))}
      </main>
    </div>
  )
}
