import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { appOpenToAll } from "@/src/native/appGate"
import { AGE_LINE } from "@/src/shared/consentWordings"
import { BRAND } from "@/src/shared/brand"

/**
 * THE APP STORE (iPhone) DRAFTS (Plans/app.md step 10, `mobile/store/ios/`).
 * Apple refuses an app for wrong metadata, a wrong privacy label, or a review
 * note that names something the app does not have, and says so days later.
 * These tests keep the saved drafts inside the limits Apple's pages state
 * (read 2026-12-19) and keep every claim in them tied to a file in the repo.
 * Twin of storeListing.test.ts (Google Play).
 */
const ROOT = join(__dirname, "..", "..", "..")
const DIR = join(ROOT, "mobile", "store", "ios")
const read = (path: string) => readFileSync(join(ROOT, path), "utf8")
const json = <T,>(name: string): T => JSON.parse(readFileSync(join(DIR, name), "utf8")) as T

type Listing = {
  bundleId: string
  name: string
  subtitle: string
  promotionalText: string
  description: { opening: string; rest: string }
  keywords: string
  marketingUrl: string
  privacyPolicyUrl: string
  userPrivacyChoicesUrl: string
  whatsNew: string
}
type PrivacyRow = {
  category: string
  type: string
  collected: boolean
  linkedToUser?: boolean
  tracking?: boolean
  purposes?: string[]
  sure: boolean
}
type Part = { name: string; files: { path: string; contains: string }[] }
type Notes = {
  notesForReview: string
  nativeParts: Part[]
  permissions: { key: string }[]
  reviewAccounts: { placeholders: string[] }
}

const listing = json<Listing>("listing.json")
const fullDescription = `${listing.description.opening}\n\n${listing.description.rest}`
const EMOJI = /\p{Extended_Pictographic}/u
const PROMO = /\b(best|#1|top|new|sale|discount|download now|try now|number one)\b/i

describe("App Store name and texts", () => {
  it("name is the brand name, the same one the phone shows under the icon", () => {
    expect(listing.name).toBe(BRAND.name)
    expect(read("mobile/ios/App/App/Info.plist")).toContain(`<string>${listing.name}</string>`)
  })
  it("name fits Apple's 30 characters", () => {
    expect(listing.name.length).toBeLessThanOrEqual(30)
  })
  it("subtitle fits 30 characters", () => {
    expect(listing.subtitle.length).toBeLessThanOrEqual(30)
  })
  it("promotional text fits 170 characters", () => {
    expect(listing.promotionalText.length).toBeLessThanOrEqual(170)
  })
  it("description fits 4000 characters", () => {
    expect(fullDescription.length).toBeLessThanOrEqual(4000)
  })
  it("what's new fits 4000 characters", () => {
    expect(listing.whatsNew.length).toBeLessThanOrEqual(4000)
  })
  it.each([
    ["name", listing.name],
    ["subtitle", listing.subtitle],
    ["promotional text", listing.promotionalText],
    ["description", fullDescription],
  ])("%s has no emoji and no promo word", (_label, text) => {
    expect(text).not.toMatch(EMOJI)
    expect(text).not.toMatch(PROMO)
  })
})

describe("keywords", () => {
  const words = listing.keywords.split(",")
  it("fit 100 bytes (Apple counts bytes, not characters)", () => {
    expect(Buffer.byteLength(listing.keywords, "utf8")).toBeLessThanOrEqual(100)
  })
  it("have no space after a comma, no empty word, no word of 2 letters or fewer, no repeat", () => {
    expect(listing.keywords).not.toMatch(/, |,,|^,|,$/)
    expect(words.every((w) => w.length > 2)).toBe(true)
    expect(new Set(words).size).toBe(words.length)
  })
  it("do not repeat the app's name (Apple already searches it)", () => {
    expect(listing.keywords.toLowerCase()).not.toContain("10k")
  })
})

describe("the text says only what the iPhone app does today", () => {
  it("carries the health line", () => {
    expect(fullDescription).toContain(
      "not a medical device and does not diagnose, treat, cure, or prevent any medical condition",
    )
  })
  it("promises no cure anywhere but in that line", () => {
    const without = fullDescription.replace("does not diagnose, treat, cure, or prevent any medical condition", "")
    expect(without + listing.promotionalText).not.toMatch(/\b(cure|cures|cured|heal|heals)\b/i)
  })
  it("says nothing is sold inside the app and that it is for adults", () => {
    expect(fullDescription).toContain("Nothing is sold inside the app")
    expect(fullDescription).toContain("18 and over")
  })
  it("mentions no notifications while the iPhone app has no push (no aps-environment entitlement)", () => {
    expect(read("mobile/ios/App/App/App.entitlements")).not.toContain("aps-environment")
    expect(fullDescription + listing.promotionalText + listing.whatsNew).not.toMatch(/notification|push|remind/i)
  })
  it("every phone feature named in the description is in the iPhone code", () => {
    expect(fullDescription).toContain("Dynamic Island")
    expect(read("mobile/ios/App/QuitWidget/TimerLiveActivity.swift")).toContain("DynamicIsland")
    expect(fullDescription).toContain("Face ID")
    expect(read("mobile/ios/App/App/AppLockPlugin.swift")).toContain("deviceOwnerAuthentication")
    expect(fullDescription).toContain("home screen widget")
    expect(read("mobile/ios/App/QuitWidget/QuitWidgetBundle.swift")).toContain("QuitDayWidget")
  })
  it("claims no Stop button on the lock-screen timer (the iPhone has none yet)", () => {
    expect(fullDescription).not.toMatch(/stop button/i)
    // takeStopRequest always answers empty: there is never a tap to hand over.
    expect(read("mobile/ios/App/App/TimerNoticePlugin.swift")).toContain("call.resolve([:])")
  })
})

describe("links", () => {
  it("bundle id is the app's id everywhere", () => {
    expect(listing.bundleId).toBe("com.tenkdaysclub.app")
    expect(read("capacitor.config.ts")).toContain(`appId: "${listing.bundleId}"`)
    expect(read("mobile/ios/App/App.xcodeproj/project.pbxproj")).toContain(`PRODUCT_BUNDLE_IDENTIFIER = ${listing.bundleId};`)
  })
  it("privacy and delete-account addresses are real pages that open without an account", () => {
    for (const url of [listing.privacyPolicyUrl, listing.userPrivacyChoicesUrl]) {
      const path = new URL(url).pathname
      expect(url.startsWith(`https://${BRAND.domain}/`), url).toBe(true)
      expect(existsSync(join(ROOT, "app", path, "page.tsx")), path).toBe(true)
      expect(appOpenToAll(path), path).toBe(true)
    }
    expect(new URL(listing.marketingUrl).hostname).toBe(BRAND.domain)
  })
  it("support address is marked not live until its page exists", () => {
    const support = json<{ supportUrl: { url: string; live: boolean } }>("listing.json").supportUrl
    const path = new URL(support.url).pathname
    const exists = existsSync(join(ROOT, "app", path, "page.tsx")) || existsSync(join(ROOT, "app", "(app)", path, "page.tsx"))
    expect(support.live, "flip live to true only when the page exists, and the other way round").toBe(exists)
  })
})

describe("App Privacy answers", () => {
  const privacy = json<{ tracking: { answer: string }; dataTypes: PrivacyRow[]; accountDeletion: { inApp: string; web: string } }>(
    "app-privacy.json",
  )
  const APPLE_CATEGORIES = [
    "Contact Info", "Health & Fitness", "Financial Info", "Location", "Sensitive Info", "Contacts", "User Content",
    "Browsing History", "Search History", "Identifiers", "Purchases", "Usage Data", "Diagnostics", "Surroundings",
    "Body", "Other Data",
  ]
  const APPLE_PURPOSES = [
    "Third-Party Advertising", "Developer's Advertising or Marketing", "Analytics", "Product Personalization",
    "App Functionality", "Other Purposes",
  ]
  const collected = privacy.dataTypes.filter((r) => r.collected)

  it("says no tracking, and no row is used for tracking", () => {
    expect(privacy.tracking.answer).toMatch(/^No/)
    expect(collected.every((r) => r.tracking === false)).toBe(true)
  })
  it("every collected row is linked or not, and names purposes from Apple's list, none of them advertising", () => {
    for (const r of collected) {
      expect(typeof r.linkedToUser, r.type).toBe("boolean")
      expect(r.purposes?.length, r.type).toBeGreaterThan(0)
      for (const p of r.purposes ?? []) expect(APPLE_PURPOSES, `${r.type}: ${p}`).toContain(p)
      expect(r.purposes, r.type).not.toContain("Third-Party Advertising")
      expect(r.purposes, r.type).not.toContain("Developer's Advertising or Marketing")
    }
  })
  it("every row names an Apple category and says whether it is sure", () => {
    for (const r of privacy.dataTypes) {
      expect(typeof r.sure, r.type).toBe("boolean")
      expect(r.category.split(", ").every((c) => APPLE_CATEGORIES.some((a) => c.startsWith(a))), r.category).toBe(true)
    }
  })
  it("declares what sign-up and the tools really keep", () => {
    const types = collected.map((r) => r.type)
    for (const t of ["Name", "Email Address", "User ID", "Health", "Other User Content", "Crash Data"]) expect(types).toContain(t)
  })
  it("email is asked at sign-up and a name only by the coach form, as declared", () => {
    const signUp = read("app/auth/sign-up/page.tsx")
    expect(signUp).toContain("email")
    expect(signUp).not.toContain("full_name")
    expect(read("src/quit/coachApply.ts")).toContain("name: string")
  })
  it("declares the visitor count as product interaction, not linked to anyone, while it stores no account id", () => {
    const row = privacy.dataTypes.find((r) => r.type === "Product Interaction")
    expect(row?.collected).toBe(true)
    expect(row?.linkedToUser).toBe(false)
    expect(read("src/db/siteVisitsRepo.ts")).not.toMatch(/user_?id/i)
  })
  it("has no Device ID row while the iPhone app has no notifications", () => {
    expect(read("mobile/ios/App/App/App.entitlements")).not.toContain("aps-environment")
    expect(collected.map((r) => r.type)).not.toContain("Device ID")
  })
  it("its deletion path names the real button, the real word and the real page", () => {
    const card = read("src/account/components/DeleteAccountCard.tsx")
    expect(card).toContain("Delete my account")
    expect(read("src/account/confirmWord.ts")).toContain('"DELETE"')
    expect(privacy.accountDeletion.inApp).toContain("Delete my account")
    expect(privacy.accountDeletion.inApp).toContain("type DELETE")
    expect(privacy.accountDeletion.web).toContain(listing.userPrivacyChoicesUrl)
    expect(read("app/delete-account/page.tsx")).toContain("Delete my account")
  })
})

describe("App Review notes", () => {
  const notes = json<Notes>("review-notes.json")

  it("fit 4000 characters", () => {
    expect(notes.notesForReview.length).toBeLessThanOrEqual(4000)
  })
  it("name every placeholder they use, and use every placeholder named", () => {
    const used = new Set(notes.notesForReview.match(/<[A-Z_0-9]+>/g) ?? [])
    expect([...used].sort()).toEqual([...notes.reviewAccounts.placeholders].sort())
  })
  it("put no real password or email in the repo", () => {
    expect(notes.notesForReview).not.toMatch(/(?<![<\w])[\w.+-]+@(?!\S*>)[\w-]+\.[a-z]{2,}/i)
  })
  it("name each native part, and each part's proof is in the iPhone code", () => {
    expect(notes.nativeParts.length).toBeGreaterThanOrEqual(4)
    for (const part of notes.nativeParts) {
      expect(notes.notesForReview, part.name).toContain(part.name === "tenkdaysclub://quit" ? part.name : part.name.split(" ").slice(0, 2).join(" "))
      for (const f of part.files) {
        expect(existsSync(join(ROOT, f.path)), `${part.name}: ${f.path}`).toBe(true)
        expect(read(f.path), `${part.name}: ${f.path}`).toContain(f.contains)
      }
    }
  })
  it("name the guidelines it answers: 4.2, 3.1, 5.1.1(v), 4.8", () => {
    for (const rule of ["(4.2)", "(3.1)", "(5.1.1(v))", "rule 4.8"]) expect(notes.notesForReview).toContain(rule)
  })
  it("tell the reviewer where to delete, with the real button and the real page", () => {
    expect(notes.notesForReview).toContain("Delete my account")
    expect(notes.notesForReview).toContain(listing.userPrivacyChoicesUrl)
  })
  it("promise a sign-in that really is email and password only (rule 4.8)", () => {
    expect(read("app/auth/login/page.tsx")).not.toMatch(/signInWithOAuth|signInWithIdToken/)
    expect(read("app/auth/sign-up/page.tsx")).not.toMatch(/signInWithOAuth|signInWithIdToken/)
  })
  it("say the app lock is off by default and that it asks every time the app opens", () => {
    expect(notes.notesForReview).toContain("Turn it on")
    expect(read("mobile/ios/App/App/AppLockPlugin.swift")).toContain("UserDefaults.standard.bool(forKey: Self.defaultsKey)")
  })
  it("every phone permission has its purpose line in Info.plist", () => {
    const plist = read("mobile/ios/App/App/Info.plist")
    for (const p of notes.permissions) expect(plist, p.key).toContain(`<key>${p.key}</key>`)
  })
  it("no phone permission is declared that the notes do not explain", () => {
    const plistKeys = [...read("mobile/ios/App/App/Info.plist").matchAll(/<key>(NS\w+UsageDescription)<\/key>/g)].map((m) => m[1])
    expect(plistKeys.sort()).toEqual(notes.permissions.map((p) => p.key).sort())
  })
  it("claim 'no purchases' only while no coaching payment link is set", () => {
    const offer = JSON.parse(read("src/quit/data/offer.json")) as { paymentLinkUrl: string | null }
    expect(offer.paymentLinkUrl, "a payment link needs a decision under Apple 3.1 before it can show in the app").toBeNull()
    expect(notes.notesForReview).toContain("Nothing is sold inside the app")
    expect(read("src/home/components/CheckoutButton.tsx")).toContain("WEB_ONLY")
  })
})

describe("age rating and screenshots", () => {
  const age = json<{ result: { expected: string }; rows: { topic: string; answer: string; sure: boolean }[]; madeForKids: string }>("age-rating.json")
  const shots = json<{ iphone: { sizes: number[][] }; ipad: { required: string } }>("screenshots.json")

  it("expects 18+ and the sign-up line says 18, so the two agree", () => {
    expect(age.result.expected).toBe("18+")
    expect(AGE_LINE).toContain("18 or older")
    expect(read("app/auth/sign-up/page.tsx")).toContain("AGE_LINE")
  })
  it("never says Made for Kids", () => {
    expect(age.madeForKids).toMatch(/^No/)
  })
  it("says Frequent to alcohol, tobacco and drug references and no to graphic sexual content", () => {
    expect(age.rows.find((r) => r.topic.startsWith("Alcohol"))?.answer).toBe("Frequent")
    expect(age.rows.find((r) => r.topic.startsWith("Graphic sexual"))?.answer).toBe("None")
  })
  it("every row says whether it is sure", () => {
    expect(age.rows.every((r) => typeof r.sure === "boolean")).toBe(true)
  })
  it("lists the Dynamic Island size Apple requires, and lists no size twice", () => {
    const keys = shots.iphone.sizes.map((s) => s.join("x"))
    expect(keys).toContain("1179x2556")
    expect(new Set(keys).size).toBe(keys.length)
  })
  it("the iPad screenshot rule matches the project's device setting", () => {
    const runsOnIpad = /TARGETED_DEVICE_FAMILY = "1,2"/.test(read("mobile/ios/App/App.xcodeproj/project.pbxproj"))
    expect(shots.ipad.required.includes("TARGETED_DEVICE_FAMILY = 1,2")).toBe(runsOnIpad)
  })
})

describe("the plan points at the drafts", () => {
  it("Plans/app.md step 10 names mobile/store/ios", () => {
    expect(read("Plans/app.md")).toContain("mobile/store/ios")
  })
})
