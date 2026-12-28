import type React from "react"
import type { CSSProperties } from "react"
import type { Metadata, Viewport } from "next"
import Script from "next/script"
import { Geist, Geist_Mono } from "next/font/google"
import { ViewportHeightUpdater } from "@/components/ViewportHeightUpdater"
import { ClockSync } from "@/components/ClockSync"
import { HistoryBarrierProvider } from "@/src/shared/HistoryBarrierContext"
import "./globals.css"
import { BRAND, LIVE_URL_UNTIL_DOMAIN } from "@/src/shared/brand"
import { FacetScope } from "@/components/FacetScope"
import { ErrorReporting } from "@/src/shared/components/ErrorReporting"
import { StaleWorkerCleanup } from "@/src/shared/components/StaleWorkerCleanup"
import { APP_FLAG_SCRIPT } from "@/src/native/appMode"
import { FULL_FLAG_SCRIPT } from "@/src/shared/siteScope"
import { ScopeFlagSync } from "@/src/shared/components/ScopeFlagSync"
import { VisitCounter } from "@/src/shared/components/VisitCounter"
import { AppQuitWidget } from "@/src/native/AppQuitWidget"
import { AppUpdateGate } from "@/src/native/AppUpdateGate"
import { AppDownloads } from "@/src/native/AppDownloads"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const geistMono = Geist_Mono({
  // Not preloaded: the first screen of most pages draws no monospace text, and a
  // preloaded font is downloaded whether it is used or not (about 23 KB).
  preload: false,
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

/**
 * The two font names, written on <body> itself. next/font's own way is a class
 * (`geistSans.variable`) whose name is made from the build's ID, and on Vercel
 * the page and the stylesheet got two different ones: the live site then drew
 * every page in the device's own font (seen 2026-12-28).
 */
const FONT_NAMES = {
  "--font-geist-sans": geistSans.style.fontFamily,
  "--font-geist-mono": geistMono.style.fontFamily,
} as CSSProperties

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Deliberately no maximum-scale / user-scalable: false. That is the usual way
  // to stop iOS zooming when a field is tapped, and it also stops anyone who
  // needs to magnify the screen. The fields are 16px on phones instead.
  themeColor: "#0b1120",
}

export const metadata: Metadata = {
  // Absolute address for the link-preview picture. Falls back to the current
  // live address until the real domain is set up (Plan Phase 8).
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || LIVE_URL_UNTIL_DOMAIN),
  title: { default: BRAND.name, template: "%s · " + BRAND.name },
  description: BRAND.description,
  icons: {
    icon: [
      {
        url: "/icon-light-32x32.png",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: "/icon-dark-32x32.png",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: "/icon.svg",
        type: "image/svg+xml",
      },
    ],
    apple: "/apple-icon.png",
  },
  // Installed on an iPhone this opens without browser chrome; the status bar is
  // drawn over the page, which is why the layout uses safe-area insets.
  appleWebApp: {
    capable: true,
    // The name under the icon on an iPhone home screen. Was "Time", which
    // made one feature look like the whole product. See app/manifest.ts.
    title: BRAND.short,
    statusBarStyle: "black-translucent",
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    // suppressHydrationWarning: the app-flag script below may add `data-app`, and the scope script `data-full`,
    // to <html> before React hydrates (src/native/appMode.ts). Only <html>'s
    // own attributes are exempt; everything inside is still checked.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Inside the phone app, marks <html data-app> before anything draws,
            so the app-only and web-only parts never flash (src/native/appMode.ts). */}
        <script dangerouslySetInnerHTML={{ __html: APP_FLAG_SCRIPT }} />
        {/* For an account that sees the whole site, marks <html data-full> before
            anything draws, so the links to it never flash (src/shared/siteScope.ts). */}
        <script dangerouslySetInnerHTML={{ __html: FULL_FLAG_SCRIPT }} />
      </head>
      <body className="font-sans antialiased" style={FONT_NAMES}>
        <ErrorReporting />
        {/* Shows or hides the links to the whole site after a move inside it, as after signing in (src/shared/siteScope.ts). */}
        <ScopeFlagSync />
        <VisitCounter />
        {/* Development only: a worker left over from a production build on this
            same address serves stale styles and fonts over the dev server. It
            used to be cleared only on the two pages that mount the tracker. */}
        <StaleWorkerCleanup />
        <ViewportHeightUpdater />
        {/* Every signed-in page files things by date, so the account has to
            know which day it is on before any of them draw. Does nothing when
            signed out, and nothing at all if a zone was ever set. */}
        <ClockSync />
        {/* phone app only: hands the quit day to the home-screen widget (src/native/AppQuitWidget.tsx) */}
        <AppQuitWidget />
        {/* phone app only: "Please update" when the app is older than the site allows (src/native/appVersion.ts) */}
        <AppUpdateGate />
        {/* phone app only: download buttons save to the phone (src/native/AppDownloads.tsx) */}
        <AppDownloads />
        {/* The feedback flag on every page but the front page, the quit page too (public/feedback.js). Fetched once the
            page is loaded and the browser is idle, so it is no part of the first screen's weight; automated browsers
            fetch it only when a test asks (`__feedbackAnywhere`), so the pages they measure stay as approved. */}
        <Script id="feedback-flag" strategy="lazyOnload">
          {`if(!navigator.webdriver||window.__feedbackAnywhere){var s=document.createElement("script");s.src="/feedback.js";s.async=true;document.body.appendChild(s)}`}
        </Script>
        <HistoryBarrierProvider>
          {/* each page in its part's colour: src/shared/facets.ts */}
          <FacetScope>{children}</FacetScope>
        </HistoryBarrierProvider>
      </body>
    </html>
  )
}
