"use client"

import { useState, useTransition, useMemo, useRef, useEffect, type ReactNode } from "react"
import { LogOutButton } from "@/components/LogOutButton"
import { ROUTES } from "@/src/shared/routes"
import { facetFor } from "@/src/shared/facets"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  User,
  Settings,
  Sliders,
  CreditCard,
  Trophy,
  TrendingUp,
  CircleDot,
  Mic,
  RotateCcw,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  Globe,
  LocateFixed,
  Search,
  Check,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import type { SandboxSettings } from "@/src/scenarios/config"
import { PRODUCTS } from "@/src/home"
import type { SettingsPageProps } from "../types"
import { DIFFICULTY_OPTIONS } from "../types"
import { ComingSoon } from "@/src/shared/components/ComingSoon"
import { VOICE_LANGUAGES, DEFAULT_VOICE_LANGUAGE, getVoiceLanguageLabel } from "@/src/tracking/config"
import { TrainingSettingsCard } from "./TrainingSettingsCard"
import type { TrainingSettings } from "@/src/programs/trainingSettings"
import { timeZoneLongName } from "@/src/shared/dateUtils"
import { FULL_ONLY } from "@/src/shared/siteScope"
import { AppLockRow } from "./AppLockRow"
import { DeleteAccountCard } from "@/src/account/components/DeleteAccountCard"

interface SettingsPageClientProps extends SettingsPageProps {
  /** What this account trains with — see TrainingSettingsCard. */
  training: TrainingSettings
  onUpdateTraining: (settings: TrainingSettings) => Promise<void>
  onUpdateSandboxSettings: (settings: Partial<SandboxSettings>) => Promise<void>
  onResetSandboxSettings: () => Promise<void>
  onUpdateDifficulty: (difficulty: string) => Promise<void>
  onUpdateVoiceLanguage: (language: string) => Promise<void>
  onUpdateTimezone: (timezone: string) => Promise<void>
  onCancelSubscription: () => Promise<{ success: boolean }>
  onReactivateSubscription: () => Promise<{ success: boolean }>
  onOpenBillingPortal: () => Promise<{ url: string } | null>
  /**
   * What You shows above the settings: your dating answers. Drawn by the
   * server page, which has the profile (Plans/site-navigation-build.md, Phase 2).
   */
  datingAnswers?: ReactNode
}

/** "Your Progress" on the Profile tab, put aside by the rebrand (2026-11-19). */
const SHOW_PROGRESS = false

export function SettingsPage({
  user,
  profile,
  subscription,
  stats,
  onUpdateSandboxSettings,
  onResetSandboxSettings,
  onUpdateDifficulty,
  onUpdateVoiceLanguage,
  onUpdateTimezone,
  training,
  onUpdateTraining,
  onCancelSubscription,
  onReactivateSubscription,
  onOpenBillingPortal,
  datingAnswers,
}: SettingsPageClientProps) {
  const router = useRouter()
  /* TWO TRANSITIONS, NOT ONE.
     One shared `isPending` used to gate all 25 controls on this page, so saving
     any single preference disabled every other one -- including the ones on
     other tabs and the billing buttons -- for the whole round trip (measured:
     1.9s on the dev server). A second click inside that window hit a disabled
     control: no state change, no request, no error. The user's click vanished.

     `isSavingPreference` now drives an indicator ONLY and never disables
     anything: preferences are last-write-wins, so there is nothing to protect.
     `isAccountPending` still disables its own buttons, because cancelling a
     subscription or resetting every sandbox setting must not be double-fired. */
  const [isSavingPreference, startPreferenceTransition] = useTransition()
  const [isAccountPending, startAccountTransition] = useTransition()
  const [sandboxSettings, setSandboxSettings] = useState<SandboxSettings>(
    profile.sandbox_settings
  )
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [showResetDialog, setShowResetDialog] = useState(false)
  const [currentDifficulty, setCurrentDifficulty] = useState(
    profile.difficulty || "beginner"
  )
  const [currentVoiceLanguage, setCurrentVoiceLanguage] = useState(
    profile.voice_language || DEFAULT_VOICE_LANGUAGE
  )
  const [currentTimezone, setCurrentTimezone] = useState(
    profile.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone
  )
  const [timezoneSearch, setTimezoneSearch] = useState("")
  const [showTimezoneDropdown, setShowTimezoneDropdown] = useState(false)
  const timezoneDropdownRef = useRef<HTMLDivElement>(null)

  const handleSandboxToggle = (
    category: keyof SandboxSettings,
    key: string,
    value: boolean
  ) => {
    /* FUNCTIONAL UPDATE, NOT A SNAPSHOT.
       Building the next object from the `sandboxSettings` captured in this
       render meant two toggles flipped before the next render both started from
       the SAME old value, so the second one erased the first on screen while the
       server (which is sent only the delta below) had them both. Screen and
       database disagreed until a reload. */
    setSandboxSettings((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [key]: value,
      },
    }))

    startPreferenceTransition(async () => {
      await onUpdateSandboxSettings({ [category]: { [key]: value } })
    })
  }

  const handleResetSandbox = () => {
    startAccountTransition(async () => {
      await onResetSandboxSettings()
      router.refresh()
    })
    setShowResetDialog(false)
  }

  const handleCancelSubscription = () => {
    startAccountTransition(async () => {
      await onCancelSubscription()
      router.refresh()
    })
    setShowCancelDialog(false)
  }

  const handleReactivateSubscription = () => {
    startAccountTransition(async () => {
      await onReactivateSubscription()
      router.refresh()
    })
  }

  const handleBillingPortal = () => {
    startAccountTransition(async () => {
      const result = await onOpenBillingPortal()
      if (result?.url) {
        window.open(result.url, "_blank")
      }
    })
  }

  const handleDifficultyChange = (difficulty: string) => {
    setCurrentDifficulty(difficulty)
    startPreferenceTransition(async () => {
      await onUpdateDifficulty(difficulty)
    })
  }

  const handleVoiceLanguageChange = (language: string) => {
    setCurrentVoiceLanguage(language)
    startPreferenceTransition(async () => {
      await onUpdateVoiceLanguage(language)
    })
  }

  const handleTimezoneChange = (timezone: string) => {
    setCurrentTimezone(timezone)
    setShowTimezoneDropdown(false)
    setTimezoneSearch("")
    startPreferenceTransition(async () => {
      await onUpdateTimezone(timezone)
    })
  }

  const handleDetectTimezone = () => {
    const detected = Intl.DateTimeFormat().resolvedOptions().timeZone
    handleTimezoneChange(detected)
  }

  const allTimezones = useMemo(() => {
    try {
      return Intl.supportedValuesOf("timeZone")
    } catch {
      return ["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Europe/Paris", "Asia/Tokyo", "Asia/Shanghai", "Australia/Sydney"]
    }
  }, [])

  const filteredTimezones = useMemo(() => {
    if (!timezoneSearch) return allTimezones.slice(0, 50)
    const query = timezoneSearch.toLowerCase()
    return allTimezones.filter((tz) => tz.toLowerCase().includes(query)).slice(0, 50)
  }, [allTimezones, timezoneSearch])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (timezoneDropdownRef.current && !timezoneDropdownRef.current.contains(event.target as Node)) {
        setShowTimezoneDropdown(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const product = subscription
    ? PRODUCTS.find((p) => p.id === subscription.productId)
    : null


  return (
    <div className="min-h-dvh bg-background">
      <main className="mx-auto max-w-6xl px-4 sm:px-8 py-6 sm:py-8">
        {/* No Back control: Settings is a tab destination, and the app's frame
            is the way out. A "Back" here made it look like part of the page
            you came from. Plans/site-structure.md, D7. */}
        {/* YOU (the fourth tab since 2026-11-10): Settings, plus your dating
            answers and Log Out, which lived in the More sheet. Your level is
            the Profile tab's "Levels & XP", not tracked yet. */}
        <div className="mb-6 flex items-center justify-between gap-3">
          <h1 className="text-xl font-semibold">You</h1>
          <LogOutButton>
            {({ onClick, busy }) => (
              <Button variant="outline" size="sm" type="button" onClick={onClick} disabled={busy} data-testid="you-logout-button">
                Log Out
              </Button>
            )}
          </LogOutButton>
        </div>
        <Tabs defaultValue="profile" className="space-y-6">
          {/* In the launch site and the app only Profile is offered: Scenarios and Dating
              are not in it, and Billing sells (src/shared/siteScope.ts). Profile opens first. */}
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:grid-cols-4" {...FULL_ONLY}>
            <TabsTrigger value="profile" className="gap-2" data-testid="settings-tab-profile">
              <User className="h-4 w-4" />
              <span className="hidden sm:inline">Profile</span>
            </TabsTrigger>
            <TabsTrigger value="sandbox" className="gap-2" data-testid="settings-tab-sandbox">
              <Sliders className="h-4 w-4" />
              <span className="hidden sm:inline">Scenarios</span>
            </TabsTrigger>
            <TabsTrigger value="game" className="gap-2">
              <CircleDot className="h-4 w-4" />
              <span className="hidden sm:inline">Dating</span>
            </TabsTrigger>
            <TabsTrigger value="subscription" className="gap-2">
              <CreditCard className="h-4 w-4" />
              <span className="hidden sm:inline">Billing</span>
            </TabsTrigger>
          </TabsList>

          {/* Saving happens in the background now that nothing is disabled while
              it runs, so this is the only thing telling the user a change was
              taken. It reserves its own height so the tabs never jump. */}
          <div className="h-5 -mt-2" aria-live="polite" data-testid="settings-save-status">
            {isSavingPreference && (
              <span className="text-xs font-semibold text-primary">Saving…</span>
            )}
          </div>

          {/* Profile Tab */}
          <TabsContent value="profile" className="space-y-6">
            {/* Account Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Account Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="text-muted-foreground">Email</Label>
                    <p className="mt-1 font-medium" data-testid="profile-user-email">{user.email}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Member Since</Label>
                    <p className="mt-1 font-medium">
                      {/* IN THE ACCOUNT'S ZONE. With no `timeZone` this was the
                          server's zone during SSR and the browser's after, so an
                          account created 31 August 23:30 UTC read "August" on
                          the server and "September" in Copenhagen — a hydration
                          mismatch on the way in, and the wrong month after. */}
                      {new Date(profile.created_at).toLocaleDateString("en-US", {
                        month: "long",
                        year: "numeric",
                        timeZone: currentTimezone,
                      })}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* The phone app's own lock: shown in the app only (AppLockRow). */}
            <AppLockRow />

            {/* Training is a Life tool: its card takes the Life colour even on You
                (rule R2, docs/product/look.md). Not in the launch site: weights and plates are
                not core (src/shared/siteScope.ts), so You there is the account, as the tab list above says. */}
            <div data-facet={facetFor(ROUTES.training)} data-testid="training-card" {...FULL_ONLY}>
              <TrainingSettingsCard initial={training} onSave={onUpdateTraining} />
            </div>

            {/* Stats. "Your Progress" put aside by the rebrand, 2026-11-19 (Levels & XP
                not tracked yet): flip SHOW_PROGRESS to bring it back. */}
            {SHOW_PROGRESS && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="h-5 w-5" />
                  Your Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Level and XP are not tracked by anything yet. See ComingSoon. */}
                <ComingSoon
                  title="Levels & XP"
                  description="Your level will follow the sessions and practice you actually log. Nothing feeds it yet, so there is no number worth showing."
                />

                {/* Stats Grid */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg bg-muted/50 p-4 text-center">
                    <TrendingUp className="mx-auto mb-2 h-6 w-6 text-primary" />
                    <p className="text-2xl font-bold">{stats.totalScenarios ?? "—"}</p>
                    <p className="text-sm text-muted-foreground">Total Scenarios</p>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-4 text-center">
                    <CircleDot className="mx-auto mb-2 h-6 w-6 text-primary" />
                    <p className="text-2xl font-bold">{stats.averageScore === null ? "—" : `${stats.averageScore}/10`}</p>
                    <p className="text-sm text-muted-foreground">Avg Score (Last 10)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            )}

            {/* Timezone */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Timezone
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Used for goal reset timing (e.g., weekly goals reset Sunday at midnight in your timezone)
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <Label className="text-muted-foreground">Current Timezone</Label>
                    <p className="mt-1 font-medium">{currentTimezone.replace(/_/g, " ")}</p>
                    {/* THE NAME OF THE ZONE, not the time in it. This printed
                        `.split(", ").pop()` of a full `toLocaleString`, and the
                        last comma-separated chunk of that is the wall clock to
                        the second: the server rendered 5:36:44, the browser
                        hydrated at 5:36:45, React binned the tree and rebuilt
                        it, and whoever read the line got a clock that was
                        already wrong and would never tick. */}
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {timeZoneLongName(currentTimezone)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleDetectTimezone}
                    className="shrink-0"
                  >
                    <LocateFixed className="mr-2 h-4 w-4" />
                    Detect
                  </Button>
                </div>

                <div className="relative" ref={timezoneDropdownRef}>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search timezones..."
                      value={timezoneSearch}
                      onChange={(e) => {
                        setTimezoneSearch(e.target.value)
                        setShowTimezoneDropdown(true)
                      }}
                      onFocus={() => setShowTimezoneDropdown(true)}
                      className="pl-9"
                    />
                  </div>
                  {showTimezoneDropdown && (
                    <div className="absolute z-50 mt-1 w-full max-h-60 overflow-y-auto rounded-md border border-border bg-popover shadow-md">
                      {filteredTimezones.length === 0 ? (
                        <div className="px-3 py-2 text-sm text-muted-foreground">No timezones found</div>
                      ) : (
                        filteredTimezones.map((tz) => (
                          <button
                            key={tz}
                            type="button"
                            onClick={() => handleTimezoneChange(tz)}
                            className={`flex w-full items-center justify-between px-3 py-2 text-sm text-left transition-colors hover:bg-muted ${
                              tz === currentTimezone ? "bg-primary/10 text-primary" : ""
                            }`}
                          >
                            <span>{tz.replace(/_/g, " ")}</span>
                            {tz === currentTimezone && <Check className="h-4 w-4 text-primary" />}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* DATING, LAST (Plans/rebrand-10kdaysclub.md, Phase 6): the dating questions
                and preferences opened this page; You is everyone's, so they come after
                the account's own settings. */}
            {/* Not in the launch site or the app, which hold no dating yet (src/shared/siteScope.ts). */}
            <section className="space-y-6" aria-labelledby="you-dating" data-testid="you-dating" {...FULL_ONLY}>
              <h2 id="you-dating" className="text-lg font-semibold">Dating</h2>
              {datingAnswers}
              {/* Preferences Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Your Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label className="text-muted-foreground">Age Range</Label>
                      <p className="mt-1 font-medium">
                        {profile.age_range_start || 18} - {profile.age_range_end || 35} years
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Primary Region</Label>
                      <p className="mt-1 font-medium capitalize">
                        {profile.preferred_region?.replace(/-/g, " ") || "Not set"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Archetypes</Label>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {profile.archetype && (
                          <Badge variant="secondary" className="capitalize">
                            {profile.archetype.replace(/_/g, " ")}
                          </Badge>
                        )}
                        {profile.secondary_archetype && (
                          <Badge variant="outline" className="capitalize">
                            {profile.secondary_archetype.replace(/_/g, " ")}
                          </Badge>
                        )}
                        {profile.tertiary_archetype && (
                          <Badge variant="outline" className="capitalize">
                            {profile.tertiary_archetype.replace(/_/g, " ")}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <ComingSoon
                      variant="row"
                      title="Experience level"
                      description="Replaced by levels that track what you do."
                    />
                  </div>
                  <div className="pt-2">
                    {/* `asChild`, so the LINK *is* the button. A <button> inside
                        an <a> is invalid HTML and reads as two nested controls. */}
                    <Button variant="outline" size="sm" asChild>
                      <Link href={ROUTES.scenarioPreferences}>Edit Preferences</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </section>
            {/* Last on the Profile tab, so it is in the app too (Plans/app.md, step 5b). */}
            <DeleteAccountCard paying={!!subscription && subscription.status !== "canceled"} />
          </TabsContent>

          {/* Sandbox Tab */}
          <TabsContent value="sandbox" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Sliders className="h-5 w-5" />
                    Scenario Sandbox
                  </CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowResetDialog(true)}
                    disabled={isAccountPending}
                    data-testid="sandbox-reset-button"
                  >
                    <RotateCcw className="mr-2 h-4 w-4" />
                    Reset All
                  </Button>
                </div>
                <p className="text-sm text-muted-foreground">
                  Customize your practice scenarios. Disable elements you want to avoid
                  while keeping your chosen difficulty level.
                </p>
              </CardHeader>
              <CardContent className="space-y-8">
                {/* Weather Settings */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Weather Conditions</h3>
                  <div className="space-y-3">
                    <SettingToggle
                      id="enableBadWeather"
                      label="Bad Weather"
                      description="Rain, cold, windy, overcast conditions"
                      checked={sandboxSettings.weather.enableBadWeather}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("weather", "enableBadWeather", checked)
                      }
                    />
                    <SettingToggle
                      id="enableHotWeather"
                      label="Hot Weather"
                      description="Hot, sunny weather that affects behavior"
                      checked={sandboxSettings.weather.enableHotWeather}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("weather", "enableHotWeather", checked)
                      }
                    />
                    <SettingToggle
                      id="showWeatherDescriptions"
                      label="Show Weather Info"
                      description="Display weather descriptions in scenarios"
                      checked={sandboxSettings.weather.showWeatherDescriptions}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("weather", "showWeatherDescriptions", checked)
                      }
                    />
                  </div>
                </div>

                {/* Energy Settings */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Energy & Mood States</h3>
                  <div className="space-y-3">
                    <SettingToggle
                      id="enableNegativeEnergies"
                      label="Negative Energies"
                      description="Icy, irritated, rushed, stressed, closed moods"
                      checked={sandboxSettings.energy.enableNegativeEnergies}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("energy", "enableNegativeEnergies", checked)
                      }
                    />
                    <SettingToggle
                      id="enableNeutralEnergies"
                      label="Neutral Energies"
                      description="Neutral, preoccupied, focused, distracted moods"
                      checked={sandboxSettings.energy.enableNeutralEnergies}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("energy", "enableNeutralEnergies", checked)
                      }
                    />
                    <SettingToggle
                      id="enableShyEnergies"
                      label="Shy/Withdrawn Energies"
                      description="Shy, melancholic, tired moods"
                      checked={sandboxSettings.energy.enableShyEnergies}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("energy", "enableShyEnergies", checked)
                      }
                    />
                    <SettingToggle
                      id="showEnergyDescriptions"
                      label="Show Energy Cues"
                      description="Display mood/energy hints in scenario descriptions"
                      checked={sandboxSettings.energy.showEnergyDescriptions}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("energy", "showEnergyDescriptions", checked)
                      }
                    />
                  </div>
                </div>

                {/* Movement Settings */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Movement & Obstacles</h3>
                  <div className="space-y-3">
                    <SettingToggle
                      id="enableFastMovement"
                      label="Fast Movement"
                      description="Allow brisk walking or rushing targets"
                      checked={sandboxSettings.movement.enableFastMovement}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("movement", "enableFastMovement", checked)
                      }
                    />
                    <SettingToggle
                      id="enableHeadphones"
                      label="Headphones"
                      description="Allow targets wearing headphones"
                      checked={sandboxSettings.movement.enableHeadphones}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("movement", "enableHeadphones", checked)
                      }
                    />
                  </div>
                </div>

                {/* Display Settings */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Display Options</h3>
                  <div className="space-y-3">
                    <SettingToggle
                      id="showOutfitDescriptions"
                      label="Show Outfit Details"
                      description="Display what she's wearing in scenarios"
                      checked={sandboxSettings.display.showOutfitDescriptions}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("display", "showOutfitDescriptions", checked)
                      }
                    />
                    <SettingToggle
                      id="showOpenerHooks"
                      label="Show Opener Hints"
                      description="Display conversation starter suggestions"
                      checked={sandboxSettings.display.showOpenerHooks}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("display", "showOpenerHooks", checked)
                      }
                    />
                    <SettingToggle
                      id="showCrowdDescriptions"
                      label="Show Crowd Level"
                      description="Display how busy the area is"
                      checked={sandboxSettings.display.showCrowdDescriptions}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("display", "showCrowdDescriptions", checked)
                      }
                    />
                  </div>
                </div>

                {/* Environment Settings */}
                <div className="space-y-4">
                  <h3 className="font-semibold">Environments</h3>
                  <div className="space-y-3">
                    <SettingToggle
                      id="enableGymScenarios"
                      label="Gym Scenarios"
                      description="Include gym and fitness center locations"
                      checked={sandboxSettings.environments.enableGymScenarios}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("environments", "enableGymScenarios", checked)
                      }
                    />
                    <SettingToggle
                      id="enableTransitScenarios"
                      label="Transit Scenarios"
                      description="Include bus stops, train stations, etc."
                      checked={sandboxSettings.environments.enableTransitScenarios}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("environments", "enableTransitScenarios", checked)
                      }
                    />
                    <SettingToggle
                      id="enableCampusScenarios"
                      label="Campus Scenarios"
                      description="Include university/college locations"
                      checked={sandboxSettings.environments.enableCampusScenarios}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle("environments", "enableCampusScenarios", checked)
                      }
                    />
                    <SettingToggle
                      id="enableHighCrowdScenarios"
                      label="Crowded Scenarios"
                      description="Include high crowd density situations"
                      checked={sandboxSettings.environments.enableHighCrowdScenarios}
                      onCheckedChange={(checked) =>
                        handleSandboxToggle(
                          "environments",
                          "enableHighCrowdScenarios",
                          checked
                        )
                      }
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Game Settings Tab */}
          <TabsContent value="game" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CircleDot className="h-5 w-5" />
                  Difficulty Level
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Adjust how challenging your practice scenarios are
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {DIFFICULTY_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      onClick={() => handleDifficultyChange(option.id)}
                      className={`rounded-lg border p-4 text-left transition-all ${
                        currentDifficulty === option.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <p className="font-medium">{option.label}</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {option.description}
                      </p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Voice Language */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  Voice Language
                </CardTitle>
                <p className="text-sm text-muted-foreground">
                  Language used for voice transcription in field reports and session tracking
                </p>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {VOICE_LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => handleVoiceLanguageChange(lang.code)}
                      className={`rounded-lg border p-4 text-left transition-all ${
                        currentVoiceLanguage === lang.code
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      <p className="font-medium">{lang.label}</p>
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Subscription Tab */}
          <TabsContent value="subscription" className="space-y-6">
            {subscription ? (
              <>
                {/* Current Plan */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CreditCard className="h-5 w-5" />
                      Current Subscription
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between rounded-lg bg-muted/50 p-4">
                      <div>
                        <p className="font-semibold">{product?.name || "Subscription"}</p>
                        <p className="text-sm text-muted-foreground">
                          {product
                            ? `$${(product.priceInCents / 100).toFixed(2)}/${
                                product.interval === "year" ? "year" : "month"
                              }`
                            : "Active plan"}
                        </p>
                      </div>
                      <Badge
                        variant={
                          subscription.cancelAtPeriodEnd ? "secondary" : "default"
                        }
                      >
                        {subscription.cancelAtPeriodEnd ? "Canceling" : "Active"}
                      </Badge>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <Label className="text-muted-foreground">Current Period</Label>
                        <p className="mt-1 font-medium">
                          {subscription.currentPeriodStart.toLocaleDateString()} -{" "}
                          {subscription.currentPeriodEnd.toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">
                          {subscription.cancelAtPeriodEnd ? "Access Until" : "Next Billing"}
                        </Label>
                        <p className="mt-1 font-medium">
                          {subscription.currentPeriodEnd.toLocaleDateString()}
                        </p>
                      </div>
                    </div>

                    {subscription.cancelAtPeriodEnd && (
                      <div className="flex items-start gap-3 rounded-lg border border-yellow-500/20 bg-yellow-500/10 p-4">
                        <AlertCircle className="mt-0.5 h-5 w-5 text-yellow-600" />
                        <div>
                          <p className="font-medium text-yellow-600">
                            Subscription Ending
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Your subscription will end on{" "}
                            {subscription.currentPeriodEnd.toLocaleDateString()}. You'll
                            retain access until then.
                          </p>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Manage Subscription */}
                <Card>
                  <CardHeader>
                    <CardTitle>Manage Subscription</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <Button
                      variant="outline"
                      onClick={handleBillingPortal}
                      disabled={isAccountPending}
                      className="w-full sm:w-auto"
                    >
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Manage Payment Method
                    </Button>

                    {subscription.cancelAtPeriodEnd ? (
                      <Button
                        onClick={handleReactivateSubscription}
                        disabled={isAccountPending}
                        className="w-full sm:w-auto"
                      >
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Reactivate Subscription
                      </Button>
                    ) : (
                      <Button
                        variant="destructive"
                        onClick={() => setShowCancelDialog(true)}
                        disabled={isAccountPending}
                        className="w-full sm:w-auto"
                      >
                        Cancel Subscription
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    No Active Subscription
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="mb-4 text-muted-foreground">
                    Subscribe to unlock Scenarios, Ask Coach and Inner Game.
                  </p>
                  <Button asChild>
                    <Link href={ROUTES.pricing}>See prices</Link>
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Reset Sandbox Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Sandbox Settings?</DialogTitle>
            <DialogDescription>
              This will reset all sandbox settings to their defaults. All toggles will be
              turned on.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResetDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleResetSandbox} disabled={isAccountPending}>
              Reset Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Subscription Dialog */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Subscription?</DialogTitle>
            <DialogDescription>
              Your subscription will remain active until{" "}
              {subscription?.currentPeriodEnd.toLocaleDateString()}. After that, you'll
              lose access to premium features.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
              Keep Subscription
            </Button>
            <Button
              variant="destructive"
              onClick={handleCancelSubscription}
              disabled={isAccountPending}
            >
              Cancel Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function SettingToggle({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  id: string
  label: string
  description: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/30 p-4">
      <div className="space-y-0.5">
        <Label htmlFor={id} className="font-medium">
          {label}
        </Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        data-testid={`sandbox-toggle-${id}`}
      />
    </div>
  )
}
