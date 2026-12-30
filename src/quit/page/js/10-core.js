/* eslint-disable */
let xWord2 = function() {
  if (S.add !== "nicotine") return A().X;
  const p = S.prods;
  if (p.length && p.every((x) => x === "cigarettes" || x === "roll" || x === "cigar")) return "Smoking";
  if (p.length === 1 && p[0] === "vape") return "Vaping";
  if (p.length === 1 && p[0] === "pouches") return "Nicotine pouches";
  return "Nicotine";
}, save2 = function() {
  SAVED.at = S.at;
  SAVED.tool = S.tool;
  SAVED.view = S.view;
  SAVED.deck = clone(S.deck);
  SAVED.wsel = clone(S.wsel || {});
  ["own", "own8", "useOwn", "whyOwn", "tellMsg", "tellEdited", "swapOwn", "swapMore"].forEach((k) => {
    if (S[k] !== void 0) SAVED[k] = clone(S[k]);
  });
  SAVED.story = clone(S.story);
  SAVED.wt = Object.assign({}, SAVED.wt || DEF.wt, { name: S.wt.name, newOne: S.wt.newOne, slipOwn: S.wt.slipOwn, helpOwn: S.wt.helpOwn, dec: S.wt.dec, say: "", sayOwn: "", says: clone(S.wt.says), sayMine: clone(S.wt.sayMine), act: clone(S.wt.act), actOwn: S.wt.actOwn });
  SAVED.checkin = Object.assign({}, SAVED.checkin || DEF.checkin, { promise: S.checkin.promise });
  SAVED.slip = clone(S.slip);
  SAVED.who = clone(S.who || DEF.who);
  SAVED.tries = SAVED.tries || {};
  Object.keys(S.tries).forEach((id) => {
    SAVED.tries[id] = Object.assign({ len: "", why: "", ends: [], helped: [] }, SAVED.tries[id], { why: S.tries[id].why });
  });
  write();
}, commit2 = function() {
  SAVED = clone(S);
  write();
}, prodList2 = function() {
  return (A().prods || []).filter((p) => S.prods.indexOf(p.id) >= 0);
}, amt2 = function(p) {
  let m = S.amt[p.id];
  if (!m) m = S.amt[p.id] = { spend: typSpend(p), per: p.per };
  if (m.spend === void 0) {
    const pr = m.price != null ? m.price : phonePrice(p);
    m.spend = m.n != null && pr != null ? Math.round(m.n * pr * 100) / 100 : typSpend(p);
    delete m.n;
    delete m.price;
    delete m.priceBad;
  }
  return m;
}, perDay2 = function() {
  const a = A();
  if (a.kind === "money") return prodList2().reduce((t, p) => {
    const m = amt2(p);
    return amtReady(p) ? t + (m.per === "day" ? m.spend : m.spend / 7) : t;
  }, 0);
  if (a.kind === "stake") return (S.stake || 0) / 7;
  return 0;
}, tenYears2 = function(h) {
  const d = h * 3650 / 24;
  return d < 365 ? Math.round(d) + " days" : r1(d / 365) + " years";
}, amountOk2 = function() {
  const a = A();
  if (a.kind === "money") return prodList2().length > 0 && prodList2().every(amtReady);
  if (a.kind === "stake") return S.stake != null && S.stake > 0;
  return S.hours != null && S.hours > 0;
}, parseNum2 = function(s) {
  s = String(s).trim();
  if (!s) return null;
  if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(",", ".");
  return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
}, hiddenHere2 = function(x) {
  const h = x.hide || [];
  if (h.includes(S.add)) return true;
  if (S.add === "other" && h.some((a) => a !== "other" && ADD[a])) return true;
  const hp = x.hideProd || [], ps = S.prods || [];
  return S.add === "nicotine" && hp.length > 0 && ps.length > 0 && ps.every((p) => hp.includes(p));
}, syncRates2 = function() {
  S.picks = cardsFor().map((c) => c.id).filter((id) => believes(S.rate[id]));
  S.opicks = obFor().map((o) => o.id).filter((id) => believes(S.orate[id]));
}, noList2 = function() {
  return cardsFor().filter((c) => S.rate[c.id] && S.rate[c.id] <= 3).map((c) => ({ q: cardLabel2(c), n: S.rate[c.id], t: noText(c.id) })).concat(obFor().filter((o) => S.orate[o.id] && S.orate[o.id] <= 3).map((o) => ({ q: o.says, n: S.orate[o.id], t: noText(o.id) })));
}, rateScreens2 = function() {
  return groupsFor().map((g) => "g:" + g.id).concat(ogFor().map((g) => "og:" + g.id));
}, rateRow2 = function(label, val, set) {
  const r = $("div", "rrow");
  const q = $("p", "rq");
  q.append(document.createTextNode(label));
  r.append(q);
  const w = $("div", "rnums");
  w.setAttribute("role", "radiogroup");
  w.setAttribute("aria-label", label);
  for (let i = 1; i <= 5; i++) {
    const b = $("button", "rnum", String(i));
    b.type = "button";
    b.setAttribute("data-testid", "rate-" + i);
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(val === i));
    b.onclick = () => {
      const y = scrollY;
      set(i);
      syncRates2();
      save2();
      draw2();
      scrollTo(0, y);
    };
    w.append(b);
  }
  r.append(w);
  return r;
}, rateHead2 = function(b, key, name) {
  const L = rateScreens2();
  const i = L.indexOf(key);
  b.append($("p", "kick", name + " · " + (i + 1) + " of " + L.length));
  if (i === 0) b.append($("h2", "", "What do you believe about " + A().it + "?"));
  b.append($("p", "rask", V3.ask), $("p", "rleg", V3.legend));
}, toolStart2 = function(t) {
  return t.id === "checkin" ? ciKey() : toolList2(t)[0];
}, toolList2 = function(t) {
  if (t.id === "past" && window.__storyList) return window.__storyList();
  const L = [];
  t.keys.forEach((k) => {
    if ((/^line[ABC]$/.test(k) || k === "tries") && S.tried === "no") return;
    if (k === "amount") {
      if (!S.amtDone || t.id === "record" && S.amtEdit) L.push("amount");
      return;
    }
    if (/^line[ABC]$/.test(k) && window.Decide && Decide.tlook() && Decide.tlook() !== k) return;
    if (k === "g") {
      groupsFor().forEach((g) => L.push("g:" + g.id));
      return;
    }
    if (k === "ans") {
      pickList().forEach((id) => L.push("ans:" + id));
      return;
    }
    if (k === "ownans") {
      if (S.useOwn && S.own.trim()) L.push("ans:own");
      return;
    }
    if (k === "og") {
      ogFor().forEach((g) => L.push("og:" + g.id));
      return;
    }
    if (k === "bno") {
      if (noList2().length) L.push("bno");
      return;
    }
    if (k === "oans") {
      obFor().map((b) => b.id).filter((id) => S.opicks.includes(id)).forEach((id) => L.push("oans:" + id));
      return;
    }
    L.push(k);
  });
  return L;
}, head2 = function() {
  const L = ["pick"];
  if (A().kind === "money" && (A().prods || []).length > 1) L.push("how");
  L.push("why", "qamt", "qcost", "menu");
  return L;
}, flow2 = function() {
  const t = toolById(S.tool);
  return head2().concat(t && t.keys ? toolList2(t) : []);
}, fullList2 = function() {
  let L = head2();
  TOOLS.filter((t) => t.keys).forEach((t) => toolList2(t).forEach((k) => {
    if (!L.includes(k)) L.push(k);
  }));
  return L;
}, tile2 = function(id, label, on, click, extra) {
  const b = $("button", "tile" + (extra || ""));
  b.type = "button";
  b.setAttribute("aria-pressed", String(!!on));
  b.innerHTML = IC[id] || IC.gen;
  b.append($("span", "", label));
  const tk = $("span", "tk", "✓");
  tk.setAttribute("aria-hidden", "true");
  b.append(tk);
  b.addEventListener("click", click);
  return b;
}, chips2 = function(opts, val, set, many) {
  const w = $("div", "chips");
  opts.forEach((o) => {
    const b = $("button", "chip", o.label);
    b.type = "button";
    const on = many ? (val || []).includes(o.id) : val === o.id;
    b.setAttribute("aria-pressed", String(on));
    b.addEventListener("click", () => {
      set(o.id);
    });
    w.append(b);
  });
  return w;
}, sayBad2 = function(anchor, msg) {
  let e = anchor.nextElementSibling;
  const has = e && e.classList.contains("err");
  if (!msg) {
    if (has) e.remove();
    return;
  }
  if (!has) {
    e = $("p", "err");
    e.setAttribute("role", "status");
    anchor.after(e);
  }
  e.textContent = msg;
}, numBox2 = function(v, o) {
  const w = $("div", "step");
  const m = $("button", "", "−");
  const p = $("button", "", "+");
  m.type = p.type = "button";
  m.setAttribute("aria-label", "Less");
  p.setAttribute("aria-label", "More");
  const i = $("input", "num");
  i.type = "text";
  i.inputMode = "decimal";
  i.autocomplete = "off";
  i.value = fmtNum(v);
  if (o.id) i.id = o.id;
  if (o.label) i.setAttribute("aria-label", o.label);
  const take = (n) => {
    const bad = Number.isNaN(n) || n != null && (n < 0 || n > o.max);
    i.setAttribute("aria-invalid", String(bad));
    sayBad2(w.closest(".pr") || w, bad ? badMsg(n, o.max, !!o.pre) : "");
    o.set(bad ? null : n);
    if (o.after) o.after();
  };
  i.addEventListener("input", () => take(parseNum2(i.value)));
  const bump = (d) => {
    const cur = parseNum2(i.value);
    const n = Math.min(o.max, Math.max(0, Math.round(((Number.isNaN(cur) || cur == null ? 0 : cur) + d) * 100) / 100));
    i.value = fmtNum(n);
    take(n);
  };
  m.onclick = () => bump(-(o.step || 1));
  p.onclick = () => bump(o.step || 1);
  if (o.noStep) w.classList.add("nostep");
  else w.append(m);
  if (o.pre) w.append($("span", "pre", o.pre));
  w.append(i);
  if (o.unit) w.append($("span", "unit", o.unit));
  if (!o.noStep) w.append(p);
  return w;
}, refreshFoot2 = function() {
  const [L, i] = idx2();
  const [base, arg] = L[i].split(":");
  const sc = SCR[base];
  const nb = document.querySelector("#app .foot .btn, #app .foot .mw");
  if (!nb || sc.noNext) return;
  nb.disabled = sc.ok ? !sc.ok(arg) : false;
  if (nb.classList.contains("mw")) {
    const t = mwCap2(nb.disabled);
    nb.querySelector(".mw-cap").textContent = t;
    nb.setAttribute("aria-label", t);
    return;
  }
  nb.textContent = sc.next ? sc.next(arg) : "Next";
}, field2 = function(label, hint, value, set, opts) {
  const f = $("div", "field");
  const id = opts && opts.id || "f-" + Math.random().toString(36).slice(2, 8);
  const l = $("label", "", label);
  l.htmlFor = id;
  const i = opts && opts.area ? $("textarea") : $("input");
  if (!(opts && opts.area)) i.type = "text";
  i.id = id;
  i.value = value || "";
  if (opts && opts.ph) i.placeholder = opts.ph;
  i.addEventListener("input", () => {
    set(i.value);
    save2();
  });
  f.append(l);
  if (hint) f.append($("small", "", hint));
  f.append(i);
  return f;
}, para2 = function(parent, arr) {
  arr.forEach((t) => parent.append($("p", "", t)));
}, openTool2 = function(id) {
  if (Warrior.leave("menu", 1, () => openTool2(id))) return;
  S.amtEdit = false;
  const t = toolById(id);
  S.tool = id;
  S.at = toolStart2(t);
  commit2();
  draw2(true);
}, changeAmounts2 = function(b) {
  if (S.tool !== "record" || flow2().includes("amount")) return;
  const c = $("button", "ghost", "Change the amounts");
  c.type = "button";
  c.onclick = () => {
    S.amtEdit = true;
    S.at = "amount";
    save2();
    draw2(true);
  };
  b.append(c);
}, answer2 = function(b, o, kicker, wide) {
  const w = $("div", "ans" + (wide ? " wide" : ""));
  const k = $("p", "kick", kicker);
  const bl = $("h2", "bl");
  bl.append(document.createTextNode(o.head[0]), $("em", "", o.head[1]));
  w.append(k, bl);
  const core = $("div", "core");
  para2(core, o.core);
  w.append(core);
  const x = $("div", "xtra");
  const line = (o.lines || {})[addKey()];
  if (line) {
    const l = $("div", "xl");
    l.append($("small", "", "For " + A().it), $("span", "", line));
    x.append(l);
  }
  const f = o.fact && (o.fact[addKey()] || (o.fact.text && (o.fact.add || ["nicotine"]).includes(addKey()) ? o.fact : null));
  if (f) {
    const fb = $("div", "xf");
    fb.append($("small", "", "A fact"), $("span", "", f.text));
    x.append(fb);
  }
  w.append(x);
  b.append(w);
  return x;
}, poolList2 = function(parent, cid) {
  const items = (D.pool[cid] || []).filter((x) => !(x.hide || []).includes(S.add) && fitLine2(x.t));
  if (!items.length) return;
  const box = $("div", "box soft");
  box.append($("h3", "", "Get it another way"), $("p", "small", "What other quitters say gave them the same thing. Add the ones you'll try to your plan."));
  const list = $("div", "pool");
  let shown = 5;
  const paint = () => {
    list.replaceChildren();
    items.slice(0, shown).forEach((it, i) => {
      const key = cid + ":" + i;
      const r = $("div", "pi");
      const p = $("p", "", it.t);
      if (it.first) p.append($("small", "", it.first));
      r.append(p);
      const acts = $("div", "acts");
      const url = it.act && ((it.act.urlBy || {})[S.add] || it.act.url);
      if (url && /^https:\/\//.test(url)) {
        const a = $("a", "", it.act.label || "Open");
        a.href = url;
        a.target = "_blank";
        a.rel = "noopener";
        acts.append(a);
      } else if (it.act && it.act.label && it.act.kind !== "now") {
        const a = $("a", "", it.act.label);
        a.href = it.act.kind === "call" ? "tel:" : "sms:";
        acts.append(a);
      }
      const add = $("button", "", S.swaps.includes(key) ? "✓ In plan" : "+ Plan");
      add.type = "button";
      add.setAttribute("aria-pressed", String(S.swaps.includes(key)));
      add.onclick = () => {
        S.swaps = S.swaps.includes(key) ? S.swaps.filter((x) => x !== key) : S.swaps.concat(key);
        save2();
        paint();
      };
      acts.append(add);
      r.append(acts);
      list.append(r);
    });
    if (items.length > shown) {
      const m = $("button", "more", "Show " + (items.length - shown) + " more");
      m.type = "button";
      m.onclick = () => {
        shown = items.length;
        paint();
      };
      list.append(m);
    }
  };
  paint();
  box.append(list);
  parent.append(box);
}, fillB2 = function(t) {
  const n = allBelieved2().length;
  return t.replace(/^\{X\}/, xWord2()).replace(/\{X\}/g, xWord2().toLowerCase()).replace(/\{it\}/g, A().it).replace(/\{n\}/g, String(n));
}, allBelieved2 = function() {
  return pickList().concat(obFor().map((o) => o.id).filter((x) => S.opicks.includes(x)).map((x) => "o:" + x), S.useOwn && S.own.trim() ? ["own"] : []);
}, waiting2 = function(b) {
  const Q = D.v6.later, ak = addKey();
  const opts = Q.options.filter((o) => o.fits === "all" || o.fits.split(/,\s*/).includes(ak));
  const box = $("div", "box soft wait");
  box.append($("h3", "", Q.question), $("p", "small", "Pick any that fit."));
  S.waits = S.waits || [];
  box.append(chips2(opts.map((o) => ({ id: o.text, label: o.text })), S.waits, (v) => {
    S.waits = S.waits.includes(v) ? S.waits.filter((x) => x !== v) : S.waits.concat(v);
    save2();
    draw2();
  }, true));
  b.append(box);
}, yearSpan2 = function() {
  const ys = S.tl.map((p) => p.y);
  return [Math.floor(Math.min.apply(null, ys)) - 1, 2027.2];
}, tlEditor2 = function(b, redraw) {
  const p = S.tl.find((x) => x.id === tlSel);
  const box = $("div", "box soft");
  if (!p) {
    box.append($("p", "small", "Drag a point to its year. Tap a point to rename it."));
  } else {
    const row = $("div", "tledit");
    const i = $("input");
    i.type = "text";
    i.value = p.label;
    i.id = "tl-name";
    i.setAttribute("aria-label", "Name of this moment");
    i.addEventListener("input", () => {
      p.label = i.value;
      save2();
      redraw();
    });
    const yr = $("strong", "", String(Math.floor(p.y)));
    const del = $("button", "ghost", "Remove");
    del.type = "button";
    del.disabled = p.kind === "now";
    del.onclick = () => {
      S.tl = S.tl.filter((x) => x.id !== p.id);
      tlSel = null;
      save2();
      draw2();
    };
    row.append(i, yr, del);
    box.append(row);
  }
  const add = $("button", "ghost", "+ Add a moment");
  add.type = "button";
  add.onclick = () => {
    const [a, z] = yearSpan2();
    const id = "m" + Date.now().toString(36);
    S.tl.push({ id, label: "New moment", y: r1((a + z) / 2), kind: "event", use: 5, mood: "" });
    tlSel = id;
    save2();
    draw2();
  };
  box.append(add);
  b.append(box);
}, dragFig2 = function(fig, toYear, toUse, redraw) {
  let drag = null;
  fig.addEventListener("pointerdown", (e) => {
    const t = e.target.closest("[data-id]");
    if (!t) return;
    const p = S.tl.find((x) => x.id === t.dataset.id);
    if (!p) return;
    drag = { p, moved: false, x0: e.clientX, y0: e.clientY };
    fig.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  fig.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const r = fig.getBoundingClientRect();
    if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 4) drag.moved = true;
    if (!drag.moved) return;
    if (drag.p.kind !== "now") drag.p.y = Math.round(toYear(e.clientX - r.left) * 4) / 4;
    if (toUse) drag.p.use = Math.max(0, Math.min(10, Math.round(toUse(e.clientY - r.top))));
    redraw();
  });
  const end = () => {
    if (!drag) return;
    if (!drag.moved) {
      tlSel = drag.p.id;
      save2();
      draw2();
    } else {
      save2();
    }
    drag = null;
  };
  fig.addEventListener("pointerup", end);
  fig.addEventListener("pointercancel", end);
}, tlHead2 = function(b, which, line) {
  b.append($("p", "kick", "Your timeline · look " + which + " of 3"), $("h2", "", "From the first time to today"), $("p", "lead", line));
}, quitDate2 = function() {
  if (S.when === "own") {
    if (!ownOk()) return null;
    const d2 = /* @__PURE__ */ new Date(S.dateOwn + "T00:00");
    return isNaN(d2) ? null : d2;
  }
  const d = new Date(TODAY);
  const add = { "1": 1, "3": 3, mon: (8 - d.getDay()) % 7 || 7, "14": 14 }[S.when];
  if (!add) return null;
  d.setDate(d.getDate() + add);
  return d;
}, ifRows2 = function() {
  const rows = [];
  (S.add === "nicotine" ? S.moments || [] : []).forEach((id) => {
    const m = D.live.risky.find((x) => x.id === id), say = D.plan2.moments[id];
    if (!m || !say) return;
    rows.push({ id: "m-" + id, iff: say, from: "From when you use it: " + m.label.toLowerCase(), sugs: (D.live.momentSwaps.find((x) => x.momentId === id) || { cards: [] }).cards });
  });
  pickList().forEach((id) => {
    const c = card(id);
    if (D.ifs[id]) rows.push({ id: "c-" + id, iff: D.ifs[id], from: "From your belief: " + lc1(cardLabel2(c)), cid: id });
  });
  const ends = [];
  Object.values(S.tries).forEach((t) => (t.ends || []).forEach((e) => {
    if (!ends.includes(e)) ends.push(e);
  }));
  ends.forEach((e) => {
    if (D.ifEnds[e]) rows.push({ id: "e-" + e, iff: D.ifEnds[e].iff, from: "From your timeline: what pulled you back", cid: D.ifEnds[e].cid });
  });
  return rows;
}, tellingInfo2 = function(info) {
  const th = pickList().map((id) => ({ id: "c:" + id, label: xWord2() + xHelps() + card(id).y })).concat(obFor().filter((o) => S.opicks.includes(o.id) || o.id === "justone").map((o) => ({ id: "o:" + o.id, label: o.says })));
  const out = $("div", "tellans");
  info.append($("p", "small", "What is the craving saying?"), chips2(th, null, (v) => {
    const [k, id] = v.split(":");
    const o = k === "c" ? card(id) : ob(id);
    out.replaceChildren();
    para2(out, k === "c" ? coreOf(o) : window.Decide && Decide.ans(id) || o.core);
    const p = o.punch;
    if (p) out.append($("p", "punch", p));
  }), out);
}, switchTool2 = function(id) {
  const t = toolById(id);
  S.amtEdit = false;
  S.tool = id;
  S.at = toolStart2(t);
  commit2();
  draw2(true);
}, deckCards2 = function(r) {
  const cs = [{ k: "words" }];
  ansFor(r).forEach((a, i) => cs.push({ k: "ans", i }));
  cs.push({ k: "sum" });
  return cs;
}, paintMarks2 = function() {
  app.querySelectorAll(".o-s").forEach((e) => e.classList.toggle("mk", !!(MARKS[e.dataset.k] && MARKS[e.dataset.k].has(+e.dataset.i))));
}, optionsDeck2 = function(b, id, draft, kicker, part1) {
  const r = D.r2[id];
  const cs = deckCards2(r);
  const ci = Math.min(deckAt(id), cs.length - 1);
  const c = cs[ci];
  const head3 = $("div", "o-top");
  head3.append($("p", "kick", kicker + " · card " + (ci + 1) + " of " + cs.length));
  const bl = $("h2", "bl");
  if (part1) bl.append(document.createTextNode(xWord2() + xHelps()), $("em", "", draft.y));
  else bl.textContent = "“" + draft.says + "”";
  head3.append(bl);
  b.append(head3);
  const wrap = $("div", "o-card");
  if (c.k === "words") {
    wrap.append($("p", "o-ask", "Asked: 👍 every wording you like. " + (part1 ? "These finish the line “" + xWord2() + " helps me …”. The first is the one we had." : "These are ways a user might say it. The first is the one we had.")));
    wrap.append($("h3", "", r.wordsQ));
    const ws = $("div", "o-words");
    let saidHead = false;
    r.words.forEach((w) => {
      if (w.line && !saidHead) {
        saidHead = true;
        ws.append($("p", "o-sub", "Said another way (doesn't read after “" + xWord2() + " helps me”)"));
      }
      const d = $("div", "o-w");
      d.dataset.nk = w.k;
      const t = $("div", "wt");
      if (part1 && !w.line) t.append($("small", "", xWord2() + xHelps()));
      t.append(document.createTextNode(w.t));
      d.append(t);
      const chips3 = $("div", "o-chips");
      if (w.now) chips3.append($("span", "o-chip now", "Had so far"));
      chips3.append($("span", "o-chip" + (w.src === "ours" ? "" : " ez"), w.src === "ours" ? "ours" : w.src));
      if (part1 && w.useable) {
        const on = draft.y === w.t;
        const u = $("button", "o-use", on ? "✓ On the card" : "Use on the card");
        u.type = "button";
        u.setAttribute("aria-pressed", String(on));
        u.onclick = () => {
          S.wsel[id] = w.t;
          save2();
          draw2();
        };
        chips3.append(u);
      }
      d.append(chips3);
      ws.append(d);
    });
    wrap.append(ws);
  } else if (c.k === "ans") {
    const AL = ansFor(r);
    const a = AL[c.i];
    wrap.append($("p", "o-ask", "Answer " + (c.i + 1) + " of " + AL.length + ". 👍 if you'd use it, tap sentences to keep only parts, note what to change."));
    const hd = $("div", "o-head");
    hd.append($("span", "o-who", a.who), $("span", "o-chip" + (a.ez ? " ez" : ""), a.ez ? "" : "Other tool"));
    a.tags.forEach((t) => hd.append($("span", "o-chip" + (t.startsWith("From their page") ? "" : " mine"), t)));
    wrap.append(hd);
    if (a.to) wrap.append($("p", "o-to", "Answers: “" + a.to + "”"));
    if (a.from) wrap.append($("p", "o-to", "Built from: " + a.from));
    const blk = $("div");
    blk.dataset.nk = a.k;
    blk.setAttribute("data-nk-open", "");
    const body = $("div", "o-ans" + (a.ez ? " ezb" : ""));
    let si = 0;
    sentences(a.t).forEach((p) => {
      const pe = $("p");
      p.forEach((sn, j) => {
        const sp = $("span", "o-s", sn);
        sp.dataset.k = a.k;
        sp.dataset.i = String(si++);
        sp.onclick = () => {
          if (window.HL && HL.selecting()) return;
          toggleMark(sp.dataset.k, +sp.dataset.i);
        };
        pe.append(sp);
        if (j < p.length - 1) pe.append(document.createTextNode(" "));
      });
      body.append(pe);
    });
    blk.append(body);
    if (a.url && /^https:\/\//.test(a.url)) {
      const sr = $("p", "o-src", "Source: ");
      const al = $("a", "", a.url);
      al.href = a.url;
      al.target = "_blank";
      al.rel = "noopener";
      sr.append(al);
      blk.append(sr);
    }
    blk.append($("p", "o-tip", "Tap a sentence to mark it; tap again to unmark."));
    wrap.append(blk);
  } else {
    wrap.append($("p", "o-ask", "Asked: how should these be combined? Say what goes first, what to cut, what to add."));
    wrap.append($("h3", "", "What you kept"));
    const likedW = r.words.filter((w) => NotesKit.LIKES[w.k]);
    const likedA = ansFor(r).filter((a) => NotesKit.LIKES[a.k]);
    const marked = [];
    ansFor(r).forEach((a) => {
      const set = MARKS[a.k];
      if (!set || !set.size) return;
      let i = 0;
      sentences(a.t).forEach((p) => p.forEach((sn) => {
        if (set.has(i)) marked.push({ s: sn, who: a.who });
        i++;
      }));
    });
    const sm = $("div", "o-sum");
    const list = (title, items) => {
      sm.append($("h4", "", title));
      if (!items.length) {
        sm.append($("p", "o-empty", "None yet."));
        return;
      }
      const ul = $("ul");
      items.forEach((t) => {
        const li = $("li");
        li.append(t);
        ul.append(li);
      });
      sm.append(ul);
    };
    list("Wordings you 👍 (" + likedW.length + ")", likedW.map((w) => w.t));
    list("Answers you 👍 (" + likedA.length + ")", likedA.map((a) => a.who + ": " + a.t.split(/\s+/).slice(0, 16).join(" ") + "…"));
    sm.append($("h4", "", "Sentences you marked (" + marked.length + ")"));
    if (!marked.length) sm.append($("p", "o-empty", "None yet. Tap sentences on the answer cards."));
    else marked.forEach((m) => {
      const q = $("blockquote", "", m.s);
      q.append($("small", "", m.who));
      sm.append(q);
    });
    wrap.append(sm);
    const ex = $("div", "o-sum");
    ex.append($("h4", "", "Extras that go with the answer (our 1 Dec draft, your picks of the style; on new cards there are none yet)"));
    const line = (draft.lines || {})[addKey()];
    const f = draft.fact && (draft.fact[addKey()] || (draft.fact.text && (draft.fact.add || ["nicotine"]).includes(addKey()) ? draft.fact : null));
    [["Line for " + A().it, line], ["A fact", f && f.text], ["Try this today", draft.test], ["Last line", draft.punch]].forEach((x) => {
      if (x[1]) {
        const q = $("blockquote", "", x[1]);
        q.append($("small", "", x[0]));
        ex.append(q);
      }
    });
    wrap.append(ex);
    const cn = $("div", "o-comb");
    cn.dataset.nk = "c-" + id;
    cn.setAttribute("data-nk-open", "");
    cn.setAttribute("data-nk-nolike", "");
    cn.append($("b", "", "Your note on how to combine"));
    wrap.append(cn);
  }
  b.append(wrap);
  NotesKit.scan(wrap);
  paintMarks2();
  return cs.length;
}, deckStep2 = function(id, dir) {
  const r = D.r2[id];
  if (!r) return false;
  const n = deckCards2(r).length;
  const cur = Math.min(deckAt(id), n - 1);
  if (dir > 0 && cur < n - 1 || dir < 0 && cur > 0) {
    S.deck[id] = cur + dir;
    save2();
    return true;
  }
  return false;
}, idx2 = function() {
  if (S.at === "cost" || S.tool === "cost") {
    S.at = "menu";
    S.tool = null;
  }
  let L = flow2();
  let i = L.indexOf(S.at);
  if (i < 0) {
    const base = S.at.split(":")[0];
    const t = toolOfScreen(base);
    if (t && t.id !== S.tool) {
      S.tool = t.id;
      L = flow2();
      i = L.indexOf(S.at);
    }
    if (i < 0) i = L.findIndex((k) => k.split(":")[0] === base);
    if (i < 0) i = 0;
    S.at = L[i];
  }
  return [L, i];
}, arrive2 = function(k) {
  if (k === "slip" && S.at !== "slip" && S.at !== "slipdone") S.slip = { when: "", where: "", voice: "" };
  S.at = k;
  if (["menu", "pick", "how", "why", "qamt", "qcost"].includes(k)) S.tool = null;
}, finishTool2 = function(id) {
  // A tool he finishes is "seen" (XP, the list's tick). It only counts as a step walked on the map when it was the next one
  // or came before it. One used early (Craving now before Start day 1, say) stays a step he still walks to, so the map never
  // skips it (his note, 21 Dec: "it skipped a step, since i had already used the craving now tool").
  // Start day 1 is a gate: it only counts once day 1 has started (js/23-swaps-gate.js). The hub's options (OPTS) are no
  // steps on the path, so they are never "early" and never hold the path up.
  if (id === "day1" && !S.start) return;
  Count.act("done:" + id);
  const first = TOOLS.find((t) => isLive(t) && !isOpt(t.id) && (!S.seen[t.id] || S.early && S.early[t.id]));
  const early = !isOpt(id) && !!first && first.id !== id && TOOLS.indexOf(toolById(id)) > TOOLS.indexOf(first);
  S.seen[id] = true;
  S.early = S.early || {};
  if (early) S.early[id] = true;
  else delete S.early[id];
}, go2 = function(step3) {
  if (Warrior.leave(S.at.split(":")[0], step3, () => go2(step3))) {
    if (step3 > 0) saveAhead2(step3);
    return;
  }
  const [L, i] = idx2();
  const sc = SCR[L[i].split(":")[0]];
  if (step3 > 0 && sc.onNext) sc.onNext();
  const j = i + step3;
  if (j >= L.length || sc.endsTool) {
    if (step3 > 0 && S.tool) finishTool2(S.tool);
    arrive2("menu");
  } else arrive2(L[Math.max(0, j)]);
  if (step3 > 0) commit2();
  else save2();
  draw2(true);
}, saveAhead2 = function(step3) {
  const keep = clone(S);
  try {
    const [L, i] = idx2();
    const sc = SCR[L[i].split(":")[0]];
    if (sc.onNext) sc.onNext();
    const j = i + step3;
    if (j >= L.length || step3 > 0 && sc.endsTool) {
      if (S.tool) finishTool2(S.tool);
      arrive2("menu");
    } else arrive2(L[Math.max(0, j)]);
    SAVED = clone(S);
    write();
  } finally {
    S = keep;
  }
}, closeDrawer2 = function() {
  rv.classList.remove("open");
  rvbar.setAttribute("aria-expanded", "false");
}, jump2 = function(k) {
  closeDrawer2();
  arrive2(k);
  save2();
  draw2(true);
}, step2 = function(dir) {
  if (performance.now() - shownAt < (window.__tapGuard ?? 450)) return;
  if (dir < 0) Count.back();
  const [L, i] = idx2();
  const [base, arg] = L[i].split(":");
  const sc = SCR[base];
  if (sc.inner && sc.inner(arg, dir)) draw2(true);
  else go2(dir);
}, spanLabel2 = function(L) {
  if (!S.tool) return "";
  const t = toolSpan2(L);
  return "Screen " + (t.at + 1) + (S.tool === "beliefs" ? "" : " of " + t.n) + " · ";
}, toolSpan2 = function(L) {
  if (S.tool === "checkin") return { n: 1, at: 0 };
  const m = L.indexOf("menu");
  return { n: L.length - m - 1, at: L.indexOf(S.at) - m - 1 };
}, ensureProds2 = function() {
  const ps = A().prods || [];
  if (!S.prods.length && ps.length) S.prods = S.add === "nicotine" ? ["cigarettes", "vape"] : [ps[0].id];
}, mwCap2 = function(dis) {
  return dis ? "Finish this, then tap the world" : "Tap the world to go on";
}, miniWorld2 = function(dis, go = () => step2(1), id = "next") {
  // The world the menu shows (MZV.v5, js/46-map-zoom-r9.js), drawn small and still. This tool already counts as
  // done in it, so the hero stands at this step and walks on toward the next one.
  const b = $("button", "mw");
  b.type = "button";
  b.setAttribute("data-testid", id);
  b.disabled = dis;
  // Only a picture: the world's own step buttons inside it are hidden from screen readers and from Tab.
  const v = $("div", "mw-view mz-v5");
  v.inert = true;
  v.setAttribute("aria-hidden", "true");
  const host = $("div", "mz-host");
  v.append(host);
  const cap = $("span", "mw-cap", mwCap2(dis));
  b.append(v, cap);
  b.setAttribute("aria-label", cap.textContent);
  b.onclick = go;
  const groups = GROUPS.map((g) => ({ name: g.name.replace(" (optional)", ""), tools: g.tools.map((t) => ({ row: null, id: t.id, name: t.name, line: t.line || "", live: isLive(t), done: !!S.seen[t.id] && !(S.early && S.early[t.id]) || t.id === S.tool && (t.id !== "day1" || !!S.start) })) }));
  const all = groups.reduce((a, g) => a.concat(g.tools), []);
  const start = groups[0].tools.filter((t) => t.live).slice(0, 2);
  const paint = () => {
    if (!host.isConnected || !start.length) return;
    const V = window.MZV && window.MZV.v5;
    if (!V) {
      setTimeout(paint, 80);
      return;
    }
    // As tall as the room left under the screen allows (44 to 190px; at 44 only its button shows), so the screen still fits the phone.
    const scr = b.closest(".scr");
    const pad = scr ? parseFloat(getComputedStyle(scr).paddingBottom) || 0 : 0;
    const room = innerHeight - (b.getBoundingClientRect().top + scrollY) - pad - 4;
    b.style.height = "";
    const h = Math.round(Math.max(44, Math.min(190, room)));
    b.style.height = h + "px";
    // Drawn at 1/0.6 the size and shrunk, taller than the box and lifted, so the camp sits above the words.
    const k = 0.6, w = v.clientWidth || 358;
    Object.assign(host.style, { right: "auto", bottom: "auto", top: -Math.round(h * 0.48) + "px", width: Math.round(w / k) + "px", height: Math.round(h * 1.5 / k) + "px", transform: "scale(" + k + ")", transformOrigin: "0 0" });
    const lvl = Warrior.level ? Warrior.level() : 1;
    const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    V.render(host, { groups, tools: all, start, stage: start.every((t) => t.done) ? 2 : 1, reveal: false, still: true, from: S.tool, next: all.find((t) => t.live && !t.done) || null, nextPlace: (groups[1] || {}).name || "", hero: heroSvg2(lvl, "w-"), lvl, RM, open: () => {}, later: (fn, ms) => setTimeout(fn, ms), setHero: () => {} });
    host.querySelectorAll("button").forEach((x) => { x.tabIndex = -1; });
  };
  requestAnimationFrame(paint);
  // A phone turned or a browser bar shown changes the room: size it again (the listener leaves with the screen).
  let rz = 0;
  const onRz = () => {
    if (!host.isConnected) return removeEventListener("resize", onRz);
    cancelAnimationFrame(rz);
    rz = requestAnimationFrame(paint);
  };
  addEventListener("resize", onRz);
  // The words above can grow on the same screen (a longer title on another tab): size it again then too.
  if (typeof ResizeObserver === "function") {
    const ro = new ResizeObserver(() => (host.isConnected ? onRz() : ro.disconnect()));
    requestAnimationFrame(() => {
      const scr = b.closest(".scr"), foot = b.closest(".foot");
      if (scr) [...scr.children].filter((c) => c !== foot && !c.contains(b)).forEach((c) => ro.observe(c));
    });
  }
  return b;
}, draw2 = function(scroll) {
  const [L, i] = idx2();
  const [base, arg] = L[i].split(":");
  const sc = SCR[base];
  if (L[i] !== shownKey) {
    shownKey = L[i];
    shownAt = performance.now();
    Count.screen(L[i], S.tool, S.add);
    // The feedback flag (public/feedback.js) shows "Give feedback" when a new tool opens.
    if (window.Feedback) Feedback.tool(S.tool);
    else window.__feedbackTool = S.tool || null;
  }
  if (base !== "pick" && base !== "how") ensureProds2();
  const FOC = "button,input,textarea,select,summary,[tabindex]";
  const ae = document.activeElement;
  const hadFocus = app.contains(ae);
  const sameScreen = L[i] === lastDrawn;
  const fi = hadFocus ? [...app.querySelectorAll(FOC)].indexOf(ae) : -1;
  lastDrawn = L[i];
  app.replaceChildren();
  const h = $("div", "ahead");
  const row = $("div", "arow");
  const bk = $("button", "back", "←");
  bk.type = "button";
  bk.setAttribute("data-testid", "back");
  bk.setAttribute("aria-label", "Back");
  bk.disabled = i === 0;
  bk.onclick = () => step2(-1);
  const br = $("span", "brand");
  br.append(document.createTextNode("10K Days Club · "), $("b", "", S.add ? "Quit " + A().it : "Quit"));
  row.append(bk, br);
  if (typeof journalBtn2 === "function") {
    const jb = journalBtn2();
    if (jb) row.append(jb);
  }
  h.append(row);
  const st = toolSpan2(L);
  if (S.tool && st.n > 0) {
    const bars = $("div", "phases");
    bars.style.gridTemplateColumns = "repeat(" + st.n + ",minmax(0,1fr))";
    for (let k = 0; k < st.n; k++) bars.append($("span", k < st.at ? "done" : k === st.at ? "on" : ""));
    h.append(bars);
    const pn = $("div", "phname");
    const mb = $("button", "crumb", "Menu");
    mb.type = "button";
    mb.onclick = () => jump2("menu");
    pn.append(mb, document.createTextNode(" › "), $("b", "", toolById(S.tool).name));
    h.append(pn);
  }
  app.append(h);
  const body = $("div", "scr");
  app.append(body);
  sc.render(body, arg);
  if (!sc.noNext) {
    const f = $("div", "foot");
    const gb = $("button", "ghost", sc.backLabel ? sc.backLabel(arg) : "Back");
    gb.type = "button";
    gb.setAttribute("data-testid", "back");
    gb.disabled = i === 0;
    gb.onclick = () => step2(-1);
    const lastOne = !!S.tool && i === L.length - 1 && (sc.last ? sc.last() : !sc.inner);
    const nb = $("button", "btn", sc.next ? sc.next(arg) : "Next");
    nb.type = "button";
    nb.setAttribute("data-testid", "next");
    nb.disabled = sc.ok ? !sc.ok(arg) : false;
    nb.onclick = () => step2(1);
    // A tool's last screen has no buttons at the bottom: a small picture of the world, and a tap on it goes on
    // (his note, 21 Dec: "I would rather see the world ... they can move on through clicking on the world").
    if (lastOne) {
      f.classList.add("mw-foot");
      f.append(miniWorld2(nb.disabled));
    } else f.append(gb, nb);
    // A tool that walks through parts on one screen can be left at any part, empty or not: the world sits under Back and Next.
    if (S.tool && !lastOne && sc.canLeave) {
      f.append(miniWorld2(false, () => {
        if (performance.now() - shownAt >= (window.__tapGuard ?? 450)) go2(1);
      }, "leave"));
    }
    body.append(f);
  }
  Warrior.mount({ app, head: h, body, base, adds: Object.keys(ADD), jump: jump2, restart: () => restart2(), state: () => ({ add: S.add, prods: S.prods, a: A(), seen: Object.keys(S.seen || {}).filter((k) => S.seen[k]), live: TOOLS.filter((t) => t.keys).map((t) => t.id), open: TOOLS.filter(isLive).length }), next: () => {
    const [L2, i2] = idx2();
    return (L2[i2 + 1] || "menu").split(":")[0];
  }, prev: () => {
    const [L2, i2] = idx2();
    return (L2[i2 - 1] || "pick").split(":")[0];
  } });
  review2(base, arg, L, i);
  if (window.Decide) Decide.top();
  if (window.HL) {
    HL.paint();
    HL.panel();
  }
  if (hadFocus && !app.contains(document.activeElement)) {
    const all = [...app.querySelectorAll(FOC)];
    const h2 = body.querySelector("h2");
    if (sameScreen && fi >= 0 && all[fi]) all[fi].focus({ preventScroll: true });
    else if (h2) {
      h2.tabIndex = -1;
      h2.focus({ preventScroll: true });
    } else if (all.length) all[0].focus({ preventScroll: true });
  }
  if (scroll) {
    const top = document.getElementById("dev").getBoundingClientRect().top;
    if (top < 0 || top > innerHeight * 0.6) window.scrollTo({ top: window.scrollY + top - 8 });
  }
}, nkPanel2 = function(key) {
  if (!NKP[key]) {
    const w = $("div");
    const d = $("div");
    d.dataset.nk = key;
    d.setAttribute("data-nk-open", "");
    w.append(d);
    NotesKit.scan(w);
    NKP[key] = w;
  }
  return NKP[key];
}, review2 = function(base, arg, L, i) {
  const key = arg ? base + ":" + arg : base;
  const R = D.review[key] || D.review[base] || {};
  const sc = SCR[base];
  const title = sc.title(arg);
  rvbar.replaceChildren();
  const sp = $("span");
  sp.append($("b", "", title), document.createTextNode(spanLabel2(L) + "what I changed, 👍, your note"));
  rvbar.append(sp, $("i", "", rv.classList.contains("open") ? "Close ▾" : "Open ▴"));
  rvin.replaceChildren();
  if (window.LookHere) LookHere(base);
  const hd = $("div", "rvh");
  hd.append($("span", "", spanLabel2(L) + PH[phaseOf(base)].name));
  const nx = $("button", "", "Next screen →");
  nx.type = "button";
  nx.onclick = () => {
    closeDrawer2();
    if (Warrior.hurry()) return;
    go2(1);
  };
  hd.append(nx);
  rvin.append(hd);
  rvin.append($("h2", "", R.name || title));
  const dbox = window.Decide ? Decide.box(L[i]) : null;
  if (R.ask && !dbox) rvin.append($("p", "ask", R.ask));
  if (dbox) rvin.append(dbox);
  const nt = $("h3", "rvsub", "Your note on this screen");
  rvin.append(nt, nkPanel2(nkKey(key)));
  const firstAns = L.find((k) => k.startsWith("ans:") && k !== "ans:own");
  const repeat = base === "ans" && arg !== "own" && "ans:" + arg !== firstAns || base === "oans" && L.find((k) => k.startsWith("oans:")) !== key;
  if (repeat) rvin.append($("p", "small", "Same screen design as the first belief."));
  const chg = (repeat ? R.own || [] : R.changed || []).concat(base === "ans" && arg !== "own" ? ansChanged2(arg) : []);
  if (chg.length) {
    const dt = $("details", "chgd");
    dt.append($("summary", "", "What I changed from your notes (" + chg.length + ")"));
    rvin.append(dt);
    const ul = $("ul", "chg");
    chg.forEach((c) => {
      const li = $("li");
      if (c.you) {
        li.append($("q", "", c.you));
        li.append($("small", "", c.where || ""));
      }
      const p = $("p");
      p.append($("b", "", c.you ? "What I did: " : "Mine: "), document.createTextNode(c.did));
      li.append(p);
      ul.append(li);
    });
    dt.append(ul);
  }
  const ropts = (R.opts || []).filter((x) => !dbox || !/^(\d+\.|A \(my pick\):|B:|C:|Needs your yes:)$/.test(x[0])).filter((x) => x[0] !== "Needs your yes:");
  if (ropts.length) {
    const o = $("div", "opts");
    ropts.forEach((x) => {
      const d = $("div");
      d.append($("b", "", x[0] + " "), document.createTextNode(x[1]));
      o.append(d);
    });
    rvin.append(o);
  }
  if (!dbox && base === "ans" && arg !== "own" && !card(arg).new) extrasForAnswer2(arg);
  if (base === "ans" && arg !== "own") shareFor2(arg);
  if (!dbox && base === "oans") extrasForOther2(arg);
  if (base === "why" && !dbox) whyDrawer2();
  const map = $("div", "map");
  map.append($("h3", "", "Jump to a screen"));
  const FL = fullList2();
  PH.forEach((p) => {
    const row = $("div", "ph");
    FL.forEach((k) => {
      const b0 = k.split(":")[0];
      if (!p.keys.includes(b0) || phaseOf(b0) !== PH.indexOf(p)) return;
      const bt = $("button", k === L[i] ? "on" : "", shortName2(k));
      bt.type = "button";
      bt.dataset.k = nkKey(k);
      bt.onclick = () => jump2(k);
      row.append(bt);
    });
    if (row.childNodes.length) {
      map.append($("h3", "", p.name), row);
    }
  });
  rvin.append(map);
  paintMap2();
  const wh = $("div", "map");
  wh.append($("h3", "", "Your note on the whole flow"));
  wh.append(nkPanel2("whole"));
  rvin.append(wh);
  const rs = null;
}, paintMap2 = function() {
  rvin.querySelectorAll(".map .ph button[data-k]").forEach((b) => b.classList.toggle("has", NotesKit.has(b.dataset.k)));
}, shortName2 = function(k) {
  const [b, a] = k.split(":");
  if (b === "ans") return a === "own" ? "Own words" : card(a).y;
  if (b === "oans") return short(ob(a).says, 22);
  if (b === "g") return (GSCR.find((g) => g.id === a) || {}).name || "Helps me";
  if (b === "og") return (V3.ogroups.find((g) => g.id === a) || {}).name || "Beliefs";
  return (D.review[b] || {}).short || b;
}, ansChanged2 = function(id) {
  const c = card(id);
  return c.reviewNote ? [{ did: c.reviewNote }] : [];
}, shareFor2 = function(id) {
  const c = card(id);
  if (!c.share) return;
  const box = $("div", "rvx");
  box.append($("p", "small", (c.new ? "New card. " : "") + "How often quitters named " + (c.rword ? "'" + c.rword + "'" : "this") + ", out of all reasons they gave:"));
  const lw = $("div", "lines7");
  D.addOrder.forEach((k) => {
    if (c.share[k] == null) return;
    const d = $("div");
    d.append($("b", "", ADD[k].tile));
    d.append($("span", (c.hide || []).includes(k) ? "off" : "", c.share[k] + " in 100" + ((c.top || []).includes(k) ? " · top 3" : "") + ((c.hide || []).includes(k) ? " · hidden" : "")));
    lw.append(d);
  });
  box.append(lw, $("p", "small", D.poolMeta.basis));
  rvin.append(box);
}, extrasForAnswer2 = function(id) {
  const c = card(id);
  const box = $("div", "rvx");
  const lb = $("button", "", "Lines for all 7 addictions");
  lb.type = "button";
  const lw = $("div", "lines7");
  lw.hidden = true;
  D.addOrder.forEach((k) => {
    const d = $("div");
    d.append($("b", "", ADD[k].tile));
    const t = c.lines[k];
    d.append(t ? $("span", "", t) : $("span", "off", (c.hide || []).includes(k) ? "Card hidden for " + ADD[k].tile.toLowerCase() : "No line"));
    lw.append(d);
  });
  lb.onclick = () => {
    lw.hidden = !lw.hidden;
  };
  box.append(lb, lw);
  const vb = $("button", "", "The versions it was built from");
  vb.type = "button";
  const vw = $("div", "rvx");
  vw.hidden = true;
  (D.versions[id] || []).forEach((v) => {
    const d = $("div", "ver");
    d.append($("b", "", v.who + (v.pick ? " · you picked this" : "")), $("p", "", v.t));
    vw.append(d);
  });
  vb.onclick = () => {
    vw.hidden = !vw.hidden;
  };
  box.append(vb, vw);
  rvin.append(box);
}, extrasForOther2 = function(id) {
  const o = ob(id);
  const box = $("div", "rvx");
  const lb = $("button", "", "Lines for all 7 addictions");
  lb.type = "button";
  const lw = $("div", "lines7");
  lw.hidden = true;
  D.addOrder.forEach((k) => {
    const d = $("div");
    d.append($("b", "", ADD[k].tile));
    const t = (o.lines || {})[k];
    d.append(t ? $("span", "", t) : $("span", "off", "No line"));
    lw.append(d);
  });
  lb.onclick = () => {
    lw.hidden = !lw.hidden;
  };
  box.append(lb, lw);
  if (o.built_from && o.built_from.length) {
    const vb = $("button", "", "What it was built from");
    vb.type = "button";
    const vw = $("div", "rvx");
    vw.hidden = true;
    o.built_from.forEach((v) => {
      const d = $("div", "ver");
      d.append($("b", "", v.who), $("p", "", v.short || ""));
      vw.append(d);
    });
    vb.onclick = () => {
      vw.hidden = !vw.hidden;
    };
    box.append(vb, vw);
  }
  rvin.append(box);
}, restart2 = function() {
  const v = S.view;
  S = clone(DEF);
  S.view = v;
  S.tl = clone(D.timeline);
  S.why = {};
  S.whyOwn = "";
  S.pf = { often: null, mins: null };
  Warrior.reset();
  commit2();
  closeDrawer2();
  draw2();
  window.scrollTo({ top: 0 });
}, setView2 = function(v) {
  S.view = v;
  save2();
  dev.className = "dev " + v;
  document.querySelectorAll("#seg button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
  draw2();
}, whyLabels2 = function() {
  const ps = whyPicked(), shown = {};
  whyDraft().forEach((o) => {
    shown[o[0]] = o[1];
  });
  const top = whyTop();
  return whyPool().filter((o) => ps.includes(o[0])).sort((x, y) => (y[0] === top) - (x[0] === top)).map((o) => shown[o[0]] || o[1]);
}, reasonsBox2 = function(title) {
  const ls = whyLabels2();
  const own = S.whyOwn.trim();
  if (!ls.length && !own) return null;
  const bx = $("div", "box soft why-back");
  bx.append($("small", "small", title || "Why you're quitting"));
  if (own) bx.append($("p", "why-own", "“" + own + "”"));
  if (ls.length) {
    const c = $("div", "chips");
    ls.forEach((l) => c.append($("span", "chip on", l)));
    bx.append(c);
  }
  return bx;
}, pfHours2 = function() {
  const o = PF_OFTEN.find((x) => x.id === S.pf.often), m = PF_MINS.find((x) => x.id === S.pf.mins);
  return o && m ? r1(o.perDay * m.m / 60 * 100) / 100 : null;
}, amountRender2 = function(b) {
  if (S.add !== "porn") return baseAmount(b);
  b.append($("h2", "", "How often do you watch porn?"), $("p", "lead", "A rough guess is fine. You can change it later."));
  b.append(chips2(PF_OFTEN, S.pf.often, (v) => {
    S.pf.often = v;
    const h2 = pfHours2();
    if (h2 != null) S.hours = h2;
    save2();
    draw2();
  }));
  b.append($("h3", "", "How long, each time?"));
  b.append(chips2(PF_MINS, S.pf.mins, (v) => {
    S.pf.mins = v;
    const h2 = pfHours2();
    if (h2 != null) S.hours = h2;
    save2();
    draw2();
  }));
  const h = pfHours2();
  if (h != null) b.append($("p", "kick sum", "About " + r1(h * 7) + " hours a week"));
}, costRender2 = function(b) {
  baseCost(b);
  const r = reasonsBox2("You said you're quitting for this");
  if (r) {
    const big = b.querySelector(".big");
    if (big && big.nextSibling) b.insertBefore(r, big.nextSibling);
    else b.append(r);
  }
}, whyDrawer2 = function() {
  const SRC = WHY.srcName;
  const wrap = $("div", "why-pool");
  wrap.append($("h3", "", "All reason options"));
  wrap.append($("p", "small", ""));
  const one = (add, box) => {
    whyPool(add).forEach((o) => {
      const d = $("div", "why-opt");
      d.dataset.nk = "why-" + add + "-" + o[0];
      const t = $("div", "wt");
      t.append(document.createTextNode((o[3] ? "★ " : "") + o[1]));
      const tag = $("span", "o-chip" + (o[2] === "" ? "" : " ez"), SRC[o[2]] || o[2]);
      t.append(" ", tag);
      d.append(t);
      box.append(d);
    });
  };
  const cur = $("div");
  cur.append($("h4", "", A().tile));
  one(S.add, cur);
  wrap.append(cur);
  Object.keys(WHY.pools).filter((k) => k !== S.add && ADD[k]).forEach((k) => {
    const det = $("details");
    det.append($("summary", "", ADD[k].tile + " (" + whyPool(k).length + ")"));
    one(k, det);
    wrap.append(det);
  });
  rvin.append(wrap);
  NotesKit.scan(wrap);
}, heroSvg2 = function(L, p) {
  p = p || "";
  const O2 = "var(--accent)", G = L >= 5 ? "#ffc94d" : O2;
  let s = '<g class="' + p + 'bob">';
  if (L >= 5) s += '<circle class="' + p + 'halo" cx="27" cy="33" r="31" fill="#ffc94d" stroke="none" opacity=".13"/>';
  if (L >= 3) s += '<path class="' + p + 'cape" d="M21 25C11 28 ' + (L >= 4 ? "5 44 6 59l6-4 5 4 2-8" : "7 42 9 56l10-5") + ' 3-24z" fill="' + G + '" stroke="' + G + '" opacity=".88"/>';
  const leg = (c, x) => '<g class="' + p + "leg " + p + c + '"><path d="M' + x + ' 44v15h5"/>' + (L >= 2 ? '<path d="M' + x + ' 55.5v3.5h5" stroke-width="4.4"/>' : "") + (L >= 4 ? '<path d="M' + (x - 2.2) + ' 50.5h4.4" stroke="' + G + '" stroke-width="2.8"/>' : "") + "</g>";
  s += leg("lA", 24) + leg("lB", 31);
  s += '<rect x="19" y="24" width="16" height="21" rx="5" fill="var(--app)"/><path d="M19.5 38h15" stroke="' + G + '"/>';
  if (L >= 3) s += '<path d="M23.5 29l3.5 3.5 3.5-3.5" stroke="' + G + '"/>';
  if (L >= 2) s += '<path d="M17 29.5c-.4-5 3.6-7 8-6v6z" fill="var(--card)"/><path d="M37 29.5c.4-5-3.6-7-8-6v6z" fill="var(--card)"/>';
  if (L < 3) s += '<circle cx="17" cy="35" r="8" fill="var(--card)"/>' + (L >= 2 ? '<circle cx="17" cy="35" r="5.4" stroke-width="1.4"/>' : "") + '<circle cx="17" cy="35" r="3" fill="' + O2 + '" stroke="' + O2 + '"/>';
  else s += '<path d="M8.5 27h17v9c0 6.5-4.2 10.5-8.5 12.5C12.7 46.5 8.5 42.5 8.5 36z" fill="var(--card)"' + (L >= 5 ? ' stroke="#ffc94d"' : "") + '/><path d="M13 32.5l4 4 4-4" stroke="' + G + '"/>' + (L >= 4 ? '<path d="M13 38l4 4 4-4" stroke="' + G + '"/>' : "");
  s += '<circle cx="27" cy="14" r="8" fill="var(--app)"/><path d="M18.6 14a8.4 8.4 0 0 1 16.8 0z" fill="' + G + '" stroke="' + G + '"/>';
  if (L >= 3) s += '<path d="M35.4 14h2.6M19.6 14.5v4.5q.2 2.5 3.2 2.7" stroke="' + G + '"/>';
  if (L >= 5) s += '<path class="' + p + 'glow" d="M19.5 7l1.5-5.5 3.5 3.8L27 0l2.5 5.3 3.5-3.8L34.5 7" stroke="#ffc94d" fill="none"/><path d="M18 11c-6-1-9-5-9-9 4 1 7 3 9 6M36 11c6-1 9-5 9-9-4 1-7 3-9 6" stroke="#ffc94d" fill="var(--app)" stroke-width="1.8"/>';
  else if (L >= 4) s += '<path class="' + p + 'plume" d="M34 8C31-2 17-2 14 9" stroke="' + O2 + '" stroke-width="4.2"/>';
  else s += '<path class="' + p + 'plume" d="M27 5.5c-1-4-8-4-10 1" stroke="' + O2 + '"/>';
  s += '<circle class="' + p + 'eye" cx="31" cy="17.6" r="1.2" fill="currentColor" stroke="none"/>';
  s += '<g class="' + p + 'arm"><path d="M33 28l7 7"/>';
  if (L >= 4) s += "<path" + (L >= 5 ? ' class="' + p + 'glow"' : "") + ' d="M40 35l11.5-28" stroke-width="5.2"' + (L >= 5 ? ' stroke="#ffc94d"' : "") + '/><path d="M41.5 31.4l8.6-21" stroke="' + (L >= 5 ? "#fff1bf" : "var(--app)") + '" stroke-width="1.3"/><path d="M36.3 29.8l9.4 3.8" stroke="' + G + '" stroke-width="3.4"/><circle cx="40" cy="35" r="2.3" fill="' + G + '" stroke="' + G + '"/>' + (L >= 5 ? '<path class="' + p + 'flame" d="M51.5 8.5c-4.500-2.500-4-8 0-11.500 0 3.500 4.500 4.500 3.500 8.500-.5 2-1.700 3-3.500 3z" fill="#fff1bf" stroke="#ffc94d" stroke-width="1.4"/>' : "");
  else if (L >= 2) s += '<path d="M40 35l10.5-26" stroke-width="3.2"/><path d="M37 29.8l8.4 3.4" stroke="' + O2 + '" stroke-width="3.2"/>';
  else s += '<path d="M40 35l9-22" stroke-width="2.8"/><path d="M38 30.2l6.4 2.6" stroke="' + O2 + '" stroke-width="3"/>';
  s += "</g>";
  if (L >= 5) s += [[4, 12], [50, 24], [8, 60], [48, 52]].map((q, i) => '<path class="' + p + 'spark" style="animation-delay:-' + i * 0.3 + 's" d="M' + q[0] + " " + (q[1] - 2.5) + "v5M" + (q[0] - 2.5) + " " + q[1] + 'h5" stroke="#ffc94d" stroke-width="1.5"/>').join("");
  return '<svg viewBox="0 0 56 68" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + s + "</g></svg>";
}, ratingChip2 = function(n) {
  const w = $("div", "b7-rate");
  w.setAttribute("aria-label", "You said " + n + " of 5: " + SCALE7[n - 1]);
  const bars = $("span", "b7-bars");
  for (let i = 1; i <= 5; i++) bars.append($("i", i <= n ? "on" : ""));
  w.append($("small", "", "You said"), bars, $("b", "", SCALE7[n - 1]));
  return w;
}, bookParts2 = function() {
  const ch = [];
  groupsFor().forEach((g) => {
    const items = cardsFor().filter((c) => c.group === g.id && believes(S.rate[c.id]) && !c.new).map((c) => ({ id: c.id, q: cardLabel2(c), n: S.rate[c.id], text: addKey() === "nicotine" && B7.texts[c.id] || coreOf(c) }));
    if (items.length) ch.push({ name: g.name, items });
  });
  ogFor().forEach((g) => {
    const items = g.ids.filter((id) => believes(S.orate[id])).map((id) => {
      const o = ob(id);
      return { id, q: o.says, n: S.orate[id], text: addKey() === "nicotine" && B7.texts[id] || (window.Decide && Decide.ans(id) || o.core) };
    });
    if (items.length) ch.push({ name: g.name, items });
  });
  const unsure = cardsFor().filter((c) => S.rate[c.id] === 3 && !c.new && coreOf(c).length).map((c) => ({ id: c.id, q: cardLabel2(c), n: 3, text: addKey() === "nicotine" && B7.texts[c.id] || coreOf(c) })).concat(obFor().filter((o) => S.orate[o.id] === 3).map((o) => ({ id: o.id, q: o.says, n: 3, text: addKey() === "nicotine" && B7.texts[o.id] || (window.Decide && Decide.ans(o.id) || o.core) })));
  if (unsure.length) ch.push({ name: "The ones you're not sure about", items: unsure, unsure: true });
  if (S.useOwn && S.own.trim()) ch.push({ name: "In your own words", items: [{ id: "own", q: "“" + S.own.trim() + "”", n: 0, text: D.ownAnswer.core }] });
  return ch;
}, bookStats2 = function(ch) {
  const beliefs = ch.reduce((s, c) => s + (c.unsure ? 0 : c.items.length), 0);
  const words = ch.reduce((s, c) => s + c.items.reduce((t, it) => t + asParas(it.text).join(" ").split(/\s+/).length, 0), 0);
  return { chapters: ch.length, beliefs, min: Math.max(1, Math.round(words / 200)) };
}, journalReady2 = function() {
  return S.at === "bgot" || S.seen && S.seen.beliefs || S.bookReady;
}, journalBtn2 = function() {
  if (!journalReady2()) return null;
  const b = $("button", "b7-jbtn" + (S.bookOpened ? "" : " glow"));
  b.type = "button";
  b.setAttribute("data-testid", "journal");
  b.append($("span", "b7-jico", "📖"), $("span", "", "Journal"));
  b.setAttribute("aria-label", "Open your journal");
  b.onclick = () => openJournal2();
  return b;
}, openJournal2 = function() {
  S.bookOpened = true;
  save2();
  devTop();
  const fr = document.querySelector("#dev .frame");
  if (!fr) return;
  if (jov) jov.remove();
  jov = $("div", "b7-jov");
  jov.setAttribute("role", "dialog");
  jov.setAttribute("aria-label", "Your journal");
  jov.setAttribute("data-testid", "popup");
  const hd = $("div", "b7-jhd");
  const x = $("button", "back", "←");
  x.type = "button";
  x.setAttribute("aria-label", "Close the journal");
  x.setAttribute("data-testid", "popup-close");
  x.onclick = closeJournal2;
  hd.append(x, $("b", "", "Your journal"));
  jov.append(hd);
  const body = $("div", "b7-jbody");
  jov.append(body);
  renderBook2(body);
  const bar = fr.querySelector(".bar");
  jov.style.top = (bar && bar.offsetParent ? bar.offsetHeight : 0) + "px";
  fr.append(jov);
  body.scrollTop = 0;
  x.focus({ preventScroll: true });
  const jb = document.querySelector(".b7-jbtn");
  if (jb) jb.classList.remove("glow");
  if (window.HL) HL.paint();
}, closeJournal2 = function() {
  if (jov) {
    jov.remove();
    jov = null;
  }
  devTop();
  const jb = document.querySelector(".b7-jbtn");
  if (jb) jb.focus({ preventScroll: true });
}, renderBook2 = function(body) {
  const ch = bookParts2();
  const st = bookStats2(ch);
  const no = noList2().filter((x) => x.n <= 2);
  const cover = $("div", "b7-cover");
  cover.append($("p", "kick", "Beliefs"), $("h2", "", "What " + A().it + " really gives you"));
  if (st.beliefs) cover.append($("p", "b7-meta", plural(st.chapters, "chapter") + ", " + plural(st.beliefs, "belief") + " covered, about " + plural(st.min, "minute")));
  else cover.append($("p", "b7-meta", "You didn't agree with any of the beliefs."));
  body.append(cover);
  if (ch.length + (no.length ? 1 : 0) > 1) {
    const toc = $("ol", "b7-toc");
    ch.forEach((c, i) => {
      const li = $("li");
      const a = $("button", "", c.name);
      a.type = "button";
      a.onclick = () => {
        const t = body.querySelector("#b7c" + i);
        if (t) body.scrollTop = t.offsetTop - body.offsetTop - 8;
      };
      li.append(a);
      toc.append(li);
    });
    if (no.length) {
      const li = $("li");
      const a = $("button", "", "The ones you don't believe");
      a.type = "button";
      a.onclick = () => {
        const t = body.querySelector("#b7no");
        if (t) body.scrollTop = t.offsetTop - body.offsetTop - 8;
      };
      li.append(a);
      toc.append(li);
    }
    body.append(toc);
  }
  const seenP = /* @__PURE__ */ new Set();
  ch.forEach((c, i) => {
    const sec = $("section", "b7-ch");
    sec.id = "b7c" + i;
    sec.append($("p", "b7-chn", "Chapter " + (i + 1)), $("h3", "b7-cht", c.name));
    c.items.forEach((it) => {
      const a = $("article", "b7-ans");
      a.append($("h4", "", it.q));
      if (it.n) a.append(ratingChip2(it.n));
      asParas(it.text).forEach((p) => {
        const s1 = p.trim().split(/(?<=[.?!])\s/)[0];
        const k = s1.length >= 25 ? s1 : p.trim().slice(0, 60);
        if (seenP.has(k)) return;
        seenP.add(k);
        a.append($("p", "", p));
      });
      sec.append(a);
    });
    body.append(sec);
  });
  if (no.length) {
    const sec = $("section", "b7-ch b7-no");
    sec.id = "b7no";
    sec.append($("p", "b7-chn", "Last"), $("h3", "b7-cht", "The ones you don't believe"), $("p", "lead", "You rated these 1 or 2. You're right about them."));
    no.forEach((x) => {
      const a = $("article", "b7-ans b7-short");
      a.append($("h4", "", x.q), ratingChip2(x.n));
      asParas(x.t).forEach((p) => a.append($("p", "", p)));
      sec.append(a);
    });
    body.append(sec);
  }
  const f = $("div", "b7-end");
  const nx = $("button", "btn", "Back to the map");
  nx.type = "button";
  nx.onclick = () => {
    closeJournal2();
    if (S.tool === "beliefs") S.seen.beliefs = true;
    if (window.__qfGoPlace) window.__qfGoPlace("beliefs");
    if (S.at !== "menu") jump2("menu");
    else draw2();
  };
  f.append(nx);
  body.append(f);
}, waiting72 = function(parent) {
  const Q = D.v6 && D.v6.later;
  if (!Q) return;
  const ak = addKey();
  const opts = Q.options.filter((o) => o.fits === "all" || o.fits.split(/,\s*/).includes(ak));
  const box = $("div", "box soft wait");
  box.append($("h3", "", Q.question), $("p", "small", "Pick any that fit."));
  S.waits = S.waits || [];
  const row = $("div", "b7-chips");
  const paint = () => {
    row.replaceChildren();
    opts.forEach((o) => {
      const c = $("button", "ak-chip", o.text);
      c.type = "button";
      c.setAttribute("aria-pressed", String(S.waits.includes(o.text)));
      c.onclick = () => {
        S.waits = S.waits.includes(o.text) ? S.waits.filter((x) => x !== o.text) : S.waits.concat(o.text);
        save2();
        paint();
      };
      row.append(c);
    });
  };
  paint();
  box.append(row);
  parent.append(box);
}, mini2 = function(head3, rows, extra) {
  const s = $("div", "oq-mini");
  if (head3) s.append($("p", "oq-mk", head3));
  rows.forEach((r) => {
    const w = $("div", "oq-row");
    w.append($("p", "", r));
    const n = $("div", "oq-nums");
    for (let i = 1; i <= 5; i++) n.append($("span", "", String(i)));
    w.append(n);
    s.append(w);
  });
  if (extra) s.append(extra);
  return s;
}, cardLabel2 = function(c) {
  const o = LABEL7[c.id];
  return o && (o[addKey()] || o.all) || xWord2() + xHelps() + c.y;
}, snapData2 = function() {
  const pre = new RegExp("^" + xWord2() + xHelps(), "i");
  const out = [];
  groupsFor().forEach((g, gi) => {
    cardsFor().filter((c) => c.group === g.id && S.rate[c.id]).forEach((c) => out.push({ q: cardLabel2(c), s: cardLabel2(c).replace(pre, ""), n: S.rate[c.id], g: g.name, gi }));
    extrasFor(g.id).filter((id) => S.orate[id]).forEach((id) => out.push({ q: ob(id).says, s: SHORT8[id] || ob(id).says, n: S.orate[id], g: g.name, gi }));
  });
  const base = groupsFor().length;
  ogFor().forEach((g, i) => g.ids.filter((id) => S.orate[id]).forEach((id) => {
    const s = ob(id).says;
    out.push({ q: s, s: s.split(/(?<=[.!?…])\s/)[0].replace(/[.…]$/, ""), n: S.orate[id], g: g.name, gi: base + i });
  }));
  S.own8.filter((it) => it.n).forEach((it) => out.push({ q: it.t, s: it.t, n: it.n, g: "In your own words", gi: base + ogFor().length }));
  return out;
}, snapshot82 = function(kind) {
  const d = snapData2();
  const box = $("section", "s8-snap s8v-" + kind);
  box.setAttribute("data-testid", "snap-" + kind);
  const hi = d.filter((x) => x.n >= 4), mid = d.filter((x) => x.n === 3), lo = d.filter((x) => x.n <= 2);
  box.append($("p", "s8-k", "Your answers at a glance"));
  if (!d.length) {
    box.append($("p", "s8-sub", "You haven't rated any beliefs yet."));
    return box;
  }
  if (kind === "wall") {
    box.append($("h3", "", hi.length + " of " + d.length + " bricks still standing"), $("p", "s8-sub", "Each brick is a belief. The solid ones you still believe. This book is about knocking them down."));
    const w = $("div", "s8-bricks");
    d.slice().sort((a, b) => b.n - a.n).forEach((x, i) => {
      const br = $("span", "s8-brick " + lvl8(x.n) + (Math.floor(i / 3) % 2 ? " off" : ""), x.s);
      br.title = x.q + " · " + x.n + " of 5";
      w.append(br);
    });
    box.append(w);
    const lg = $("div", "s8-leg");
    lg.append($("span", "hi", "You believe it"), $("span", "mid", "Not sure"), $("span", "lo", "Already down"));
    box.append(lg);
  } else if (kind === "bars") {
    box.append($("h3", "", "What you said, strongest first"));
    const l = $("ol", "s8-bars");
    d.slice().sort((a, b) => b.n - a.n).forEach((x) => {
      const li = $("li", lvl8(x.n));
      const bar = $("span", "s8-bar");
      for (let i = 1; i <= 5; i++) bar.append($("i", i <= x.n ? "on" : ""));
      li.append($("span", "s8-bl", x.s), bar);
      l.append(li);
    });
    box.append(l);
    const lg = $("div", "s8-leg");
    lg.append($("span", "", "1 = don't believe · 5 = fully believe"));
    box.append(lg);
  } else if (kind === "web") {
    const groups = [];
    d.forEach((x) => {
      let g = groups.find((y) => y.gi === x.gi);
      if (!g) {
        g = { gi: x.gi, name: x.g, ns: [] };
        groups.push(g);
      }
      g.ns.push(x.n);
    });
    groups.forEach((g) => {
      g.avg = g.ns.reduce((a, b) => a + b, 0) / g.ns.length;
    });
    const top = groups.slice().sort((a, b) => b.avg - a.avg)[0];
    box.append($("h3", "", "Your strongest pull: " + top.name.split(",")[0].replace(/^In your/, "your").toLowerCase()), $("p", "s8-sub", "The further out, the more you believe that group."));
    const W = 360, C = 180, R = 92, N = groups.length;
    const s = sv8("svg", { viewBox: "0 0 " + W + " 300", class: "s8-svg", role: "img", "aria-label": groups.map((g) => g.name + " " + g.avg.toFixed(1) + " of 5").join(", ") });
    const pt = (i, r) => {
      const a = -Math.PI / 2 + i * 2 * Math.PI / N;
      return [C + r * Math.cos(a), 150 + r * Math.sin(a)];
    };
    [1, 2, 3, 4, 5].forEach((lv) => s.append(sv8("polygon", { points: groups.map((_, i) => pt(i, R * lv / 5).join(",")).join(" "), class: "s8-ring" + (lv === 5 ? " o" : "") })));
    groups.forEach((g, i) => {
      const [x, y] = pt(i, R);
      s.append(sv8("line", { x1: C, y1: 150, x2: x, y2: y, class: "s8-ring" }));
    });
    s.append(sv8("polygon", { points: groups.map((g, i) => pt(i, R * g.avg / 5).join(",")).join(" "), class: "s8-area" }));
    groups.forEach((g, i) => {
      const [x, y] = pt(i, R * g.avg / 5);
      s.append(sv8("circle", { cx: x, cy: y, r: 4.5, class: "s8-dot" }));
      const [lx, ly] = pt(i, R + 24);
      const words = g.name.replace(/^In your own words$/, "Your own words").split(",")[0].split(" ");
      const lines = [];
      words.forEach((w) => {
        const L = lines[lines.length - 1];
        if (L && (L + " " + w).length <= 12) lines[lines.length - 1] = L + " " + w;
        else lines.push(w);
      });
      const t = sv8("text", { x: lx, y: ly - (lines.length - 1) * 6, "text-anchor": Math.abs(lx - C) < 12 ? "middle" : lx > C ? "start" : "end", class: "s8-lab" });
      lines.forEach((ln, j) => t.append(sv8("tspan", { x: lx, dy: j ? 13 : 0 }, ln)));
      s.append(t);
    });
    box.append(s);
  } else if (kind === "bubbles") {
    box.append($("h3", "", "The bigger the bubble, the more you believe it"));
    const groups = [];
    d.forEach((x) => {
      let g = groups.find((y) => y.gi === x.gi);
      if (!g) {
        g = { gi: x.gi, name: x.g, xs: [] };
        groups.push(g);
      }
      g.xs.push(x);
    });
    groups.forEach((g) => {
      const row = $("div", "s8-brow");
      row.append($("span", "s8-bn", g.name));
      const c = $("div", "s8-bc");
      g.xs.forEach((x) => {
        const o = $("span", "s8-bub " + lvl8(x.n));
        const sz = 12 + x.n * 9;
        o.style.width = o.style.height = sz + "px";
        o.title = x.q + " · " + x.n + " of 5";
        c.append(o);
      });
      row.append(c);
      box.append(row);
    });
    const t3 = hi.slice().sort((a, b) => b.n - a.n).slice(0, 3);
    if (t3.length) {
      const p = $("p", "s8-sub", "Biggest: " + t3.map((x) => x.s).join(" · "));
      box.append(p);
    }
  } else if (kind === "piles") {
    box.append($("h3", "", "Your " + d.length + " answers, in three piles"));
    const bar = $("div", "s8-stack");
    [[hi, "hi"], [mid, "mid"], [lo, "lo"]].forEach(([a, c]) => {
      if (a.length) {
        const s = $("span", c, String(a.length));
        s.style.flex = String(a.length);
        bar.append(s);
      }
    });
    box.append(bar);
    const p3 = $("div", "s8-piles");
    [[hi, "hi", "You believe", "This book answers them"], [mid, "mid", "Not sure", "A short answer each"], [lo, "lo", "Don't believe", "You're right about these"]].forEach(([a, c, h, sub]) => {
      const col = $("div", "s8-pile " + c);
      col.append($("b", "", a.length + " · " + h), $("small", "", sub));
      const ul = $("ul");
      a.slice().sort((x, y) => y.n - x.n).slice(0, 3).forEach((x) => ul.append($("li", "", x.s)));
      if (a.length > 3) ul.append($("li", "s8-more", "+" + (a.length - 3) + " more"));
      col.append(ul);
      p3.append(col);
    });
    box.append(p3);
  }
  return box;
}, fitText2 = function(t) {
  if (typeof t !== "string" || S.add !== "nicotine") return t;
  const ps = S.prods || [];
  if (!ps.length) return t;
  FIT_SWAPS.forEach((sw) => {
    if (!t.includes(sw.from) || !ps.every((p) => p in sw.to)) return;
    const vals = ps.map((p) => sw.to[p]);
    const v = vals.every((x) => x === vals[0]) ? vals[0] : sw.mix;
    if (v != null) t = t.split(sw.from).join(v);
  });
  return t;
}, fitWrap2 = function(obj, key) {
  if (!obj || !(key in obj)) return;
  const base = obj[key];
  Object.defineProperty(obj, key, { get: () => Array.isArray(base) ? base.map(fitText2) : fitText2(base), configurable: true, enumerable: true });
}, fitLine2 = function(t) {
  const f = FIT[t];
  return !f || f();
}, closeBag2 = function() {
  if (bagEl) {
    bagEl.remove();
    bagEl = null;
  }
  const b = document.querySelector(".r5-bag");
  if (b) b.focus({ preventScroll: true });
}, openBag2 = function() {
  document.querySelectorAll(".r5-toast").forEach((t) => t.remove());
  const fr = document.querySelector("#dev .frame");
  if (!fr) return;
  if (bagEl) bagEl.remove();
  bagEl = $("div", "r5-bagov");
  bagEl.setAttribute("role", "dialog");
  bagEl.setAttribute("aria-label", "Your bag");
  bagEl.setAttribute("data-testid", "bag-open");
  const shade = $("div", "r5-shade");
  shade.onclick = closeBag2;
  const sh = $("div", "r5-sheet");
  const hd = $("div", "r5-sh");
  const ic = $("span", "r5-shic");
  ic.innerHTML = BAG_SVG;
  const x = $("button", "r5-x", "✕");
  x.type = "button";
  x.setAttribute("aria-label", "Close the bag");
  x.onclick = closeBag2;
  hd.append(ic, $("b", "", "Your bag"), x);
  sh.append(hd, $("p", "r5-shs", "What you earn on the way goes in here."));
  const g = $("div", "r5-slots");
  const st = bookStats2(bookParts2());
  const card2 = $("button", "r5-bookcard");
  card2.type = "button";
  card2.setAttribute("data-testid", "read-book");
  const bi = $("span", "r5-bkic");
  bi.innerHTML = BOOK_SVG;
  const tx = $("span", "r5-bktx");
  tx.append($("b", "", "What " + A().it + " really gives you"), $("small", "", st.beliefs ? plural(st.beliefs, "belief") + " · " + plural(st.chapters, "chapter") : "Why you're right about them"));
  card2.append(bi, tx, $("span", "r5-read", "Read"));
  card2.onclick = () => {
    closeBag2();
    openJournal2();
  };
  g.append(card2);
  for (let k = 0; k < 3; k++) g.append($("span", "r5-empty", "empty"));
  sh.append(g);
  bagEl.append(shade, sh);
  fr.append(bagEl);
  x.focus({ preventScroll: true });
}, bookArrives2 = function() {
  const bag = document.querySelector(".r5-bag");
  const badge = bag && bag.querySelector(".r5-badge");
  const toast = () => {
    const t = $("div", "r5-toast", "📖 The book is in your bag");
    t.setAttribute("role", "status");
    (document.querySelector("#dev .frame") || document.body).append(t);
    setTimeout(() => t.classList.add("on"), 20);
    setTimeout(() => {
      t.classList.remove("on");
      setTimeout(() => t.remove(), 500);
    }, 2600);
  };
  const land = () => {
    if (badge) badge.hidden = false;
    if (bag) {
      bag.classList.add("r5-pop");
      setTimeout(() => bag.classList.remove("r5-pop"), 600);
    }
    toast();
  };
  const node = [...document.querySelectorAll("#app .w-lm")].find((p) => /Understand it/.test(p.textContent)) || document.querySelector('#app [data-testid="map-0"]');
  if (R5_REDUCED || !node || !bag) {
    land();
    return;
  }
  const pic = node.querySelector(".w-pic") || node;
  const r = pic.getBoundingClientRect(), br = bag.getBoundingClientRect();
  const layer = $("div", "r5-layer");
  document.body.append(layer);
  const cx = r.left + r.width / 2, top = r.top - 6;
  const rays = $("div", "r5-rays");
  rays.style.left = cx - 41 + "px";
  rays.style.top = top - 52 + "px";
  const ch = $("div", "r5-chest");
  ch.innerHTML = CHEST_SVG;
  ch.style.left = cx - 31 + "px";
  ch.style.top = top - 20 + "px";
  const bk = $("div", "r5-fly");
  bk.innerHTML = BOOK_SVG;
  bk.style.left = cx - 28 + "px";
  bk.style.top = top - 16 + "px";
  layer.append(rays, ch, bk);
  const to = (x, y, s, ms, ease) => {
    bk.style.transition = "left " + ms + "ms " + ease + ",top " + ms + "ms " + ease + ",transform " + ms + "ms " + ease + ",opacity .2s";
    bk.style.left = x + "px";
    bk.style.top = y + "px";
    bk.style.transform = "scale(" + s + ")";
  };
  setTimeout(() => ch.classList.add("in"), 300);
  setTimeout(() => {
    ch.classList.add("open");
    rays.classList.add("on");
  }, 1e3);
  setTimeout(() => {
    bk.style.opacity = "1";
    to(cx - 28, top - 86, 1, 700, "ease-out");
  }, 1300);
  setTimeout(() => {
    rays.classList.remove("on");
    const b2 = bag.getBoundingClientRect();
    to(b2.left + b2.width / 2 - 28, b2.top + b2.height / 2 - 21, 0.35, 700, "cubic-bezier(.5,0,.6,1)");
  }, 2500);
  setTimeout(() => {
    bk.style.opacity = "0";
    land();
    ch.classList.add("out");
  }, 3200);
  setTimeout(() => layer.remove(), 3800);
  void br;
}, lookBack2 = function() {
  const sc = $("div", "r5-scene");
  sc.setAttribute("aria-hidden", "true");
  sc.innerHTML = R5_BACK;
  sc.append($("div", "w-ground"));
  [[8, 0.25], [20, 0.45], [33, 0.75]].forEach(([x, o]) => {
    const f = $("div", "r5-flag");
    f.innerHTML = R5_FLAG;
    f.style.left = x + "%";
    f.style.opacity = String(o);
    sc.append(f);
  });
  const lv = Warrior.level();
  const h = $("div", "r5-hero");
  h.innerHTML = typeof heroSvg2 === "function" ? heroSvg2(lv, "w-") : "";
  sc.append(h);
  return sc;
}, r7Para2 = function(p, way) {
  if (typeof p !== "string") return p;
  R7_CUT.forEach((re) => {
    p = p.replace(re, "");
  });
  R7_SWAP.forEach(([re, to]) => {
    p = p.replace(re, to);
  });
  if (way && R7_WAY[way]) R7_WAY[way].forEach(([re, to]) => {
    p = p.replace(re, to);
  });
  return p.replace(/^\s+/, "");
}, r7Text2 = function(t) {
  const way = R7_NIC_WAY();
  const vapeOnly = addKey() === "nicotine" && (S.prods || []).length > 0 && (S.prods || []).every((p) => p === "vape");
  const fix = (L) => L.map((p) => r7Para2(p, way)).filter((p) => p && p.trim() && !(vapeOnly && R7_FIRST.test(p)));
  if (Array.isArray(t)) return fix(t);
  if (typeof t === "string") return fix(t.split(/\n{2,}/)).join("\n\n");
  return t;
}, r7Wrap2 = function(obj, key) {
  if (!obj || !(key in obj)) return;
  const d = Object.getOwnPropertyDescriptor(obj, key);
  Object.defineProperty(obj, key, { get: () => r7Text2(d.get ? d.get() : d.value), configurable: true, enumerable: true });
}, r8Para2 = function(p, ak) {
  if (typeof p !== "string") return p;
  R8_ALL.forEach(([re, to]) => {
    p = p.replace(re, to);
  });
  p = p.replace(/The trouble is what you picked as the reward\. Each (?:win|good day) now ends with something that costs you: (.*?), and the next craving\. You['’]re celebrating your effort by doing yourself a small harm\./, (m, costs) => "The trouble is what you picked as the reward. Often it isn’t even earned: it just comes with " + (R8_MOMENTS[ak] || R8_MOMENTS.other) + ". Each time it costs you something: " + costs + ", and the next craving. It feels like a treat, but each time it does you a small harm.");
  if (R8_PARTY[ak]) p = p.replace(/the idea that every party, every evening, every win from now on will have a hole in it\./, R8_PARTY[ak]);
  if (R8_MORE[ak]) p = p.replace(/Since then you need more, or more often, to feel the same thing\./, R8_MORE[ak]);
  if (ak !== "nicotine") p = p.replace(/Try one more question: if you could go back to the day before you started, would you start again\? Most people say no\. And “I can stop anytime”/, "“I can stop anytime”");
  if (ak === "porn") {
    p = p.replace(/^But look at what you’d actually lose\. Not the evenings, the friends, the music or the wins\. Those stay\. You’d lose the thing that keeps interrupting them: .*$/, "But look at what you’d actually lose. Not desire, not sex, not your evenings. Those stay. You’d lose the thing that keeps getting in their way: the itch, the hunt for the next clip, the “when can I be alone”, the low afterwards.");
    p = p.replace(/^People who never started don’t walk around missing it\. They aren’t bored at parties\. They’re just at the party\./, "Men who rarely watch it don’t walk around missing it. Their nights aren’t empty. They just don’t have the itch.");
    p = p.replace(/^Willpower runs thinnest late at night, alone and tired, which is exactly when the urge shows up\./, "Willpower runs thinnest when you’re tired, alone or bored, and for a heavy user the urge can show up at any hour.");
    p = p.replace(/at your usual times, mostly late at night\./, "at your usual times, which for a heavy user can be any time of day.");
  }
  return p;
}, r9Merged2 = function(id) {
  const nic = addKey() === "nicotine";
  let out;
  if (id === "notbad") {
    const S1 = r9Old("safer"), O2 = r9Old("onlywhen");
    const last = r9Has(S1, /^The question was never/);
    if (nic) out = [R9_NEW.notbadNic0, S1[1], O2[1], O2[2], S1[2], last];
    else {
      const spec = S1.length >= 5 ? S1[1] : null;
      out = [R9_NEW.notbad0, spec, r9Has(O2, /^But look at what/), r9Has(O2, /^And a little keeps/), R9_NEW.notbad4, last];
    }
  } else if (id === "awful") {
    const W = r9Old("withdrawal"), P = r9Old("willpower");
    if (nic) out = [R9_NEW.awfulNic0, W[0], W[1], P[1], P[2], P[3]];
    else {
      const top = W.filter((p) => /^Heavy daily drinkers/.test(p));
      const know = r9Has(W, /^You already know/), hunger = r9Has(W, /a bit like hunger/);
      const expect = W.find((p) => /Expect /.test(p) && p !== know) || null;
      const pspec = !expect && P.length >= 5 ? P[1] : null;
      out = top.concat([R9_NEW.awful0, know, expect, hunger, R9_NEW.awfulWill, pspec, R9_NEW.awfulEnd]);
    }
  }
  return r7Text2((out || []).filter((p) => typeof p === "string" && p.trim()));
}, t11Flags2 = function(f) {
  let s = '<svg viewBox="0 0 40 22" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  s += f ? '<path d="M3 21h34"/>' : '<path d="M3 21h34" stroke-dasharray="2 4"/>';
  const x0 = 20 - f * 9 / 2 + 1.5;
  for (let i = 0; i < f; i++) {
    const x = x0 + i * 9;
    s += '<path d="M' + x + ' 21V3"/><path class="t11-fl" d="M' + x + ' 3.5h5.5l-1.6 3 1.6 3h-5.5z"/>';
  }
  return s + "</svg>";
};
var xWord = xWord2, save = save2, commit = commit2, prodList = prodList2, amt = amt2, perDay = perDay2, tenYears = tenYears2, amountOk = amountOk2, parseNum = parseNum2, hiddenHere = hiddenHere2, syncRates = syncRates2, noList = noList2, rateScreens = rateScreens2, rateRow = rateRow2, rateHead = rateHead2, toolList = toolList2, head = head2, flow = flow2, fullList = fullList2, tile = tile2, chips = chips2, sayBad = sayBad2, numBox = numBox2, refreshFoot = refreshFoot2, field = field2, para = para2, openTool = openTool2, changeAmounts = changeAmounts2, answer = answer2, poolList = poolList2, fillB = fillB2, allBelieved = allBelieved2, waiting = waiting2, yearSpan = yearSpan2, tlEditor = tlEditor2, dragFig = dragFig2, tlHead = tlHead2, quitDate = quitDate2, ifRows = ifRows2, tellingInfo = tellingInfo2, switchTool = switchTool2, deckCards = deckCards2, paintMarks = paintMarks2, optionsDeck = optionsDeck2, deckStep = deckStep2, idx = idx2, arrive = arrive2, go = go2, saveAhead = saveAhead2, closeDrawer = closeDrawer2, jump = jump2, step = step2, spanLabel = spanLabel2, toolSpan = toolSpan2, ensureProds = ensureProds2, draw = draw2, nkPanel = nkPanel2, review = review2, paintMap = paintMap2, shortName = shortName2, ansChanged = ansChanged2, shareFor = shareFor2, extrasForAnswer = extrasForAnswer2, extrasForOther = extrasForOther2, restart = restart2, setView = setView2, whyLabels = whyLabels2, reasonsBox = reasonsBox2, pfHours = pfHours2, amountRender = amountRender2, costRender = costRender2, whyDrawer = whyDrawer2, heroSvg = heroSvg2, ratingChip = ratingChip2, bookParts = bookParts2, bookStats = bookStats2, journalReady = journalReady2, journalBtn = journalBtn2, openJournal = openJournal2, closeJournal = closeJournal2, renderBook = renderBook2, waiting7 = waiting72, mini = mini2, cardLabel = cardLabel2, snapData = snapData2, snapshot8 = snapshot82, fitText = fitText2, fitWrap = fitWrap2, fitLine = fitLine2, closeBag = closeBag2, openBag = openBag2, bookArrives = bookArrives2, lookBack = lookBack2, r7Para = r7Para2, r7Text = r7Text2, r7Wrap = r7Wrap2, r8Para = r8Para2, r9Merged = r9Merged2, t11Flags = t11Flags2;
const D = JSON.parse(document.getElementById("qfdata").textContent);
const $ = (t, c, x) => {
  const e = document.createElement(t);
  if (c) e.className = c;
  if (x != null) e.textContent = x;
  return e;
};
const svgEl = (html) => {
  const w = document.createElement("span");
  w.innerHTML = html;
  return w.firstChild;
};
const usd = (n) => Loc.money(n);
const r1 = (n) => Math.round(n * 10) / 10;
const TODAY = (() => {
  const d = /* @__PURE__ */ new Date();
  d.setHours(0, 0, 0, 0);
  return d;
})();
const isoDay = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const ownOk = () => !!S.dateOwn && S.dateOwn >= isoDay(TODAY);
const O = "var(--accent)";
const sv = (inner, vb) => '<svg viewBox="' + (vb || "0 0 60 50") + '" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner + "</svg>";
const s4 = (inner) => sv(inner, "0 0 40 40");
