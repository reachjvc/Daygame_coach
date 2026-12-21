/**
 * JSON that keeps its own text: numbers and strings are kept exactly as written ("2014.0" stays "2014.0"), so a data
 * file can be written out readable (pretty) and built back into the page's one-line form without changing a byte.
 * Used by scripts/quit/build-page.mjs for src/quit/page/data/*.json.
 */

/** Text to a tree. Leaves keep their raw text. */
export function parseJsonText(text) {
  let i = 0
  const ws = () => {
    while (i < text.length && " \t\r\n".includes(text[i])) i++
  }
  const fail = (msg) => {
    throw new Error(`json text: ${msg} at ${i}`)
  }
  function value() {
    ws()
    const c = text[i]
    if (c === "{") {
      i++
      const entries = []
      ws()
      if (text[i] === "}") return i++, { t: "o", entries }
      for (;;) {
        ws()
        if (text[i] !== '"') fail("expected a key")
        const key = string()
        ws()
        if (text[i++] !== ":") fail("expected :")
        entries.push([key, value()])
        ws()
        if (text[i] === ",") {
          i++
          continue
        }
        if (text[i++] === "}") return { t: "o", entries }
        fail("expected , or }")
      }
    }
    if (c === "[") {
      i++
      const items = []
      ws()
      if (text[i] === "]") return i++, { t: "a", items }
      for (;;) {
        items.push(value())
        ws()
        if (text[i] === ",") {
          i++
          continue
        }
        if (text[i++] === "]") return { t: "a", items }
        fail("expected , or ]")
      }
    }
    if (c === '"') return { t: "l", raw: string() }
    const m = /^(?:-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.exec(text.slice(i, i + 40))
    if (!m) fail("unexpected character")
    i += m[0].length
    return { t: "l", raw: m[0] }
  }
  function string() {
    const start = i++
    while (i < text.length && text[i] !== '"') i += text[i] === "\\" ? 2 : 1
    i++
    return text.slice(start, i)
  }
  const tree = value()
  ws()
  if (i !== text.length) fail("text after the value")
  return tree
}

/** The page's one-line form: ", " between items and ": " after a key (what the page was first built with). */
export function compactJsonText(n) {
  if (n.t === "l") return n.raw
  if (n.t === "a") return "[" + n.items.map(compactJsonText).join(", ") + "]"
  return "{" + n.entries.map(([k, v]) => k + ": " + compactJsonText(v)).join(", ") + "}"
}

/** The readable form: a part stays on one line while it fits in `width`, otherwise one item per line. */
export function prettyJsonText(n, indent = "", width = 100) {
  const one = compactJsonText(n)
  const empty = (n.t === "a" && !n.items.length) || (n.t === "o" && !n.entries.length)
  if (n.t === "l" || empty || indent.length + one.length <= width) return one
  const inner = indent + "  "
  if (n.t === "a") return "[\n" + n.items.map((v) => inner + prettyJsonText(v, inner, width)).join(",\n") + "\n" + indent + "]"
  return "{\n" + n.entries.map(([k, v]) => inner + k + ": " + prettyJsonText(v, inner, width)).join(",\n") + "\n" + indent + "}"
}
