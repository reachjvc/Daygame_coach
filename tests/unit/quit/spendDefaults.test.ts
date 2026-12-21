// @vitest-environment node
/**
 * "WHAT DO YOU SPEND ON IT?" STARTS ON A HEAVY USER'S DAY, IN EVERY COUNTRY.
 *
 * His ask (21 Dec 2026): every product is asked by the day, and every box starts on a real number, from the medium to
 * the very high end of what addicts spend ("i spent like 100-250 kr a day on joint when i smoked"). The numbers live in
 * `src/quit/page/data/add.json` ("day": one amount per country, in that country's money).
 */
import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const DATA = path.join(process.cwd(), "src/quit/page/data")
type Prod = { id: string; per: string; day?: Record<string, number> }
const add: Record<string, { kind: string; prods?: Prod[] }> = JSON.parse(readFileSync(path.join(DATA, "add.json"), "utf8"))
const countries = Object.keys(JSON.parse(readFileSync(path.join(DATA, "v6.json"), "utf8")).countries)
const products = Object.values(add).flatMap((a) => (a.kind === "money" ? a.prods || [] : []))

describe("the spend question's starting numbers", () => {
  it("asks every product by the day", () => {
    expect(products.filter((p) => p.per !== "day").map((p) => p.id)).toEqual([])
  })

  it("has a starting amount above zero for every product in every country", () => {
    const missing = products.flatMap((p) => countries.filter((c) => !(Number(p.day?.[c]) > 0)).map((c) => `${p.id} ${c}`))
    expect(missing).toEqual([])
  })
})
