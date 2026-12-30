/** A date key as a day people read, in their own order. */
export function dayText(key: string): string {
  const [y, m, d] = key.split("-").map(Number)
  const date = new Date(y!, m! - 1, d!)
  return Number.isNaN(date.getTime()) ? key : new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(date)
}
