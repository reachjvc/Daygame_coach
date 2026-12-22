/**
 * A page address as the visitor count keeps it: no ids, no query, no hash. "/time/3f2c…/edit" becomes
 * "/time/:id/edit", so an address can never carry something that points to one person.
 */
export function placeOfPath(pathname: string): string {
  const parts = pathname
    .split("?")[0]!
    .split("#")[0]!
    .toLowerCase()
    .split("/")
    .filter(Boolean)
    .map((seg) => (/^[a-z][a-z-]{0,30}$/.test(seg) ? seg : ":id"))
  const path = "/" + parts.join("/")
  return path.length > 80 ? path.slice(0, 80) : path
}
