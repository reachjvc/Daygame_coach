/* eslint-disable */
const r5by = (id) => {
  if (!S.add || S.add === "nicotine") return null;
  const t = (R5_BY[id] || {})[addKey()];
  return t ? t.slice() : null;
};
(() => {
  CARDS.concat(OB).forEach((x) => {
    if (!R5_BY[x.id]) return;
    const d = Object.getOwnPropertyDescriptor(x, "core");
    if (d) Object.defineProperty(x, "core", { get: () => r5by(x.id) || (d.get ? d.get() : d.value), configurable: true, enumerable: true });
    if (x.coreBy) Object.keys(R5_BY[x.id]).forEach((a) => {
      if (!(a in x.coreBy)) return;
      const d2 = Object.getOwnPropertyDescriptor(x.coreBy, a);
      Object.defineProperty(x.coreBy, a, { get: () => addKey() === a && r5by(x.id) || (d2.get ? d2.get() : d2.value), configurable: true, enumerable: true });
    });
  });
  if (window.Decide && Decide.ans) {
    const oa = Decide.ans;
    Decide.ans = (id) => {
      const a = oa(id);
      return a == null ? a : r5by(id) || a;
    };
  }
})();
const R6_SAFER_SMOKE = ["You said it is not that bad, so it doesn't really count. Such a belief makes quitting feel like it can wait.", "How bad it is was never the question. If you use nicotine, you use nicotine. It is the same drug and the same trick: the dip, the relief, the dip again.", "“Not that bad” doesn't make the trap smaller. It makes it easier to stay in, because leaving never feels urgent.", "The question was never how strong it is. It's whether you would want it at all, once you've seen the trick."].join("\n\n");
(() => {
  const d = Object.getOwnPropertyDescriptor(B7.texts, "safer");
  if (!d) return;
  const smoker = () => addKey() === "nicotine" && (S.prods || []).some((p) => p === "cigarettes" || p === "roll" || p === "cigar");
  Object.defineProperty(B7.texts, "safer", { get: () => smoker() ? R6_SAFER_SMOKE : d.get ? d.get() : d.value, configurable: true, enumerable: true });
})();
const R7_NIC_WAY = () => {
  if (addKey() !== "nicotine") return null;
  const ps = S.prods || [];
  if (ps.some((p) => p === "cigarettes" || p === "roll" || p === "cigar")) return "smoke";
  if (ps.includes("vape")) return "vape";
  if (ps.includes("pouches")) return "pouches";
  return null;
};
const R7_CUT = [/ ?Take a second and name it\./g, / ?Keep the moment\. It was never the nicotine['’]s\./g, / ?Ask someone who stopped years ago whether they miss it\. Many will say they barely think about it\./g, / ?The feeling of company was the itch going quiet\. Real company is still out there\./g];
const R7_SWAP = [[/Quit thinking “poor me”, and you’ll mope and count the days\. Quit seeing it as getting rid of something, and there’s nothing to miss\./g, "If you quit feeling sorry for yourself, you’ll mope and count the days. If you quit glad to be rid of it, there’s nothing to miss."], [/Most people who were ever hooked end up out of it\. Same people\. Same genes\./g, "Most people who were ever hooked end up out of it, with the same genes they started with."], [/You said you use a lighter version than cigarettes, so it is not that important\./g, "You said it is not that bad, so it doesn't really count."], [/^(?:You wrote this in your own words\. We don't have a written answer for it yet\. We read every one, and the common ones get their own answer here\.|We don't have a written answer for your own words yet\. We read every one, and the common ones get their own answer here\.)(?:\n\nUntil then, two questions take most beliefs apart\.)?/, "You wrote this one in your own words. Two questions take most beliefs apart."], [/^Until then, two questions take most beliefs apart\. /, ""]];
const R7_WAY = { vape: [[/The next one ends it/g, "The next hit of the vape ends it"], [/the next one ends it/g, "the next hit of the vape ends it"], [/The next one/g, "The next hit"], [/the next one/g, "the next hit"], [/each one(?! is a step)/g, "each hit"], [/your last one/g, "your last hit"], [/finish one/g, "finish hitting the vape"]], pouches: [[/The next one/g, "The next pouch"], [/the next one/g, "the next pouch"], [/each one(?! is a step)/g, "each pouch"], [/your last one/g, "your last pouch"], [/finish one/g, "take a pouch out"]] };
const R7_FIRST = /^Think back to your very first one\./;
const R7_SHOW = { new: ["porn"] };
const R7_SHOW_OTHER = ["pain"];
(() => {
  CARDS.concat(OB).forEach((x) => {
    if (R7_SHOW[x.id] && Array.isArray(x.hide)) x.hide = x.hide.filter((a) => !R7_SHOW[x.id].includes(a));
    r7Wrap2(x, "core");
    if (x.coreBy) Object.keys(x.coreBy).forEach((k) => r7Wrap2(x.coreBy, k));
    if (x.lines) Object.keys(x.lines).forEach((k) => r7Wrap2(x.lines, k));
  });
  Object.keys(B7.texts || {}).forEach((k) => r7Wrap2(B7.texts, k));
  Object.keys(V3.no || {}).forEach((k) => r7Wrap2(V3.no, k));
  if (D.ownAnswer) r7Wrap2(D.ownAnswer, "core");
  if (window.Decide && Decide.ans) {
    const oa = Decide.ans;
    Decide.ans = (id) => {
      const a = oa(id);
      return a == null ? a : r7Text2(a);
    };
  }
})();
{
  const base = hiddenHere2;
  hiddenHere2 = function(x) {
    if (S.add === "other" && R7_SHOW_OTHER.includes(x.id)) {
      const h = x.hide || [];
      return h.includes("other");
    }
    return base(x);
  };
}
const R8_MOMENTS = { nicotine: "waking up, a coffee, getting in the car", alcohol: "getting home, Friday night, the end of a meal", weed: "getting home, the end of the day, the weekend", porn: "waking up, getting into bed, an empty flat", gambling: "payday, the weekend, a match on TV", gaming: "getting home, the weekend, everyone else asleep", phone: "waking up, a queue, getting into bed", other: "a time of day, a place, a mood" };
const R8_PARTY = { porn: "the idea that your nights, and even sex, will feel flat from now on.", gambling: "the idea that every match, every night out, every big game from now on will have a hole in it.", gaming: "the idea that every evening, every weekend, every big release from now on will have a hole in it.", phone: "the idea that you’ll be out of the loop, and every quiet moment from now on will feel empty.", other: "the idea that every evening, every weekend, every good moment from now on will have a hole in it." };
const R8_MORE = { porn: "The clips that did it back then barely register now.", gambling: "Since then you need bigger stakes, or more bets, to feel the same thing.", gaming: "Since then it takes a bigger win, a rarer drop or a longer night to feel the same thing." };
const R8_ALL = [[/If you quit feeling sorry for yourself, you’ll mope and count the days\. If you quit glad to be rid of it, there’s nothing to miss\./g, "If you quit while feeling sorry for yourself, you’ll mope and count the days. If you quit while feeling glad to be rid of it, there’s nothing to miss."], [/A long run can even help\./g, "Having done it for years can even help."], [/The first weeks without it can feel lonely, so plan for people early: one message, one walk, one plan a week\./g, "The first weeks without it can feel lonely, so it’s worth planning for people early."]];
const R8_CUT = { porn: [/^And notice how the rewards spread\./] };
{
  const r7 = r7Text2;
  r7Text2 = function(t) {
    const ak = addKey();
    const cut = R8_CUT[ak] || [];
    const fix = (L) => L.map((p) => r8Para2(p, ak)).filter((p) => !(typeof p === "string" && cut.some((re) => re.test(p))));
    const a = r7(t);
    if (Array.isArray(a)) return fix(a);
    if (typeof a === "string") return fix(a.split(/\n{2,}/)).join("\n\n");
    return a;
  };
}
(() => {
  const c = CARDS.find((x) => x.id === "sleep");
  if (c) {
    c.hide = (c.hide || []).concat(c.hide && c.hide.includes("porn") ? [] : ["porn"]);
  }
})();
window.__qfDebug = () => ({ S, groupsFor, cardsFor, ogFor, ob, addKey, CARDS, OB, coreOf, bookParts: bookParts2, syncRates: syncRates2, r7Text: (t) => r7Text2(t) });
["amount", "qamt"].forEach((k) => {
  const s = SCR[k];
  if (!s) return;
  const r = s.render;
  s.render = function(b) {
    r.apply(this, arguments);
    if (S.add === "porn") b.classList.add("pf-amt");
  };
});
(() => {
  const app2 = document.getElementById("app");
  if (!app2) return;
  const STEPS = ["fa1", "fa2", "fa3", "fa4"];
  const over = (scr) => {
    const end = scr.querySelector(":scope > .foot");
    return end ? end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight : 0;
  };
  let busy = false;
  const fit = () => {
    if (busy) return;
    busy = true;
    app2.classList.add("fa-m");
    try {
      app2.classList.remove(...STEPS);
      const scr = app2.querySelector(".scr");
      // The beliefs page (blp) sizes its own list (js/41-cost6-beliefs.js).
      // The decision-weight screens (wx-scr) have their own fitter (js/47-weight.js): two at once made the first tap jump.
      if (!scr || scr.classList.contains("wx-scr") || scr.querySelector(":scope > .rlist, :scope > .blp") || !scr.querySelector(":scope > .foot")) return;
      if (innerWidth >= 720 || Math.abs(app2.getBoundingClientRect().width - document.documentElement.clientWidth) > 2) return;
      if (over(scr) > 220) return;
      for (const s of STEPS) {
        if (over(scr) <= 0) break;
        app2.classList.add(s);
      }
    } finally {
      void app2.offsetHeight;
      app2.classList.remove("fa-m");
      busy = false;
    }
  };
  new MutationObserver(fit).observe(app2, { childList: true, subtree: true });
  addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
