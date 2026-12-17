/**
 * THE WORDS SHOWN NEXT TO A BOX ARE THE WORDS THE DATABASE KEEPS
 * (src/shared/consentWordings.ts, supabase/migrations/20261218100000_save_with_consent.sql).
 * A yes points at a wording id; if the page showed other words than the row
 * holds, the record would not say what the person agreed to.
 */
import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { CONSENT_WORDINGS } from "@/src/shared/consentWordings"

const migration = readFileSync(join(process.cwd(), "supabase/migrations/20261218100000_save_with_consent.sql"), "utf8")

describe("consent wordings", () => {
  for (const w of Object.values(CONSENT_WORDINGS)) {
    it(`${w.id}: the migration inserts the same words and purposes`, () => {
      const purposes = `array[${w.purposes.map((p) => `'${p}'`).join(", ")}]`
      const row = `('${w.id}', ${purposes},\n   '${w.text.replace(/'/g, "''")}')`
      expect(migration).toContain(row)
    })
  }
})
