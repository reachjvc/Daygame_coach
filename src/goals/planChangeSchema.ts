/**
 * THE ONE SHAPE A PLAN SAVE MAY HAVE, for the server and for the engine's own checks.
 *
 * `PlanChanges` (`lifePlanTypes.ts`) says what the diff produces; this says what the route accepts.
 * The text caps are `planLimits.ts`'s (the database's own CHECKs), so the number a person is told
 * is the number the database enforces. A save over a cap is answered 422 with the field, the count
 * and the cap, the same body as before; a save of the wrong shape is 400.
 */

import { z } from "zod"
import { PLAN_ROW_KEYS, type PlanChanges, type RowTable } from "@/src/db/lifePlanTypes"
import {
  findPlanBreach,
  findRowShapeProblem,
  limitMessage,
  PLAN_MAX_ROWS_PER_SAVE,
  PLAN_MAX_ROWS_PER_TABLE,
  type LimitBreach,
} from "./planLimits"

const row = z.record(z.string(), z.unknown())
const rows = z.array(row).max(PLAN_MAX_ROWS_PER_TABLE)
const perTable = z
  .object(Object.fromEntries(PLAN_ROW_KEYS.map((k) => [k, rows.optional()])) as Record<RowTable, z.ZodOptional<typeof rows>>)
  .strict()

export const planChangesSchema = z
  .object({
    plan_id: z.string().uuid(),
    plan: z
      .object({
        version: z.number().int().min(0).max(1_000_000).optional(),
        seq: z.number().int().min(0).max(2_000_000_000).optional(),
      })
      .strict(),
    upsert: perTable,
    remove: perTable,
    replace: z.array(z.enum(["values", "answers"])).max(2),
    /** Why a save removes rows, for the snapshot it takes ('start_over'); ignored otherwise. */
    reason: z.string().max(40).optional(),
  })
  .strict()

/** The body of a PATCH: the changes, the revision they were built on and (when the engine sent it) the save's own id. */
export const planSaveBodySchema = z.object({
  changes: planChangesSchema,
  revision: z.number().int().min(0),
  changeId: z.string().uuid().optional(),
})

export type PlanSaveBody = z.infer<typeof planSaveBodySchema>

export type PlanSaveRefusal =
  | { status: 400; error: string }
  /** Refused for what it holds, and it would be refused again: the page waits for an edit instead of retrying. */
  | { status: 422; error: string; field?: string; count?: number; max?: number }

/** The save, valid, or the refusal to answer with. */
export function parsePlanSave(body: unknown): { ok: true; body: PlanSaveBody } | { ok: false; refusal: PlanSaveRefusal } {
  const parsed = planSaveBodySchema.safeParse(body)
  if (!parsed.success) return { ok: false, refusal: { status: 400, error: "Send the changes and the revision you read" } }
  const { changes } = parsed.data

  let total = 0
  for (const table of PLAN_ROW_KEYS) total += (changes.upsert[table]?.length ?? 0) + (changes.remove[table]?.length ?? 0)
  if (total > PLAN_MAX_ROWS_PER_SAVE) return { ok: false, refusal: { status: 422, error: "That save is too large to send at once" } }

  // A text over its cap: refused here, by name, before the database's own CHECK would answer 500
  // and the page would retry the same save for ever.
  const breach: LimitBreach | null = findPlanBreach(changes as Pick<PlanChanges, "upsert">)
  if (breach) return { ok: false, refusal: { status: 422, error: limitMessage(breach), ...breach } }

  for (const table of PLAN_ROW_KEYS) {
    for (const r of changes.upsert[table] ?? []) {
      const problem = findRowShapeProblem(table, r)
      if (problem) return { ok: false, refusal: { status: 422, error: problem } }
    }
  }
  return { ok: true, body: parsed.data }
}
