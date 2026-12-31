/* eslint-disable */
/*
 * "TALK TO SOMEONE" (Craving now?): one button that asks Google's AI for the help line that fits what he is quitting.
 *
 * We keep no phone numbers ourselves (his pick, 31 Dec 2026: no lines per country, tell him to google the number through
 * AI). Google knows his country; the question carries only what he is quitting, and only when he taps. An AI can get a
 * number wrong, so the screen says to check it on the official site, and the emergency line stands there always.
 * Words: data/lines.json.
 */
const HelpLines = (() => {
  const L = D.lines;
  /* "quit drinking", "quit pouches"; something else by its own name */
  const quit = () => "quit " + (S.add === "other" ? QuitWords.name() || "an addiction" : S.add === "phone" ? "phone scrolling" : QuitWords.none().replace(/^no /, "").replace(/^pouches$/, "nicotine pouches"));
  /* udm=50 is Google's AI answer */
  const url = () => "https://www.google.com/search?udm=50&q=" + encodeURIComponent(L.ask.replace("{quit}", quit()));
  function render(box) {
    const w = $("div", "hl");
    const a = $("a", "btn hl-call", L.go);
    a.href = url();
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    w.append($("h3", "", L.title), $("p", "", L.say.replace("{quit}", quit())), a, $("p", "small", L.check), $("p", "hl-h", L.danger));
    box.append(w);
  }
  return { render };
})();
window.HelpLines = HelpLines;
