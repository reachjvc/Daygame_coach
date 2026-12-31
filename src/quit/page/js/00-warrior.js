/* eslint-disable */
const Warrior = (() => {
  const REDUCED = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const XP_PICK = 50, XP_STEP = 25, XP_EACH = 5, MAX = 100, WALK = 1700, TRAVEL = 1300, STOP = { pick: 0, how: 1, why: 2, qamt: 2, qcost: 2, menu: 3, tool: 4 };
  const O = "var(--accent)";
  const $ = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  };
  const svg = (vb, cls, inner, sw) => "<svg" + (cls ? ' class="' + cls + '"' : "") + ' viewBox="' + vb + '" fill="none" stroke="currentColor" stroke-width="' + (sw || 2.4) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
  const HERO = svg("0 0 56 68", "", '<g class="w-bob"><g class="w-leg w-lA"><path d="M24 44v15h5"/></g><g class="w-leg w-lB"><path d="M31 44v15h5"/></g><rect x="19" y="24" width="16" height="21" rx="5" fill="var(--app)"/><path d="M19.5 38h15" stroke="' + O + '"/><circle cx="17" cy="35" r="8" fill="var(--card)"/><circle cx="17" cy="35" r="3" fill="' + O + '" stroke="' + O + '"/><circle cx="27" cy="14" r="8" fill="var(--app)"/><path d="M18.6 14a8.4 8.4 0 0 1 16.8 0z" fill="' + O + '" stroke="' + O + '"/><path class="w-plume" d="M27 5.5c-1-4-8-4-10 1" stroke="' + O + '"/><circle class="w-eye" cx="31" cy="17.6" r="1.2" fill="currentColor" stroke="none"/><g class="w-arm"><path d="M33 28l7 7"/><path d="M40 35l9-22" stroke-width="2.8"/><path d="M38 30.2l6.4 2.6" stroke="' + O + '" stroke-width="3"/></g></g>');
  const BACK = '<svg class="w-back" viewBox="0 0 510 150" preserveAspectRatio="none" aria-hidden="true"><path d="M0 124L40 96l34 20 46-44 50 40 44-30 56 36 70-48 50 34 46-26 74 40v8H0z" fill="#1a1f29"/><path d="M0 130l60-18 50 14 70-22 60 20 100-24 70 22 100-18v46H0z" fill="#232a36"/>' + [[22, 18], [70, 34], [118, 12], [160, 40], [214, 20], [262, 30], [310, 14], [46, 58], [286, 60], [360, 36], [410, 16], [470, 44]].map((p, i) => '<circle class="w-tw" style="animation-delay:-' + (i * 0.37).toFixed(2) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="1.2" fill="var(--muted)"/>').join("") + "</svg>";
  const SIGN = svg("0 0 58 84", "", '<path d="M29 84V8"/><path d="M29 14h20l6 6-6 6H29z" fill="var(--card)"/><path d="M29 34H9l-6 6 6 6h20z" fill="var(--card)" stroke="' + O + '"/><path d="M29 54h17l6 6-6 6H29z" fill="var(--card)"/>');
  const FIRE = svg("0 0 58 84", "w-fire", '<path class="w-fl" d="M29 40c-12 12-14 24-8 32 4 5 12 5 16 0 6-8 4-20-8-32z" fill="' + O + '" stroke="' + O + '"/><path class="w-fl w-fl2" d="M29 56c-5 6-5 12-2 15 2 2 4 2 6 0 2-3 2-9-4-15z" fill="#ffd9a0" stroke="none"/><path d="M12 82l34-8M46 82l-34-8"/>');
  const STALL = svg("0 0 58 84", "w-stall", '<path d="M10 84V32M48 84V32"/><path d="M5 34l7-16h34l7 16z" fill="var(--card)"/><path d="M5 34q4 7 8 0q4 7 8 0q4 7 8 0q4 7 8 0q4 7 8 0q4 7 8 0" stroke="' + O + '"/><path d="M19 18l-3 16M29 18v16M39 18l3 16" stroke="' + O + '" stroke-width="1.6"/><rect x="7" y="56" width="44" height="8" rx="2" fill="var(--card)"/><circle cx="19" cy="51" r="3.4" fill="' + O + '" stroke="' + O + '"/><rect x="27" y="46" width="7" height="10" rx="1.5"/><circle cx="42" cy="51.5" r="3"/>');
  const ARCH = svg("0 0 58 84", "w-arch", '<path d="M9 84V32a20 20 0 0 1 40 0v52" fill="var(--card)"/><path d="M18 84V36a11 11 0 0 1 22 0v48z" fill="#0b0c0e"/><path d="M25 12h8l-1.5 7h-5z" fill="' + O + '" stroke="' + O + '"/><path d="M9 46h9M40 46h9M9 64h9M40 64h9" stroke-width="1.6"/>');
  const BIRD = svg("0 0 26 10", "", '<path d="M1 3c5-3 9 0 12 6 3-6 7-9 12-6"/>', 1.6);
  const FLAG = svg("0 0 22 40", "", '<path d="M4 40V3"/><path class="w-cloth" d="M4 4h15l-4 6 4 6H4z" fill="' + O + '" stroke="' + O + '"/>', 2);
  const propFor = (base) => [[SIGN, ""], [STALL, ""], [FIRE, ""], [ARCH, ""], null][STOP[base]];
  const WKEY = "qfw3";
  let st;
  try {
    st = JSON.parse(localStorage.getItem(WKEY) || "{}");
  } catch (e) {
    st = {};
  }
  if (!st.got) st.got = {};
  if (st.got.step) {
    st.got.camp = true;
    delete st.got.step;
  }
  const subOf = (n) => Math.min(XP_STEP, XP_EACH * n);
  const keep = () => {
    try {
      localStorage.setItem(WKEY, JSON.stringify(st));
    } catch (e) {
    }
  };
  if (!st.tools) st.tools = {};
  const LV = [0, 100], XP_TOOL = 40, TOP = 7;
  const toolsAt = (n) => {
    const k = [1, 3, Math.round(n * 0.43), Math.round(n * 0.71), n];
    for (let i = 1; i < k.length; i++) k[i] = Math.max(k[i], k[i - 1] + 1);
    return k;
  };
  const setLV = (n) => {
    toolsAt(n).forEach((k, i) => {
      LV[i + 2] = 100 + XP_TOOL * k;
    });
  };
  setLV(11);
  const xp = () => (st.got.pick ? XP_PICK : 0) + (st.got.camp ? XP_STEP : st.sub || 0) + (st.got.why ? 10 : 0) + (st.got.qamt ? 10 : 0) + (st.got.qcost ? 5 : 0) + XP_TOOL * Object.keys(st.tools).length;
  const DAYS = [30, 100, 365], HL2 = () => window.HeroLive;
  const clean = () => HL2() ? HL2().cleanDays() : 0;
  const dayLv = () => {
    const c = clean();
    if (c > (st.bd || 0)) {
      st.bd = c;
      keep();
    }
    return DAYS.filter((d) => d <= (st.bd || 0)).length;
  };
  const lvlOf = (x) => {
    const b = LV.filter((v) => v <= x).length, d = dayLv();
    return d ? Math.max(b, TOP + d) : b;
  };
  function bar(L, x, full) {
    if (L >= TOP + DAYS.length) return { pct: 100, num: "Max level" };
    if (L >= TOP) {
      const T = DAYS[L - TOP], P = L > TOP ? DAYS[L - TOP - 1] : 0, c = full ? T : Math.min(clean(), T);
      return { pct: 100 * Math.max(0, c - P) / (T - P), num: "Day " + c + " / " + T };
    }
    const b = LV[L - 1], n = LV[L];
    return full ? { pct: 100, num: n - b + " / " + (n - b) + " XP" } : { pct: 100 * (x - b) / (n - b), num: x - b + " / " + (n - b) + " XP" };
  }
  function show(x) {
    const L = lvlOf(x), t = bar(L, x);
    E.fill.style.width = t.pct + "%";
    E.num.textContent = t.num;
    E.lv.textContent = "Level " + L;
    if (E.nm) {
      E.nm.textContent = "";
      E.nm.hidden = true;
    }
    if (E.nx && HL2()) E.nx.innerHTML = HL2().nextLook(L);
  }
  let hurryFn = null;
  // What waits for the XP to finish counting and any level-up scene to close (the map's zoom-out and the hero's walk),
  // so it does not play unseen behind that scene.
  let calmWait = [];
  const calmNow = () => {
    const w = calmWait;
    calmWait = [];
    w.forEach((fn) => fn());
  };
  let lastH = 0, shown = xp(), gen = 0, busy = false, bypass = false, pend = null, first = true, lastBase = null, lastAdd = null, lastProds = [], C = null, E = {};
  const later = (fn, ms) => {
    const g = gen;
    setTimeout(() => {
      if (g === gen) fn();
    }, ms);
  };
  function paintXP(animate) {
    const to = xp();
    const up = lvlOf(to) > (st.lvl || 1);
    const done = () => {
      const L = lvlOf(to);
      if (up && (animate || L > TOP)) {
        E.lv.classList.add("w-bump");
        const p = Anim.levelUp(E, L, C.app, st.lvl || 1);
        if (p && p.then) p.then(calmNow, calmNow);
        else calmNow();
      } else calmNow();
      if (st.lvl !== L) {
        st.lvl = L;
        keep();
      }
    };
    if (to === shown || !animate || REDUCED) {
      shown = to;
      show(to);
      done();
      return;
    }
    E.hud.classList.add("w-gain");
    const g = gen;
    const iv = setInterval(() => {
      if (g !== gen) {
        clearInterval(iv);
        shown = xp();
        st.lvl = lvlOf(shown);
        keep();
        return;
      }
      shown += shown < to ? Math.min(5, to - shown) : -Math.min(5, shown - to);
      show(shown);
      if (shown === to) {
        clearInterval(iv);
        done();
      }
    }, 50);
  }
  function floatXP(from, n) {
    const ar = C.app.getBoundingClientRect(), r = (E.num && E.num.isConnected ? E.num : from).getBoundingClientRect();
    const d = $("div", "w-xp", "+" + n + " XP");
    d.style.left = r.right - ar.left + "px";
    d.style.top = r.bottom - ar.top + 6 + "px";
    C.app.append(d);
    setTimeout(() => d.remove(), 1500);
  }
  function dropIn(grid) {
    if (!grid) return;
    [...grid.children].forEach((t, i) => t.style.setProperty("--i", i));
    grid.classList.remove("w-hid");
    grid.classList.add("w-in");
    later(() => grid.classList.remove("w-in"), grid.children.length * 70 + 750);
  }
  function flag(a, id, fresh) {
    const f = $("div", "w-flag" + (fresh ? " w-new" : ""));
    f.innerHTML = FLAG;
    f.style.left = 72 + a.prods.findIndex((p) => p.id === id) * 5.5 + "%";
    E.scene.insertBefore(f, E.hero);
  }
  function mount(ctx) {
    gen++;
    busy = false;
    hurryFn = null;
    C = ctx;
    E = {};
    const base = ctx.base, s = ctx.state();
    if (s.open) setLV(s.open);
    const hud = $("div", "w-hud"), tr = $("div", "w-tr");
    E.hud = hud;
    E.fill = $("i");
    tr.append(E.fill);
    E.num = $("span", "w-num", "");
    E.lv = $("span", "w-lv", "Level 1");
    E.nm = $("span", "w-nm", "");
    E.nm.hidden = true;
    E.nx = $("span", "w-nx");
    E.nx.title = "Next look";
    hud.append(E.lv, E.nm, tr, E.num, E.nx);
    ctx.head.append(hud);
    show(shown);
    if (HL2()) HL2().hud(hud, () => lvlOf(shown));
    calmWait = [];
    const API = { st, keep, later, lvl: () => lvlOf(shown), calm: (fn) => calmWait.push(fn), grant(key, n, from) {
      if (st.got[key]) return;
      st.got[key] = true;
      keep();
      if (!REDUCED && from) floatXP(from, n);
      later(() => paintXP(true), REDUCED ? 0 : 600);
    } };
    let mode = pend;
    pend = null;
    if (first && base === "pick" && !REDUCED) mode = "enter";
    first = false;
    if (base !== "pick" && !st.got.pick) st.got.pick = true;
    if (!(base in STOP) || base === "tool") {
      lastH = 0;
      st.got.camp = true;
      keep();
      paintXP(false);
      lastBase = base;
      return;
    }
    if (base === "menu") {
      lastH = 0;
      st.got.camp = true;
      if (s.live) Object.keys(st.tools).forEach((id) => {
        if (!s.live.includes(id)) delete st.tools[id];
      });
      (s.seen || []).filter((id) => !s.live || s.live.includes(id)).forEach((id) => {
        st.tools[id] = true;
      });
      keep();
      ctx.app.classList.remove("w-march", "w-rev");
      Anim.map(ctx, E, API, mode === "arrive");
      if (xp() > shown && !REDUCED && E.mini) {
        floatXP(E.mini, xp() - shown);
        later(() => paintXP(true), 600);
      } else paintXP(REDUCED && xp() > shown);
      lastBase = base;
      lastAdd = s.add;
      lastProds = s.prods.slice();
      return;
    }
    const sc = $("div", "w-scene");
    E.scene = sc;
    sc.innerHTML = HL2() ? HL2().world(lvlOf(shown), sc) : BACK;
    E.back = sc.firstChild;
    E.back.style.transform = "translateX(" + -(HL2() ? 2.5 : 9) * STOP[base] + "%)";
    const b1 = $("div", "w-bird"), b2 = $("div", "w-bird w-b2");
    b1.innerHTML = BIRD;
    b2.innerHTML = BIRD;
    const now = performance.now() / 1e3;
    b1.style.animationDelay = -(now % 16) + "s";
    b2.style.animationDelay = -((now + 8) % 21) + "s";
    const sync = (sel, dur, alt, each) => sc.querySelectorAll(sel).forEach((e, i) => {
      e.style.animationDelay = -((now + (each || 0) * i) % (dur * (alt ? 2 : 1))) + "s";
    });
    sc.append($("div", "w-sun"), b1, b2);
    [[12, 0], [47, -1.6], [84, -3.1]].forEach((f) => {
      const d = $("div", "w-ff");
      d.style.left = f[0] + "%";
      d.style.animationDelay = f[1] + "s";
      sc.append(d);
    });
    sc.append($("div", "w-ground"));
    const pf = propFor(base);
    E.prop = $("div", "w-prop" + pf[1]);
    E.prop.innerHTML = pf[0];
    sc.append(E.prop);
    E.hero = $("div", "w-hero");
    E.hero.innerHTML = heroSvg(lvlOf(shown), "w-");
    E.hero.append($("div", "w-dust"));
    sc.append(E.hero);
    const rp = $("button", "w-replay", "↻");
    rp.type = "button";
    rp.title = "Start over (only in this prototype)";
    rp.setAttribute("aria-label", "Start over");
    let askT = 0;
    rp.onclick = () => {
      if (!rp.classList.contains("w-ask")) {
        rp.classList.add("w-ask");
        rp.textContent = "Start over? Tap again";
        clearTimeout(askT);
        askT = setTimeout(() => {
          rp.classList.remove("w-ask");
          rp.textContent = "↻";
        }, 4e3);
        return;
      }
      clearTimeout(askT);
      if (ctx.restart) ctx.restart();
      else {
        reset();
        ctx.jump("pick");
      }
    };
    sc.append(rp);
    if (lastH && !REDUCED) sc.style.height = lastH + "px";
    const wasBig = lastBase === "qcost" && base !== "qcost" && !REDUCED && mode !== "arrive";
    if (wasBig) E.hero.classList.add("w-big");
    ctx.app.insertBefore(sc, ctx.body);
    const resync = () => {
      sync(".w-tw", 2.6, 1, 0.37);
      sync(".w-sun", 4, 1);
      sync(".w-ff", 5, 1, 1.6);
      sync(".w-bob", 1.7, 1);
      sync(".w-plume", 1.3, 1);
      sync(".w-eye", 4.2, 0);
      sync(".w-fl", 0.28, 1);
      sync(".w-fl2", 0.37, 1);
      sync(".w-cloth", 1.1, 1);
    };
    const grid = ctx.body.querySelector(".grid"), h2 = ctx.body.querySelector("h2");
    E.grid = grid;
    let gained = null, gain = 0;
    let next = null;
    if (base === "menu" && !st.got.tool) {
      next = ctx.body.querySelector(".newhere");
      const row = ctx.body.querySelector('.mrow[data-tool="beliefs"] .mline');
      if (next) {
        next.classList.add("w-next");
        next.replaceChildren($("small", "", "Next stop"), $("b", "", "Beliefs"), $("span", "", row ? row.textContent : ""), $("i", "", "→"));
      }
    }
    if (base === "pick" && !st.got.pick && grid) [...grid.children].forEach((t) => t.setAttribute("aria-pressed", "false"));
    if (base === "how") {
      const prev = lastBase === "how" && lastAdd === s.add ? lastProds : null;
      const added = prev ? s.prods.filter((id) => !prev.includes(id)) : [];
      s.prods.forEach((id) => flag(s.a, id, added.includes(id)));
      if (added.length) {
        E.hero.classList.add("w-raise");
        later(() => E.hero.classList.remove("w-raise"), 500);
        if (!st.got.camp) {
          gained = grid && grid.children[s.a.prods.findIndex((p) => p.id === added[0])];
          gain = Math.max(0, subOf(s.prods.length) - (st.sub || 0));
        }
      }
      st.sub = Math.max(st.sub || 0, subOf(s.prods.length));
    }
    if (STOP[base] >= 2 && !st.got.camp) {
      gain = XP_STEP - (st.sub || 0);
      st.got.camp = true;
      if (mode === "arrive" && gain > 0) gained = E.prop;
    }
    keep();
    if (mode === "enter") {
      ctx.app.classList.add("w-march");
      E.hero.classList.add("w-enter");
      if (grid) grid.classList.add("w-hid");
      if (h2) h2.classList.add("w-fade", "w-hid");
      later(() => {
        ctx.app.classList.remove("w-march");
        E.hero.classList.remove("w-enter");
        if (h2) h2.classList.remove("w-hid");
        dropIn(grid);
        E.prop.classList.add("w-wig");
      }, WALK);
    } else if (mode === "arrive") {
      ctx.app.classList.remove("w-march", "w-rev");
      E.prop.classList.add("w-wig");
      if (base === "pick" || base === "how") dropIn(grid);
      else ctx.body.classList.add("w-fadein");
      if (next) next.classList.add("w-in");
    } else ctx.app.classList.remove("w-march", "w-rev");
    Anim.scene(ctx, E, API, base);
    {
      const tgt = sc.classList.contains("w-tall") ? 344 : sc.classList.contains("w-mid") ? 200 : 150;
      void sc.offsetHeight;
      sc.style.height = "";
      if (wasBig) E.hero.classList.remove("w-big");
      lastH = tgt;
    }
    if (!(gained && gain > 0) && xp() > shown && base !== "how") {
      gained = E.prop && E.prop.isConnected ? E.prop : E.hero;
      gain = xp() - shown;
    }
    if (gained && gain > 0 && !REDUCED) {
      floatXP(gained, gain);
      later(() => paintXP(true), 600);
    } else paintXP(!REDUCED && base === "how");
    if (mode !== "enter") resync();
    lastBase = base;
    lastAdd = s.add;
    lastProds = s.prods.slice();
  }
  function travel(nextBase, done, back) {
    const body = C.body;
    if (E.grid) {
      E.grid.classList.remove("w-in");
      E.grid.classList.add("w-out");
    }
    body.classList.remove("w-fadein");
    [...body.children].forEach((e) => {
      if (e !== E.grid) e.classList.add("w-fade", "w-dimmed");
    });
    E.back.style.transform = "translateX(" + -(HL2() ? 2.5 : 9) * STOP[nextBase] + "%)";
    const away = back ? "120%" : "-20%";
    E.scene.querySelectorAll(".w-flag").forEach((f) => {
      f.style.transition = "left " + TRAVEL + "ms linear";
      f.style.left = away;
    });
    E.scene.querySelectorAll("canvas.w-coins").forEach((cv) => {
      cv.style.transition = "transform " + TRAVEL + "ms linear";
      cv.style.transform = "translateX(" + (back ? 110 : -110) + "%)";
    });
    E.scene.querySelectorAll(".w-bignum,.w-lvban").forEach((e) => {
      e.style.transition = "opacity .35s";
      e.style.animation = "none";
      e.style.opacity = "0";
    });
    const old = E.prop;
    if (old) {
      old.style.left = back ? "125%" : "-25%";
    }
    const pf = propFor(nextBase);
    let np = null;
    if (pf) {
      np = $("div", "w-prop" + pf[1]);
      np.innerHTML = pf[0];
      np.style.left = back ? "-25%" : "112%";
      E.scene.insertBefore(np, E.hero);
      void np.offsetWidth;
      np.style.left = "";
    }
    if (back) {
      E.hero.classList.add("w-face-l");
      C.app.classList.add("w-rev");
    }
    C.app.classList.add("w-march");
    if (nextBase !== "menu" || back || !np) {
      later(done, TRAVEL);
      return;
    }
    later(() => {
      const h = E.hero.getBoundingClientRect(), g = np.getBoundingClientRect();
      const dx = g.left + g.width / 2 - (h.left + h.width / 2);
      E.hero.style.transition = "transform .7s linear, opacity .3s linear .4s";
      E.hero.style.transform = "translateX(" + dx + "px)";
      E.hero.style.opacity = "0";
      later(done, 720);
    }, TRAVEL);
  }
  function leave(base, step2, cont) {
    if (bypass) return false;
    if (busy) return true;
    if (step2 > 0 && (base === "why" || base === "qamt" || base === "qcost") && !st.got[base]) {
      st.got[base] = true;
      keep();
    }
    if (base === "pick" && step2 > 0 && REDUCED) {
      st.got.pick = true;
      keep();
    }
    if (step2 < 0) {
      if (REDUCED || !(base in STOP) || base === "menu" || !E.scene || !E.scene.isConnected || !C.prev) return false;
      const pb = C.prev();
      if (!(pb in STOP) || STOP[pb] === STOP[base]) return false;
      busy = true;
      C.body.classList.add("w-lock");
      hurryFn = () => {
        pend = "arrive";
        bypass = true;
        try {
          cont();
        } finally {
          bypass = false;
        }
      };
      travel(pb, hurryFn, true);
      return true;
    }
    if (step2 === 0) return false;
    if (base === "menu" && (st.got.tool || REDUCED)) {
      st.got.tool = true;
      keep();
      return false;
    }
    if (REDUCED || !(base in STOP) || !E.scene || !E.scene.isConnected) return false;
    const s = C.state();
    const nextBase = base === "menu" ? "tool" : C.next ? C.next() : base === "pick" && (s.add === "other" || s.a.kind === "money" && (s.a.prods || []).length > 1) ? "how" : "menu";
    if (!(nextBase in STOP) || STOP[nextBase] === STOP[base]) return false;
    busy = true;
    C.body.classList.add("w-lock");
    hurryFn = () => {
      pend = "arrive";
      bypass = true;
      try {
        cont();
      } finally {
        bypass = false;
      }
    };
    const run = () => travel(nextBase, hurryFn);
    if (base === "menu") {
      st.got.tool = true;
      keep();
    }
    if (base !== "pick") {
      run();
      return true;
    }
    const t = E.grid && E.grid.children[C.adds.indexOf(s.add)];
    if (t) {
      [...E.grid.children].forEach((x) => {
        x.setAttribute("aria-pressed", String(x === t));
        if (x !== t) x.classList.add("w-dim");
      });
    }
    E.hero.classList.add("w-cheer");
    if (st.got.pick || !t) {
      later(run, 600);
      return true;
    }
    st.got.pick = true;
    keep();
    floatXP(t, XP_PICK);
    const call = $("div", "w-call");
    call.setAttribute("role", "status");
    call.style.top = E.scene.offsetTop + 8 + "px";
    call.style.right = "58px";
    call.append($("b", "", "+" + XP_PICK + " XP"), document.createTextNode(" · Quest started: quit " + s.a.it));
    C.app.append(call);
    later(() => paintXP(true), 700);
    later(() => {
      call.remove();
      E.hero.classList.remove("w-cheer");
      run();
    }, 2100);
    return true;
  }
  function reset() {
    st = { got: {}, tools: {}, lvl: 1 };
    st.sub = 0;
    keep();
    shown = 0;
    first = true;
  }
  function hurry() {
    if (!busy || !hurryFn) return false;
    const f = hurryFn;
    hurryFn = null;
    gen++;
    if (C && C.app) C.app.querySelectorAll(".w-call,.w-xp").forEach((e) => e.remove());
    f();
    return true;
  }
  // The hero's level, for pictures that draw him. Before the bar is first on screen (a fresh page load draws the
  // screen first), the level saved last time is the right one; reading the bar's text then gave "Level 1".
  const level = () => E.lv ? lvlOf(shown) : (st.lvl || lvlOf(shown));
  return { mount, leave, reset, hurry, level, el: () => E, hud: (L, full) => bar(L, shown, full), need: (L) => L <= 1 ? "Start" : L === 2 ? "The first steps" : L < TOP ? ((k) => k + (k === 1 ? " tool" : " tools") + " done")(toolsAt(Math.round((LV[TOP - 1] - 100) / XP_TOOL))[L - 3]) : L === TOP ? "Every tool done" : L === TOP + DAYS.length ? "1 year clean" : DAYS[L - TOP - 1] + " clean days" };
})();
