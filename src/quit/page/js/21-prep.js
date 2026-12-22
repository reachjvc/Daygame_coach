/* eslint-disable */
/*
 * "UNTIL DAY 1" (the last screen of "Your decision and quit date").
 *
 * His note (21 Dec): the old list of small jobs "needs to be much more comprehensive", with "a reminder of their reasons,
 * reframes of their beliefs, their 80%". So each day before day 1 is a tab with its own short list, and each tab shows the
 * user's own answers from the other tools:
 *   Until then (only when day 1 is more than 3 days away)  nothing to change yet, just notice, with what studies found
 *   Why        (3 days before)  his reasons and his written decision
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
    const L = whyPicked().map((id) => (pool.find((o) => o[0] === id) || [])[1]).filter(Boolean);
    const own = (S.whyOwn || "").trim();
    return own ? L.concat("“" + own + "”") : L;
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
  /* what it gives him (believed cards that have a pool of other ways), with the first 3 ways that fit him; the n he believes most */
  function gives(n) {
    return beliefs()
      .filter((x) => x.card && (D.pool[x.id] || []).length)
      .slice(0, n || 1)
      .map((x) => ({
        id: x.id,
        y: x.card.y,
        ways: (D.pool[x.id] || [])
          .map((it, i) => ({ it, key: x.id + ":" + i }))
          .filter((w) => !(w.it.hide || []).includes(S.add) && fitLine2(w.it.t))
          .slice(0, 3),
      }))
      .filter((g) => g.ways.length);
  }

  /* the first part of the 80% exercise: for what it gives him, the ways he picks (S.swaps). With more than one thing it
     gives him, one at a time behind a small switch, so the screen fits a small phone. */
  let swapAt = 0;
  function swapPart(box, n) {
    const G = gives(n);
    if (!G.length) gap(box, fill(T.gap.noGives), T.gap.noGivesBtn, () => switchTool2("beliefs"));
    if (swapAt >= G.length) swapAt = 0;
    if (G.length > 1) {
      const sub = $("div", "pp-sub sw-sub");
      sub.setAttribute("role", "group");
      sub.setAttribute("aria-label", fill(T.gap.forWhen, { y: "…" }).replace(/:$/, ""));
      G.forEach((g, i) => {
        const x = $("button", "pp-subb", g.y);
        x.type = "button";
        x.setAttribute("aria-pressed", String(i === swapAt));
        x.onclick = () => {
          swapAt = i;
          draw2();
        };
        sub.append(x);
      });
      box.append(sub);
    }
    G.filter((g, i) => G.length === 1 || i === swapAt).forEach((g) => {
      const w = $("div", "pp-gap");
      w.append($("p", "pp-for", fill(T.gap.forWhen, { y: g.y })));
      const c = $("div", "chips");
      g.ways.forEach((x) => {
        const b = $("button", "chip", x.it.t);
        b.type = "button";
        b.setAttribute("aria-pressed", String(S.swaps.includes(x.key)));
        b.onclick = () => {
          S.swaps = S.swaps.includes(x.key) ? S.swaps.filter((k) => k !== x.key) : S.swaps.concat(x.key);
          commit2();
          draw2();
        };
        c.append(b);
      });
      w.append(c);
      box.append(w);
    });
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
      if (R.length) {
        const c = $("div", "pp-chips");
        R.forEach((r) => c.append($("span", "pp-chip", r)));
        box.append(c);
      } else gap(box, T.why.noWhy, T.why.noWhyBtn, () => jump2("why"));
      const dec = (S.wt.dec || "").trim();
      if (dec) box.append($("blockquote", "pp-dec", dec));
      else gap(box, T.why.noDec, T.why.noDecBtn, () => jump2("decide"));
      jobs(box, "why", T.why.jobs);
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
      const picked = [];
      gives(2).forEach((g) => g.ways.forEach((x) => S.swaps.includes(x.key) && picked.push(x.it.t)));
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
      const dec = (S.wt.dec || "").trim();
      if (dec) box.append($("blockquote", "pp-dec", dec));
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

  /* the tab that belongs to today: the first one dated today whose jobs are not all ticked, else the last one dated today */
  function todayTab(L) {
    const now = L.filter((t) => isToday(t.when));
    const open = now.find((t) => !Object.keys(S.checks).some((k) => k.startsWith("prep:" + t.id + ":")));
    return (open || now[now.length - 1] || L[0]).id;
  }
  /* what to do today, for Start day 1 while day 1 is still ahead (js/20-screens.js) */
  /* the step "Your swaps" draws its two screens with these (js/23-swaps-gate.js) */
  window.QuitSwaps = { swapPart, thenPart, T: T.gap };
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
