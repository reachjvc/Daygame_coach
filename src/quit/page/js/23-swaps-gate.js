/* eslint-disable */
/*
 * The order of the journey, his pick (21 Dec, "Quit world, round 2", proposal 1):
 *
 * YOUR SWAPS (tool `swaps`, after the If-then plan). The 80% exercise as a step of its own: for what it gives him, he picks
 * what could give him most of it (S.swaps), then what he does when a craving comes (S.wt.act, S.wt.actOwn; Craving now?
 * shows them, js/47-weight.js). It used to hide on a tab of "Until day 1"; that tab now only reminds him (js/21-prep.js).
 *
 * THE DAY 1 GATE (tool `day1`). Start day 1 is no step he taps through: it counts as walked only once day 1 has started
 * (S.start). On the date he picked (or the day after) it opens by itself; "Start today instead" opens it early
 * (js/20-screens.js, SCR.day1).
 * "Wrong day? Clear it" closes it again, and it stays closed for that date (S.d1Clear).
 */
(() => {
  const X = () => window.QuitSwaps;
  SCR.swaps = {
    title: () => "Your swaps",
    render(b) {
      const T = X().T;
      if (!Array.isArray(S.swaps)) S.swaps = [];
      b.classList.add("sw-scr");
      b.append($("p", "kick", T.step.kick + " · 1 of 2"), $("h2", "", T.step.h1), $("p", "lead", T.lead.replace("{X} gives", xWord2() + (QuitWords.many() ? " give" : " gives"))));
      X().swapPart(b, 3);
    },
    next: () => "Next",
  };
  SCR.swthen = {
    title: () => "Your swaps",
    render(b) {
      const T = X().T;
      // no line under the heading: "remove the 'craving now? will remind you' line" (his note, 25 Dec)
      b.append($("p", "kick", T.step.kick + " · 2 of 2"), $("h2", "", T.step.h2));
      const box = $("div", "sw-then");
      X().thenPart(box);
      // the step's own heading says it; the part's heading is only needed on its own
      const h = box.querySelector(".pp-for");
      if (h) h.remove();
      b.append(box);
    },
    next: () => "Done",
  };

  /* A small phone: tighten Your swaps step by step (swf1-swf6, base.css) until Back and Next are on screen. */
  {
    const app = document.getElementById("app");
    const STEPS = ["swf1", "swf2", "swf3", "swf4", "swf5", "swf6"];
    let busy = false;
    const fit = () => {
      if (busy || !app) return;
      busy = true;
      try {
        app.classList.remove(...STEPS);
        const scr = app.querySelector(".scr.sw-scr");
        if (!scr || innerWidth >= 720) return;
        const over = () => {
          const end = scr.querySelector(":scope > .foot") || scr;
          return end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight;
        };
        for (const s of STEPS) {
          if (over() <= 0) break;
          app.classList.add(s);
        }
      } finally {
        busy = false;
      }
    };
    if (app) new MutationObserver(fit).observe(app, { childList: true, subtree: true });
    addEventListener("resize", fit);
  }

  /* the gate: walked once day 1 has started, and open by itself on his date */
  const gate = () => {
    if (!S.seen || typeof S.seen !== "object") return;
    let changed = false;
    // An old answer "in 3 days" (and the like) counted from each visit, so the date never came: pin it to a real day once.
    if (S.when && S.when !== "own" && !S.start) {
      const q = quitDate2();
      if (q) {
        S.when = "own";
        S.dateOwn = isoDay(q);
        changed = true;
      }
    }
    // On his date (or the morning after, if he opens it then) day 1 starts by itself. A date long gone does not count his
    // days from it unasked: then Start day 1 asks him to tap, as with no date.
    const y = new Date(TODAY);
    y.setDate(y.getDate() - 1);
    if (!S.start && S.when === "own" && S.dateOwn && S.dateOwn <= isoDay(TODAY) && S.dateOwn >= isoDay(y) && S.d1Clear !== S.dateOwn) {
      S.start = S.dateOwn;
      changed = true;
    }
    if (S.start) S.seen.day1 = true;
    else delete S.seen.day1;
    // kept at once, and only these answers (a screen's unfinished answers wait for its Next, as everywhere)
    if (changed && SAVED) {
      SAVED.when = S.when;
      SAVED.dateOwn = S.dateOwn;
      SAVED.start = S.start;
      SAVED.seen = Object.assign({}, SAVED.seen, S.start ? { day1: true } : {});
      write();
    }
  };
  window.__quitGate = gate;
  gate();
  const d0 = draw2;
  draw2 = function () {
    gate();
    return d0.apply(this, arguments);
  };
})();
