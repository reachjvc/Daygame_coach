/**
 * A FULL CRASH TABLE SKIPS THE NEW REPORT; IT DOES NOT FAIL THE REQUEST.
 *
 * The table refuses a new fault past its ceiling with SQLSTATE 54000 (the
 * `error_reports_ceiling` trigger, 20261218130000_crash_ceiling_and_server_only_corpus.sql).
 * `recordErrorReports` must skip that one report, keep going with the rest of
 * the batch, and count only what it kept. Any other refusal is still an error.
 */

import { describe, it, expect, vi } from "vitest"

type Insert = { fingerprint: string }
type Refusal = { code: string; message: string } | null

const { client } = vi.hoisted(() => {
  const state = {
    known: new Set<string>(),
    refuse: (() => null) as (row: { fingerprint: string }) => Refusal,
  }
  const client = {
    state,
    from: () => ({
      select: () => {
        const query = {
          fingerprint: "",
          eq(column: string, value: string) {
            if (column === "fingerprint") query.fingerprint = value
            return query
          },
          maybeSingle: async () => ({
            data: state.known.has(query.fingerprint) ? { id: query.fingerprint, seen_count: 1 } : null,
            error: null,
          }),
        }
        return query
      },
      update: () => ({ eq: async () => ({ error: null }) }),
      insert: async (row: { fingerprint: string }) => ({ error: state.refuse(row) }),
    }),
  }
  return { client }
})

vi.mock("@/src/db/server", () => ({ createAdminSupabaseClient: () => client }))

import { recordErrorReports, type IncomingReport } from "@/src/db/errorReportRepo"

function report(fingerprint: string): IncomingReport {
  return {
    fingerprint,
    message: `fault ${fingerprint}`,
    stack: null,
    componentStack: null,
    route: "/",
    userAgent: "test",
    release: "r1",
    severity: "error",
    userId: null,
  }
}

describe("recordErrorReports when the crash table is full", () => {
  it("skips the refused new fault and keeps the rest of the batch", async () => {
    client.state.known = new Set(["known"])
    client.state.refuse = (row: Insert) =>
      row.fingerprint === "refused" ? { code: "54000", message: "error_reports: 200 new faults in the last hour is the most it takes" } : null

    await expect(recordErrorReports([report("refused"), report("known"), report("kept")])).resolves.toBe(2)
  })

  it("still fails on any other refusal", async () => {
    client.state.known = new Set()
    client.state.refuse = () => ({ code: "23514", message: "check constraint" })

    await expect(recordErrorReports([report("new")])).rejects.toThrow(/Could not record the report/)
  })
})
