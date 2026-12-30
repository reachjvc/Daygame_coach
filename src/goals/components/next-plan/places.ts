import { ROUTES } from "@/src/shared/routes"

/** Where the next plan and the earlier ones are, on the real plan and on the copy space. */
export const planPlaces = (sandbox: boolean) =>
  sandbox
    ? { nextHref: ROUTES.planNewNext, earlierHref: ROUTES.planNewEarlier }
    : { nextHref: ROUTES.planNext, earlierHref: ROUTES.planEarlier }

/** `?id=` of the Earlier plans page for the plan in use, read only. */
export const PLAN_NOW = "now"
