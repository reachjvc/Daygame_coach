/* eslint-disable */
/*
 * "UNTIL DAY 1" (the last screen of "Your decision and quit date").
 *
 * His note (21 Dec): the old list of small jobs "needs to be much more comprehensive", with "a reminder of their reasons,
 * reframes of their beliefs, their 80%". So each day before day 1 is a tab with its own short list, and each tab shows the
 * user's own answers from the other tools:
 *   Until then (only when day 1 is more than 3 days away)  nothing to change yet, just notice, with what studies found
 *   Why        (3 days before)  his reasons: he taps the one that hits hardest (S.whyTop, shown first in Craving now? and on
 *              Day 1), and his decision, written right here (S.wt.dec). His note, 26 Dec: the two ticks here "go nowhere,
 *              and dont tell them to write it out on paper, because we will help them do it through the website".
 *   Your head  (2 days before)  the beliefs he rated highest, each with its short answer
 *   Get set    (2 days before)  tell someone, practise the no, the help that fits his addiction
 *   The gap    (the day before) his swaps again: what gives him most of what it gave (S.swaps) and "then I will" (S.wt.act).
 *              He picks them in the step "Your swaps" (js/23-swaps-gate.js; his pick, 21 Dec: the 80% exercise is a step
 *              of its own after the If-then plan). This tab only reminds him, with a way back to change them.
 *   Clear out  (the evening before) the last one on purpose, the bin, per addiction
 *   Day 1      his decision, his first if-then line, Craving now?
 * One tab at a time, so the screen fits one phone screen. A tab dated before today shows "Today": a close day 1 squeezes
 * every tab into today, nothing is dropped. Words: data/prep.json. Ticks: S.checks["prep:<tab>:<job>"].
 */
(() => {
  const P = D.prep;
  const T = P.tabs;
  const by = () => P.by[S.add] || P.by.other;
  let cur = null;
  let curFor = "";

  const short = (d) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" });
  const fill = (t, x) => t.replace(/\{(\w+)\}/g, (m, k) => (x && k in x ? x[k] : k === "it" ? A().it : k === "X" ? xWord2() : m));
  const first = (t) => (String(t || "").match(/^.*?[.!?](\s|$)/) || [String(t || "")])[0].trim();
  /* a belief is said by him ("reward myself"); after "when you want to" it is said to him */
  const toYou = (t) => t.replace(/\bmyself\b/g, "yourself").replace(/\bmy\b/g, "your").replace(/\bI'm\b/g, "you're");
  const lc = (t) => (/^I\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));

  /* the tabs for this quit date, each with the day it belongs to (never before today) */
  function tabs(q) {
    const at = (off) => {
      const d = new Date(q);
      d.setDate(q.getDate() + off);
      return d < TODAY ? new Date(TODAY) : d;
    };
    const days = Math.round((q - TODAY) / 864e5);
    const L = [];
    if (days > 3) L.push({ id: "wait", when: new Date(TODAY) });
    L.push({ id: "why", when: at(-3) }, { id: "head", when: at(-2) }, { id: "set", when: at(-2) }, { id: "gap", when: at(-1) }, { id: "clear", when: at(-1), eve: true }, { id: "day1", when: at(0) });
    return L;
  }
  const isToday = (d) => isoDay(d) === isoDay(TODAY);
  const d3Label = (q) => {
    const d3 = new Date(q);
    d3.setDate(q.getDate() - 3);
    return d3.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });
  };

  /* a tickable job */
  function job(ul, tab, j, text) {
    const k = "prep:" + tab + ":" + j;
    const li = $("li");
    const c = $("button", "", "✓");
    c.type = "button";
    c.setAttribute("aria-label", "Done: " + text);
    c.setAttribute("aria-pressed", String(!!S.checks[k]));
    c.onclick = () => {
      S.checks[k] = !S.checks[k];
      c.setAttribute("aria-pressed", String(!!S.checks[k]));
      commit2();
    };
    li.append(c, $("span", "", text));
    ul.append(li);
    return li;
  }
  function jobs(box, tab, list) {
    const ul = $("ul", "pp-jobs");
    list.forEach((j) => j && job(ul, tab, j.id, j.t));
    box.append(ul);
    return ul;
  }
  function gap(box, text, label, go) {
    const d = $("div", "pp-miss");
    const b = $("button", "ghost", label);
    b.type = "button";
    b.onclick = go;
    d.append($("p", "", text), b);
    box.append(d);
  }

  /* his reasons: the picked tiles and his own words */
  function reasons() {
    const pool = whyPool();
    const L = whyPicked().map((id) => ({ id, t: (pool.find((o) => o[0] === id) || [])[1] })).filter((r) => r.t);
    const own = (S.whyOwn || "").trim();
    return own ? L.concat({ id: "own", t: "“" + own + "”" }) : L;
  }
  /* the beliefs he rated highest (his top picks first), each with its short answer */
  function beliefs() {
    const out = [];
    const seen = new Set();
    const add = (key) => {
      if (seen.has(key)) return;
      seen.add(key);
      const c = cardsFor().find((x) => x.id === key);
      if (c) {
        if (c.new) return;
        const a = c.punch || first(coreOf(c)[0]);
        if (a) out.push({ id: key, q: xWord2() + xHelps() + c.y, a, card: c });
        return;
      }
      const o = obFor().find((x) => x.id === key);
      if (!o) return;
      const a = o.punch || first(((window.Decide && Decide.ans(key)) || o.core || [])[0]);
      if (a) out.push({ id: key, q: "“" + o.says + "”", a });
    };
    (S.pick7 || []).forEach((k) => typeof k === "string" && add(k));
    const rated = cardsFor()
      .filter((c) => (S.rate[c.id] || 0) >= 4)
      .map((c) => [c.id, S.rate[c.id]])
      .concat(obFor().filter((o) => (S.orate[o.id] || 0) >= 4).map((o) => [o.id, S.orate[o.id]]));
    rated.sort((a, b) => b[1] - a[1]).forEach((x) => add(x[0]));
    return out;
  }
  /* the first part of the 80% exercise. His note (25 Dec): "they should not go to beliefs now, They have already had a
     step to prioritize the beliefs, so show the prioritized beliefs + let them write anything additional out". So: his
     top beliefs (beliefs(): his picks first, then the ones he rated highest), one at a time behind a small switch so the
     screen fits a small phone; for each the ways that fit him (S.swaps) when there are any, and a line of his own
     (S.swapOwn[id]). Nothing sends him back to Beliefs. One line to write on per belief (his note, 26 Dec: "we also dont
     need 2 times the (input your own + anything else)"): the extra line (S.swapMore) shows only when there is no belief to
     write under, or when he wrote something on it before.
     The ways come WAYS at a time, in the order of T.gap.best (his note, 26 Dec: "more that are not just exercise"): each
     handful mixes kinds of things to do, "More ideas" shows the next one. S.swaps keeps a way by its place in data/pool.json,
     so the order lives in prep.json and the pool itself is never reordered. */
  const WAYS = 4;
  let swapAt = 0;
  const waysAt = {};
  function waysFor(id) {
    const best = T.gap.best[id] || [];
    const rank = (v) => (best.includes(v.it.t) ? best.indexOf(v.it.t) : best.length);
    return (D.pool[id] || [])
      .map((it, i) => ({ it, key: id + ":" + i }))
      .filter((v) => !(v.it.hide || []).includes(S.add) && fitLine2(v.it.t))
      .sort((a, b) => rank(a) - rank(b));
  }
  const tabName = (x) => (x.card ? x.card.y : x.q.replace(/[“”]/g, ""));
  function ownLine(place, value, set) {
    const own = $("input", "sw-own");
    own.type = "text";
    own.maxLength = 120;
    own.placeholder = place;
    own.setAttribute("aria-label", place);
    own.value = value;
    own.addEventListener("input", () => {
      set(own.value);
      save2();
    });
    return own;
  }
  function swapPart(box, n) {
    if (!S.swapOwn || typeof S.swapOwn !== "object" || Array.isArray(S.swapOwn)) S.swapOwn = {};
    const B = beliefs().slice(0, n || 3);
    if (swapAt >= B.length) swapAt = 0;
    if (B.length > 1) {
      const sub = $("div", "pp-sub sw-sub");
      sub.setAttribute("role", "group");
      sub.setAttribute("aria-label", T.gap.yourBeliefs);
      B.forEach((x, i) => {
        const t = $("button", "pp-subb", tabName(x));
        t.type = "button";
        t.setAttribute("aria-pressed", String(i === swapAt));
        t.onclick = () => {
          swapAt = i;
          draw2();
        };
        sub.append(t);
      });
      box.append(sub);
    }
    const x = B[swapAt];
    if (x) {
      const w = $("div", "pp-gap");
      const head = $("div", "sw-head");
      head.append($("p", "pp-for", x.card ? fill(T.gap.forWhen, { y: toYou(x.card.y) }) : fill(T.gap.forSays, { says: x.q })));
      w.append(head);
      const all = x.card ? waysFor(x.id) : [];
      const sets = Math.ceil(all.length / WAYS);
      // opens on the handful that holds his first pick, so a pick is never out of sight when he comes back
      if (!(waysAt[x.id] < sets)) waysAt[x.id] = Math.max(0, Math.floor(all.findIndex((v) => S.swaps.includes(v.key)) / WAYS));
      // the last handful is filled up from the one before it, never one lonely idea
      const from = Math.max(0, Math.min(waysAt[x.id] * WAYS, all.length - WAYS));
      const ways = all.slice(from, from + WAYS);
      if (sets > 1) {
        const more = $("button", "sw-ideas", T.gap.ideas);
        more.type = "button";
        more.onclick = () => {
          waysAt[x.id] = (waysAt[x.id] + 1) % sets;
          draw2();
        };
        head.append(more);
      }
      if (ways.length) {
        const c = $("div", "chips");
        ways.forEach((v) => {
          const b = $("button", "chip", v.it.t);
          b.type = "button";
          b.setAttribute("aria-pressed", String(S.swaps.includes(v.key)));
          b.onclick = () => {
            S.swaps = S.swaps.includes(v.key) ? S.swaps.filter((k) => k !== v.key) : S.swaps.concat(v.key);
            commit2();
            draw2();
          };
          c.append(b);
        });
        w.append(c);
      }
      w.append(ownLine(ways.length ? T.gap.ownOr : T.gap.ownFirst, S.swapOwn[x.id] || "", (v) => {
        if (v.trim()) S.swapOwn[x.id] = v;
        else delete S.swapOwn[x.id];
      }));
      box.append(w);
    }
    if (B.length && !(S.swapMore || "").trim()) return;
    const m = $("div", "pp-gap sw-more");
    if (!B.length) m.append($("p", "pp-for", fill(T.gap.moreNone)));
    m.append(ownLine(T.gap.morePlace, S.swapMore || "", (v) => (S.swapMore = v)));
    box.append(m);
  }
  /* every swap he chose, in his words too: the picked ways, his own lines, his extra line. A way picked for another
     addiction (he changed what he quits) stays out unless it fits this one too: no nicotine patch for weed. */
  function swapLines() {
    const L = [];
    (S.swaps || []).forEach((key) => {
      const i = key.lastIndexOf(":");
      const it = (D.pool[key.slice(0, i)] || [])[+key.slice(i + 1)];
      if (it && it.t && !(it.hide || []).includes(S.add) && fitLine2(it.t)) L.push(it.t);
    });
    Object.values(S.swapOwn || {}).forEach((t) => typeof t === "string" && t.trim() && L.push(t.trim()));
    if (typeof S.swapMore === "string" && S.swapMore.trim()) L.push(S.swapMore.trim());
    return L;
  }
  /* the second part of the 80% exercise: what he does when a craving comes (his ask, 21 Dec: "the 'then i will' should be part of the 80% exercise") */
  function thenPart(box) {
    const th = $("div", "pp-then");
    th.append($("p", "pp-for", T.gap.then.h));
    const tc = $("div", "chips");
    T.gap.then.opts.forEach((o) => {
      const b = $("button", "chip", o);
      b.type = "button";
      b.setAttribute("aria-pressed", String(S.wt.act.includes(o)));
      b.onclick = () => {
        S.wt.act = S.wt.act.includes(o) ? S.wt.act.filter((x) => x !== o) : S.wt.act.concat(o);
        commit2();
        draw2();
      };
      tc.append(b);
    });
    const own = $("input");
    own.type = "text";
    own.maxLength = 120;
    own.placeholder = T.gap.then.own;
    own.setAttribute("aria-label", T.gap.then.own);
    own.value = S.wt.actOwn;
    own.addEventListener("input", () => {
      S.wt.actOwn = own.value;
      save2();
    });
    th.append(tc, own);
    box.append(th);
  }

  const PAINT = {
    wait(box) {
      const q = quitDate2();
      box.append($("p", "pp-lead", fill(T.wait.lead, { d3: d3Label(q) })));
      jobs(box, "wait", T.wait.jobs);
      const warn = T.wait.warn[S.add];
      if (warn) {
        const wx = $("div", "xf");
        wx.append($("small", "", T.wait.warnH), $("span", "", warn));
        box.append(wx);
      }
      const f = T.wait.fact[S.add];
      if (f) {
        const fx = $("div", "xf");
        fx.append($("small", "", T.wait.factH), $("span", "", f.t), $("span", "pp-src", f.src));
        box.append(fx);
      }
    },
    why(box) {
      box.append($("p", "pp-lead", T.why.lead));
      const R = reasons();
      if (!R.length) gap(box, T.why.noWhy, T.why.noWhyBtn, () => jump2("why"));
      else if (R.length === 1) {
        const c = $("div", "pp-chips");
        c.append($("span", "pp-chip", R[0].t));
        box.append(c);
      } else {
        const w = $("div", "pp-gap pp-top");
        const c = $("div", "pp-picks");
        const note = $("p", "pp-note", T.why.topSet);
        note.setAttribute("role", "status");
        const paint = () => {
          const top = whyTop();
          [...c.children].forEach((x, i) => x.setAttribute("aria-pressed", String(R[i].id === top)));
          note.style.visibility = top ? "" : "hidden";
        };
        R.forEach((r) => {
          const x = $("button", "pp-pick", r.t);
          x.type = "button";
          x.onclick = () => {
            if (whyTop() === r.id) delete S.whyTop[S.add];
            else S.whyTop[S.add] = r.id;
            commit2();
            paint();
          };
          c.append(x);
        });
        paint();
        w.append($("p", "pp-for", T.why.topAsk), c, note);
        box.append(w);
      }
      const d = $("div", "pp-gap pp-write");
      const ta = $("textarea", "pp-ta");
      ta.rows = 2;
      ta.maxLength = 300;
      ta.placeholder = T.why.decPlace;
      ta.setAttribute("aria-label", T.why.decAsk);
      ta.value = window.__quitDec ? window.__quitDec() : S.wt.dec;
      ta.addEventListener("input", () => {
        S.wt.dec = ta.value;
        save2();
      });
      d.append($("p", "pp-for", T.why.decAsk), ta, $("p", "pp-note", T.why.decNote));
      box.append(d);
    },
    head(box) {
      box.append($("p", "pp-lead", T.head.lead));
      const B = beliefs().slice(0, 2);
      if (B.length) {
        const l = $("div", "pp-bel");
        B.forEach((x) => {
          const d = $("div");
          d.append($("b", "", x.q), $("span", "", x.a));
          l.append(d);
        });
        box.append(l);
      } else gap(box, T.head.noBeliefs, T.head.noBeliefsBtn, () => switchTool2("beliefs"));
      if (B.length) jobs(box, "head", T.head.jobs);
    },
    set(box) {
      box.append($("p", "pp-lead", T.set.lead));
      const name = (S.wt.name || "").trim();
      const J = T.set.jobs.filter((j) => (j.id !== "no" || by().no) && (j.id !== "help" || by().help));
      const ul = jobs(box, "set", J.map((j) => ({ id: j.id, t: fill(j.t, { who: name || "one person", no: by().no || "", help: by().help || "" }) })));
      const tell = ul.children[J.findIndex((j) => j.id === "tell")];
      if (tell && window.QuitTellMsg) {
        const msg = window.QuitTellMsg ? window.QuitTellMsg() : "";
        const s = $("button", "pp-send", T.set.send);
        s.type = "button";
        s.onclick = async () => {
          try {
            if (navigator.share) return await navigator.share({ text: msg });
          } catch (e) {
            if (e && e.name === "AbortError") return;
          }
          try {
            await navigator.clipboard.writeText(msg);
            s.textContent = T.set.copied;
          } catch {
            location.href = "sms:?&body=" + encodeURIComponent(msg);
          }
        };
        tell.append(s);
      }
    },
    gap(box) {
      const R = T.gap.remind;
      const picked = swapLines();
      const acts = T.gap.then.opts.filter((o) => S.wt.act.includes(o)).concat(S.wt.actOwn.trim() ? [S.wt.actOwn.trim()] : []);
      if (!picked.length && !acts.length) return gap(box, R.none, R.noneBtn, () => switchTool2("swaps"));
      box.append($("p", "pp-lead", R.lead));
      if (picked.length) {
        const c = $("div", "pp-chips");
        picked.forEach((t) => c.append($("span", "pp-chip", t)));
        box.append(c);
      }
      if (acts.length) box.append($("p", "pp-if", T.gap.then.h + " " + acts.map(lc).join(" · ")));
      const e = $("button", "ghost", R.change);
      e.type = "button";
      e.onclick = () => switchTool2("swaps");
      box.append(e);
    },
    clear(box) {
      box.append($("p", "pp-lead", T.clear.lead));
      const b = by();
      let bin = b.bin;
      if (b.stash) {
        const P2 = (S.prods || []).filter((p) => b.stash[p]);
        const what = P2.length ? P2.map((p) => b.stash[p]).join(", every ") : b.stashAll;
        bin = "Bin every " + what + ". " + T.clear.noStash;
      }
      const L = [];
      if (b.last) L.push({ id: "last", t: b.last });
      L.push({ id: "bin", t: bin });
      b.clear.forEach((t, i) => L.push({ id: "c" + i, t }));
      jobs(box, "clear", L);
    },
    day1(box) {
      box.append($("p", "pp-lead", T.day1.lead));
      const dec = window.__quitDec ? window.__quitDec() : (S.wt.dec || "").trim();
      if (dec) box.append($("blockquote", "pp-dec", dec));
      const top = reasons().find((r, i, R) => R.length === 1 || r.id === whyTop());
      if (top) {
        const c = $("div", "pp-chips");
        c.append($("span", "pp-chip", top.t));
        box.append(c);
      }
      const L = (window.QuitIfThen && QuitIfThen.lines()) || [];
      if (L.length) box.append($("p", "pp-if", fill(T.day1.ifLine, { iff: lc(L[0].iff), pick: lc(L[0].picks[0]) })));
      else gap(box, T.day1.noIf, T.day1.noIfBtn, () => switchTool2("ifthen"));
      jobs(box, "day1", T.day1.jobs.filter((j) => dec || j.id !== "dec"));
      const s = $("button", "pp-send pp-sos", T.day1.sos);
      s.type = "button";
      s.onclick = () => switchTool2("sos");
      box.append(s);
    },
  };

  /* the tab that belongs to today: the first one dated today he has done nothing in yet, else the last one dated today */
  function todayTab(L) {
    const now = L.filter((t) => isToday(t.when));
    const done = (id) => (id === "why" && (whyTop() || reasons().length === 1)) || Object.keys(S.checks).some((k) => k.startsWith("prep:" + id + ":"));
    const open = now.find((t) => !done(t.id));
    return (open || now[now.length - 1] || L[0]).id;
  }
  /* what to do today, for Start day 1 while day 1 is still ahead (js/20-screens.js) */
  /* the step "Your swaps" draws its two screens with these (js/23-swaps-gate.js) */
  window.QuitSwaps = { swapPart, thenPart, swapLines, T: T.gap };
  window.QuitPrep = {
    today() {
      const q = quitDate2();
      if (!q) return null;
      const id = todayTab(tabs(q));
      return { title: fill(T[id].title), lead: fill(T[id].lead, { d3: d3Label(q) }), tab: id };
    },
    open(id) {
      cur = id;
      S.tool = "date";
      S.at = "prep";
      commit2();
      draw2(true);
    },
  };

  SCR.prep = {
    title: () => "Until day 1",
    render(b) {
      const q = quitDate2();
      if (!q) {
        b.append($("p", "kick", "Your plan"), $("h2", "", "Until day 1"));
        b.append($("p", "lead", "Pick your day 1 first."));
        const g = $("button", "ghost", "Pick a quit date");
        g.type = "button";
        g.onclick = () => jump2("decide");
        b.append(g);
        return;
      }
      if (!S.checks || typeof S.checks !== "object") S.checks = {};
      if (!Array.isArray(S.swaps)) S.swaps = [];
      b.classList.add("pp-scr");
      const L = tabs(q);
      /* open on today's tab: the first one dated today whose jobs are not all ticked, else the last one dated today */
      const key = isoDay(q) + "|" + S.add;
      if (curFor !== key || !L.some((t) => t.id === cur)) {
        curFor = key;
        cur = todayTab(L);
      }
      const bar = $("div", "pp-tabs");
      bar.setAttribute("role", "tablist");
      L.forEach((t) => {
        const x = $("button", "pp-tab");
        x.type = "button";
        x.setAttribute("role", "tab");
        x.dataset.tab = t.id;
        x.setAttribute("aria-selected", String(t.id === cur));
        x.append($("b", "", T[t.id].short), $("small", "", isToday(t.when) ? (t.eve ? "Tonight" : "Today") : t.eve ? short(t.when) + ", eve" : short(t.when)));
        x.onclick = () => {
          cur = t.id;
          draw2();
        };
        bar.append(x);
      });
      const box = $("div", "pp-box");
      box.setAttribute("role", "tabpanel");
      box.append($("h3", "", fill(T[cur].title)));
      PAINT[cur](box);
      b.append($("h2", "kick pp-h", "Until day 1"), bar, box);
      requestAnimationFrame(() => {
        const on = bar.querySelector("[aria-selected=true]");
        if (on) bar.scrollLeft = Math.max(0, on.offsetLeft - bar.clientWidth / 2 + on.offsetWidth / 2);
      });
    },
  };

  /* A small phone: the steps below, one by one, until Back and Next are on screen (the same way as js/99-fit.js). */
  const app = document.getElementById("app");
  const STEPS = ["ppf1", "ppf2", "ppf3", "ppf4", "ppf5", "ppf6", "ppf7"];
  let busy = false;
  const fit = () => {
    if (busy || !app) return;
    busy = true;
    try {
      app.classList.remove(...STEPS);
      const scr = app.querySelector(".scr.pp-scr");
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
})();
