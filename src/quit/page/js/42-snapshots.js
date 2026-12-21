/* eslint-disable */
const SNAP9F = { "b9-groups"(box, d) {
  head9(box, "What you said, screen by screen");
  groups9(d).forEach((g) => {
    box.append($("p", "s9-gh", g.name));
    const l = $("ol", "s8-bars");
    by9(g.xs).forEach((x) => {
      const li = $("li", lvl8(x.n));
      const bar = $("span", "s8-bar");
      for (let i = 1; i <= 5; i++) bar.append($("i", i <= x.n ? "on" : ""));
      li.append($("span", "s8-bl", lab9(x.s)), bar);
      l.append(li);
    });
    box.append(l);
  });
}, "b9-fill"(box, d) {
  head9(box, "How strongly you believe each one");
  const l = $("div", "s9-fill");
  by9(d).forEach((x) => {
    const r = $("div", "s9-fr " + lvl8(x.n));
    r.append($("span", "s9-fl", lab9(x.s)));
    const t = $("span", "s9-ft");
    const f = $("i");
    f.style.width = x.n * 20 + "%";
    t.append(f);
    r.append(t);
    l.append(r);
  });
  box.append(l);
  const lg = $("div", "s8-leg");
  lg.append($("span", "", "Full bar = you fully believe it"));
  box.append(lg);
}, "b9-diverge"(box, d) {
  const hi = d.filter((x) => x.n >= 4).length, lo = d.filter((x) => x.n <= 2).length;
  head9(box, hi + " you believe, " + lo + " you don't", "Right of the line: you believe it. Left: you don't.");
  const l = $("div", "s9-dv");
  by9(d).forEach((x) => {
    const r = $("div", "s9-dr " + lvl8(x.n));
    const L = $("span", "s9-dl"), R = $("span", "s9-dright");
    const w = Math.abs(x.n - 3) * 50;
    const b = $("i");
    b.style.width = (x.n === 3 ? 8 : w) + "%";
    (x.n >= 3 ? R : L).append(b);
    r.append($("span", "s9-dn", lab9(x.s)), L, $("span", "s9-mid"), R);
    l.append(r);
  });
  box.append(l);
}, "b9-hp"(box, d) {
  const hi = d.filter((x) => x.n >= 3);
  head9(box, hi.length + " enemies still standing", "Each belief you hold is an enemy. Its health is how much you believe it. This book takes them down.");
  const l = $("div", "s9-hp");
  by9(hi).forEach((x) => {
    const r = $("div", "s9-hr");
    r.append($("span", "s9-hn", lab9(x.s)));
    const bar = $("span", "s9-hb");
    for (let i = 1; i <= 5; i++) bar.append($("i", i <= x.n ? "on" : ""));
    r.append(bar, $("span", "s9-hv", x.n + "/5"));
    l.append(r);
  });
  box.append(l);
  const dn = d.filter((x) => x.n <= 2).length;
  if (dn) box.append($("p", "s8-sub", dn + " already beaten: you don't believe them."));
}, "b9-dots"(box, d) {
  head9(box, "What you said, strongest first");
  const l = $("ul", "s9-dots");
  by9(d).forEach((x) => {
    const li = $("li", lvl8(x.n));
    const s = $("span", "s9-ds");
    for (let i = 1; i <= 5; i++) s.append($("i", i <= x.n ? "on" : ""));
    li.append($("span", "", lab9(x.s)), s);
    l.append(li);
  });
  box.append(l);
}, "b9-columns"(box, d) {
  const top = by9(d).slice(0, 12);
  head9(box, "Your strongest beliefs", "The taller, the more you believe it.");
  const c = $("div", "s9-cols");
  top.forEach((x) => {
    const col = $("div", "s9-col " + lvl8(x.n));
    const b = $("i");
    b.style.height = x.n * 20 + "%";
    col.append(b, $("span", "", lab9(x.s)));
    c.append(col);
  });
  box.append(c);
  if (d.length > top.length) box.append($("p", "s8-sub", "+" + (d.length - top.length) + " more, all in the book."));
}, "b9-top3"(box, d) {
  const s = by9(d), t3 = s.slice(0, 3), rest = s.slice(3);
  head9(box, "The three that hold you most");
  const big = $("div", "s9-t3");
  t3.forEach((x, i) => {
    const c = $("div", "s9-t3c");
    c.append($("b", "", String(i + 1)), $("span", "", lab9(x.s)));
    const bar = $("span", "s8-bar");
    for (let k = 1; k <= 5; k++) bar.append($("i", k <= x.n ? "on" : ""));
    c.append(bar);
    big.append(c);
  });
  box.append(big);
  box.append($("p", "s9-gh", "And the rest"));
  const l = $("ol", "s8-bars s9-small");
  rest.forEach((x) => {
    const li = $("li", lvl8(x.n));
    const bar = $("span", "s8-bar");
    for (let i = 1; i <= 5; i++) bar.append($("i", i <= x.n ? "on" : ""));
    li.append($("span", "s8-bl", lab9(x.s)), bar);
    l.append(li);
  });
  box.append(l);
}, "b9-tiles"(box, d) {
  head9(box, "Your answers, screen by screen", "Darker = you believe it more.");
  groups9(d).forEach((g) => {
    box.append($("p", "s9-gh", g.name));
    const w = $("div", "s9-tiles");
    g.xs.forEach((x) => {
      const t = $("span", "s9-tile n" + x.n);
      t.append($("span", "", lab9(x.s)), $("b", "", String(x.n)));
      w.append(t);
    });
    box.append(w);
  });
}, "b9-roster"(box, d) {
  head9(box, "Your beliefs, sorted for battle");
  [[(x) => x.n >= 4, "Strong", "You believe these. The book starts here.", "hi"], [(x) => x.n === 3, "Weak", "Not sure. A short answer each.", "mid"], [(x) => x.n <= 2, "Beaten", "You don't believe these.", "lo"]].forEach(([f, h, sub, c]) => {
    const xs = by9(d.filter(f));
    if (!xs.length) return;
    const sec = $("div", "s9-ro " + c);
    sec.append($("p", "s9-roh", h + " · " + xs.length), $("p", "s9-ros", sub));
    const l = $("ol", "s8-bars");
    xs.forEach((x) => {
      const li = $("li", lvl8(x.n));
      const bar = $("span", "s8-bar");
      for (let i = 1; i <= 5; i++) bar.append($("i", i <= x.n ? "on" : ""));
      li.append($("span", "s8-bl", lab9(x.s)), bar);
      l.append(li);
    });
    sec.append(l);
    box.append(sec);
  });
}, "b9-lolli"(box, d) {
  head9(box, "What you said, strongest first");
  const l = $("div", "s9-lo");
  by9(d).forEach((x) => {
    const r = $("div", "s9-lr " + lvl8(x.n));
    const t = $("span", "s9-lt");
    const dot = $("i");
    dot.style.left = (x.n - 1) * 25 + "%";
    t.append(dot);
    r.append($("span", "s9-ll", lab9(x.s)), t);
    l.append(r);
  });
  box.append(l);
  const lg = $("div", "s9-lax");
  ["1", "2", "3", "4", "5"].forEach((n) => lg.append($("span", "", n)));
  box.append(lg);
  box.append($("p", "s8-sub", "1 = don't believe · 5 = fully believe"));
} };
const snapshot8_9 = snapshot82;
snapshot82 = function(kind) {
  if (!SNAP9F[kind]) return snapshot8_9(kind);
  const d = snapData2();
  const box = $("section", "s8-snap s8v-" + kind);
  box.setAttribute("data-testid", "snap-" + kind);
  box.append($("p", "s8-k", "Your answers at a glance"));
  if (!d.length) {
    box.append($("p", "s8-sub", "You haven't rated any beliefs yet."));
    return box;
  }
  SNAP9F[kind](box, d);
  return box;
};
(() => {
  const ps = document.getElementById("s8-snapsel");
  if (!ps) return;
  SNAP9.forEach((o, i) => ps.append(new Option("Book opening, try " + (i + 1) + ": " + o.name, o.k)));
  if (S.snap8 && SNAP9F[S.snap8]) ps.value = S.snap8;
})();
window.snapshot8 = snapshot82;
const FIT_HIDE = { coffee: ["other"], focus: ["alcohol", "porn", "gambling", "phone"], thin: ["alcohol", "weed"] };
const FIT_NEW_ONLYWHEN = { says: "I don’t do it that much. It’s not a big problem.", core: ["You said you don’t do it that much, so it’s not a big problem. Such a belief makes quitting look like a fuss about nothing.", "But look at what “not that much” asks of you. You keep count. You set limits. You notice when you’re close to them. Nobody counts things that don’t pull at them.", "And a little keeps the whole loop alive: the itch, the relief, the wait for next time. The less you have, the more each one feels like a treat.", "If it really is that small, stopping should be easy. Try a month. How it feels to give up “a little” tells you how little it is."], test: "Go one month without it. Each time you notice you want it, make a mark. Count the marks at the end.", punch: "Nobody counts things that don’t pull at them.", lines: {}, fact: null, no: "You don't believe that not doing it much makes it no big problem, and you're absolutely right.\n\nNobody keeps count of things that don't pull at them." };
const FIT_TOP = { withdrawal: { alcohol: "Heavy daily drinkers: see a doctor before you stop." } };
const FIT_HIDE_PROD = { coffee: ["vape", "pouches", "cigar"] };
const FIT_SWAPS = [{ from: "Most people coughed, or felt dizzy or sick.", to: { pouches: "Most people felt dizzy or sick." } }, { from: "Most people coughed or felt sick.", to: { pouches: "Most people felt dizzy or sick." } }, { from: "Most people felt dizzy, coughed or felt sick.", to: { pouches: "Most people felt dizzy or sick." } }, { from: "Coffee and a cigarette feel like one routine. ", to: { vape: "", pouches: "" } }, { from: "while still wishing you could smoke makes the next cigarette look more precious.", to: { vape: "while still wishing you could vape makes the next one look more precious.", pouches: "while still wishing you could have one makes the next one look more precious." }, mix: "while still wishing you could have one makes the next one look more precious." }, { from: "the good parts were never in the cigarette.", to: { vape: "the good parts were never in the vape.", pouches: "the good parts were never in the pouch." }, mix: "the good parts were never in the nicotine." }, { from: "For many, a smoke is the only accepted excuse to step out and be alone for a few minutes. That need is real. ", to: { vape: "For many, a vape is the accepted excuse to step out, be alone or take a break. That need is real. ", pouches: "" }, mix: "For many, a vape is the accepted excuse to step out, be alone or take a break. That need is real. " }];
(() => {
  const add = (x, k, list) => {
    x[k] = (x[k] || []).concat(list.filter((a) => !(x[k] || []).includes(a)));
  };
  const ow = OB.find((o) => o.id === "onlywhen");
  if (ow) {
    ["says", "core", "test", "punch", "lines", "fact"].forEach((k) => {
      ow[k] = FIT_NEW_ONLYWHEN[k];
    });
    ow.hide = [];
  }
  if (V3.no) V3.no.onlywhen = FIT_NEW_ONLYWHEN.no;
  [["likeit", "You said you like it. "], ["moderate", "You said you want to use moderately. "]].forEach(([id, lead]) => {
    const o = OB.find((x) => x.id === id);
    if (o && Array.isArray(o.core) && o.core[0] && !o.core[0].startsWith("You said")) o.core = [lead + o.core[0]].concat(o.core.slice(1));
  });
  CARDS.concat(OB).forEach((x) => {
    if (FIT_HIDE[x.id]) add(x, "hide", FIT_HIDE[x.id]);
    if (FIT_HIDE_PROD[x.id]) add(x, "hideProd", FIT_HIDE_PROD[x.id]);
    if (x.coreBy) fitWrap2(x.coreBy, "nicotine");
    fitWrap2(x, "core");
    if (x.lines) fitWrap2(x.lines, "nicotine");
  });
  Object.keys(B7.texts || {}).forEach((k) => fitWrap2(B7.texts, k));
  Object.keys(V3.no || {}).forEach((k) => fitWrap2(V3.no, k));
  const top = (id) => (FIT_TOP[id] || {})[S.add];
  const withTop = (id, v) => {
    const t = top(id);
    if (!t || v == null) return v;
    return Array.isArray(v) ? [t].concat(v) : t + "\n\n" + v;
  };
  OB.forEach((o) => {
    if (!FIT_TOP[o.id]) return;
    const d = Object.getOwnPropertyDescriptor(o, "core");
    Object.defineProperty(o, "core", { get: () => withTop(o.id, d.get ? d.get() : d.value), configurable: true, enumerable: true });
  });
  if (window.Decide && Decide.ans) {
    const oa = Decide.ans;
    Decide.ans = (id) => {
      if (id === "onlywhen") return null;
      const a = oa(id);
      return withTop(id, Array.isArray(a) ? a.map(fitText2) : a);
    };
  }
})();
(function() {
  const set = () => {
    let a = "";
    try {
      a = JSON.parse(localStorage.getItem("qf4") || "{}").at || "pick";
    } catch (e) {
    }
    if (document.body.dataset.at !== a) document.body.dataset.at = a;
  };
  const app2 = document.getElementById("app");
  if (app2) new MutationObserver(set).observe(app2, { childList: true, subtree: true });
  set();
})();
const SMOKED = ["cigarettes", "roll", "cigar"];
const smokesIt = () => S.add === "nicotine" && S.prods.some((p) => SMOKED.includes(p));
const onlyFor = (...adds) => () => adds.includes(S.add);
const FIT = { "Same break, same spot, no smoke": smokesIt, "Keep the smoke break, skip the smoke": smokesIt, "Keep the pause, drop the hit": onlyFor("nicotine", "weed"), "Something in the mouth when it spikes": onlyFor("nicotine"), "Zero-nicotine pouch or inhaler": onlyFor("nicotine"), "Patch plus gum or lozenge": onlyFor("nicotine"), "Ask a doctor about quit medicine": onlyFor("nicotine", "alcohol"), "Heavy daily drinker? See a doctor before stopping": onlyFor("alcohol"), "Sauna or hot shower for the sweats": onlyFor("nicotine", "alcohol", "weed"), "Spend the money you save on yourself": onlyFor("nicotine", "alcohol", "weed", "gambling"), "Plan a trip with the saved money": onlyFor("nicotine", "alcohol", "weed", "gambling"), "A video game you love": () => S.add !== "gaming", "A story video game for an hour": () => S.add !== "gaming", "Patches, nicotine gum or lozenges": onlyFor("nicotine"), "Gum or lozenges at hand, if you use them": onlyFor("nicotine") };
const VERB = { porn: "watch porn", gambling: "gamble", gaming: "game", phone: "scroll", other: "do it" };
const BAG_SVG = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M13 7V5.5a3 3 0 0 1 6 0V7"/><path d="M7 15a7 7 0 0 1 7-7h4a7 7 0 0 1 7 7v11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z"/><path d="M7 16c3 2 15 2 18 0"/><rect x="11" y="19" width="10" height="6" rx="2" stroke="var(--accent)"/><path d="M16 19v2" stroke="var(--accent)"/></svg>';
const BOOK_SVG = '<svg viewBox="0 0 48 36" aria-hidden="true"><path d="M4 4h17c2 0 3 1 3 3v26c0-2-1-3-3-3H4z" fill="#ff6b35" stroke="#ececee" stroke-width="2"/><path d="M44 4H27c-2 0-3 1-3 3v26c0-2 1-3 3-3h17z" fill="#ff8b5e" stroke="#ececee" stroke-width="2"/><path d="M9 11h10M9 16h10M29 11h10M29 16h10" stroke="#2a1a12" stroke-width="1.6"/></svg>';
const CHEST_SVG = '<svg viewBox="0 0 62 50" aria-hidden="true"><g class="r5-lid"><path d="M4 18c0-10 8-14 27-14s27 4 27 14z" fill="#8a4b23" stroke="#ececee" stroke-width="2"/></g><rect x="4" y="18" width="54" height="28" rx="3" fill="#a85a2a" stroke="#ececee" stroke-width="2"/><rect x="27" y="22" width="8" height="10" rx="1" fill="#fbbf24"/></svg>';
const R5_REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
(() => {
  const t = toolById("beliefs");
  if (t) {
    const i = t.keys.indexOf("bgot");
    if (i >= 0) t.keys.splice(i, 1);
  }
})();
if (S.at === "bgot") {
  S.at = "menu";
  S.tool = null;
  S.bookReady = true;
}
(() => {
  const o8 = SCR.own8;
  const prev = o8.onNext;
  o8.onNext = function() {
    if (prev) prev.apply(this, arguments);
    if (!S.bookReady) S.bookFresh = true;
    S.bookReady = true;
  };
})();
journalBtn2 = function() {
  if (!journalReady2()) return null;
  const b = $("button", "r5-bag");
  b.type = "button";
  b.setAttribute("data-testid", "bag");
  b.setAttribute("aria-label", "Open your bag");
  b.innerHTML = BAG_SVG;
  const n = $("span", "r5-badge", "1");
  if (S.bookFresh) n.hidden = true;
  b.append(n);
  b.onclick = () => openBag2();
  return b;
};
let bagEl = null;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && bagEl) closeBag2();
});
const draw5 = draw2;
draw2 = function() {
  draw5.apply(this, arguments);
  if (S.at === "menu" && S.bookFresh) {
    delete S.bookFresh;
    save2();
    setTimeout(bookArrives2, 900);
  }
};
const R5_TRAPS = [["All or nothing", "One slip and the whole week is ruined."], ["Fortune telling", "I know I will fail, so why try."], ["Catastrophizing", "Without it I will never sleep again."], ["Discounting the good", "Three days clean? That is nothing."], ["Should statements", "I should be able to just use a little."], ["Labeling", "I am an addict. That is who I am."], ["Emotional reasoning", "I feel like I need it, so I must need it."], ["Mind reading", "They will think I am boring sober."]];
const renderBook8 = renderBook2;
renderBook2 = function(body) {
  renderBook8(body);
  const end = body.querySelector(".b7-end");
  const pa = $("div", "r5-pane");
  pa.dataset.p = "a";
  [...body.children].filter((c) => c !== end).forEach((c) => pa.append(c));
  const pw = $("div", "r5-pane");
  pw.dataset.p = "w";
  pw.hidden = true;
  const I = D.others && D.others.intro || {};
  pw.append($("h3", "r5-ph", I.title || "Why beliefs matter"));
  (I.paras || []).forEach((t) => pw.append($("p", "", t)));
  const pt = $("div", "r5-pane");
  pt.dataset.p = "t";
  pt.hidden = true;
  pt.append($("h3", "r5-ph", "Thinking traps"), $("p", "", "Thoughts that make quitting feel harder than it is. Spot one when it shows up, and it loses some of its pull."));
  const ul = $("ul", "r5-traps");
  R5_TRAPS.forEach(([n, ex]) => {
    const li = $("li");
    li.append($("b", "", n), $("span", "", "“" + ex + "”"));
    ul.append(li);
  });
  pt.append(ul);
  const tabs = $("div", "r5-tabs");
  tabs.setAttribute("role", "tablist");
  tabs.setAttribute("aria-label", "Parts of the book");
  const panes = [pa, pw, pt];
  [["a", "Answers"], ["w", "Why beliefs matter"], ["t", "Thinking traps"]].forEach(([k, l], i) => {
    const b = $("button", "", l);
    b.type = "button";
    b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(i === 0));
    b.setAttribute("data-testid", "tab-" + k);
    b.onclick = () => {
      tabs.querySelectorAll("button").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      panes.forEach((p) => {
        p.hidden = p.dataset.p !== k;
      });
      body.scrollTop = 0;
    };
    tabs.append(b);
  });
  body.prepend(tabs, pa, pw, pt);
  if (end) {
    const cl = [...end.querySelectorAll("button")].find((b) => /Close the journal/.test(b.textContent));
    if (cl) cl.textContent = "Close the book";
    body.append(end);
  }
};
const openJournal5 = openJournal2;
openJournal2 = function() {
  document.querySelectorAll(".r5-toast").forEach((t) => t.remove());
  openJournal5.apply(this, arguments);
  const ov = document.querySelector(".b7-jov");
  if (!ov) return;
  ov.setAttribute("aria-label", "Your book");
  const hb = ov.querySelector(".b7-jhd b");
  if (hb) hb.textContent = "Your book";
  const x = ov.querySelector('[data-testid="popup-close"]');
  if (x) x.setAttribute("aria-label", "Close the book");
};
const R5_TRIED = [{ id: "no", label: "Not tried" }, { id: "once", label: "Tried once" }, { id: "2-5", label: "Tried 2-5 times" }, { id: "5-10", label: "Tried 5-10 times" }, { id: "10+", label: "Tried 10+ times" }];
const R5_FLAG = '<svg viewBox="0 0 22 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 40V3"/><path d="M4 4h15l-4 6 4 6H4z" fill="var(--accent)" stroke="var(--accent)"/></svg>';
const R5_BACK = '<svg class="r5-mtn" viewBox="0 0 510 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 124L40 96l34 20 46-44 50 40 44-30 56 36 70-48 50 34 46-26 74 40v8H0z" fill="#1a1f29"/><path d="M0 130l60-18 50 14 70-22 60 20 100-24 70 22 100-18v46H0z" fill="#232a36"/></svg>';
SCR.tried.render = function(b) {
  b.append(lookBack2());
  b.append($("p", "kick", "Your timeline"), $("h2", "", "Have you tried to stop before?"), $("p", "lead", "No right answer. If you have not tried yet, we skip the timeline and the tries."));
  b.append(chips2(R5_TRIED, S.tried, (v) => {
    S.tried = v;
    save2();
    draw2();
  }));
};
