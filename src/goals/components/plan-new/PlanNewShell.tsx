"use client"

import type { ReactNode } from "react"
import { PlanStoreProvider } from "@/src/goals/planStore"
import { PlanSandboxBanner } from "@/src/goals/components/PlanSandboxBanner"
import { ROUTES } from "@/src/shared/routes"
import { RoleModelsHomeContext } from "@/src/role-models/RoleModelsHome"
import { PlanNewProvider } from "./PlanNewContext"
import { RealStepSessionProvider } from "./RealStep"
import { VersionSwitcher } from "./Versions"
import { usePlanNew } from "./PlanNewContext"
import { sequenceOfPlan } from "@/src/goals/planSteps/planSequences"
import { markStartOld } from "@/src/goals/planStore/usePlanStore"

/** The copy space banner above every page of the new version, and the store every screen reads. */
export function PlanNewShell({ sandboxId, timezone = "UTC", children }: { sandboxId: string; timezone?: string; children: ReactNode }) {
  return (
    <PlanStoreProvider account={sandboxId}>
      <PlanNewProvider account={sandboxId} timezone={timezone}>
        <RealStepSessionProvider>
          {/* The library is mounted under /plan/new/role-models, where its council is the copy space's own. */}
          <RoleModelsHomeContext.Provider value={ROUTES.planNewRoleModels}>
            <div className="min-h-screen bg-zinc-950 text-zinc-100">
              <div className="mx-auto w-full max-w-xl px-4 pt-3">
                <CopySpaceBanner sandboxId={sandboxId} />
                <VersionSwitcher />
              </div>
              {children}
            </div>
          </RoleModelsHomeContext.Provider>
        </RealStepSessionProvider>
      </PlanNewProvider>
    </PlanStoreProvider>
  )
}

/** The banner, told to start the next empty copy as Old when Old is what is being tried. */
function CopySpaceBanner({ sandboxId }: { sandboxId: string }) {
  const { plan } = usePlanNew()
  const old = !!sequenceOfPlan(plan).whole
  return <PlanSandboxBanner sandboxId={sandboxId} basePath={ROUTES.planNew} wording="new" beforeReset={old ? markStartOld : undefined} />
}
