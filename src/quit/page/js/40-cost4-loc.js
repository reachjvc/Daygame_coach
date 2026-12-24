/* eslint-disable */
window.Cost4 = (() => {
  const C = D.c4;
  const host = document.getElementById("p2");
  if (!host || !C) return {};
  const nk = (key, open) => {
    const d = $("div", "p2-nk");
    d.dataset.nk = key;
    if (open) d.setAttribute("data-nk-open", "");
    return d;
  };
  const money = (n) => n >= 1e3 ? "$" + Math.round(n).toLocaleString("en-US") : n >= 100 ? "$" + Math.round(n) : "$" + n.toFixed(2);
  const num = (s) => {
    if (s == null) return null;
    const t = String(s).trim().replace(/^\$/, "").replace(",", ".");
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n : NaN;
  };
  const PER = { day: 1, week: 7, month: 30.44 };
  const LASTS = [["Half a day", 0.5], ["1 day", 1], ["2 days", 2], ["3–4 days", 3.5], ["A week", 7], ["2 weeks", 14], ["A month", 30.44]];
  const L2 = LASTS.slice(1);
  const K = { cig: { tile: "Cigarettes", type: "lasts", units: [["Pack of 20", "One pack (20)", 9.95, "US average, sales-weighted (Tobacco Insider, Aug 2026)"], ["Pack of 25", "One pack (25)", null, "Type what you pay"], ["Heated sticks (IQOS)", "One pack of sticks", null, "Usually about $8 (unchecked)"]], lasts: LASTS, other: "packs" }, roll: { tile: "Roll your own", type: "lasts", units: [["Pouch of tobacco", "One pouch", null, "Small US pouches are often $5 to $10. Check your receipt."]], lasts: L2, link: "Count roll-ups instead", other: "pouches" }, vape: { tile: "Vape", type: "lasts", units: [["Disposable", "One disposable", 13.95, "Average of 2,320 products (Addiction journal, 2025)"], ["Pods", "A pack of pods", null, "Usually $16 to $25 for 4 pods"], ["Bottles (tank)", "A bottle of e-liquid", null, "Usually $10 to $20 for 30 ml"]], lasts: L2, other: "of them" }, pouch: { tile: "Pouches, snus, dip", type: "lasts", units: [["Pouches (Zyn, Velo…)", "One can", 5.64, "Zyn recommended price (Tobacco Insider, Sep 2025)"], ["Snus", "One can of snus", null, "Type what you pay"], ["Dip or chew", "One can or pouch", null, "Usually about $7 (unchecked)"]], lasts: LASTS, other: "cans" }, cigar: { tile: "Cigars or pipe", type: "count", units: [["Cigarillos", "cigarillos", null, "Often $0.60 to $1.50 each"], ["Cigars", "cigars", null, "Premium often $8 to $12 each (weak source)"], ["Pipe tobacco", null, null, "Type what a tin or pouch costs"]] }, hookah: { tile: "Hookah", type: "count", units: [["At a lounge", "sessions", null, "A lounge is often $16 to $25 (unchecked)"], ["At home", "sessions", null, "Type what one session costs you"]] }, flower: { tile: "Flower (a bag)", type: "lasts", units: [["Gram", "One gram", 8.09, "Headset sales data, Sep 2026"], ["Eighth (3.5 g)", "An eighth", 20.23, "Headset sales data, Sep 2026"], ["Quarter (7 g)", "A quarter", 28.82, "Headset sales data, Sep 2026"], ["Half oz (14 g)", "A half ounce", 41.72, "Headset sales data, Sep 2026"], ["Ounce (28 g)", "An ounce", null, "Type what you pay (the sales data looks too low)"]], lasts: L2, other: "bags" }, preroll: { tile: "Pre-rolls", type: "count", units: [["Pre-rolls", "pre-rolls", 8.08, "Headset sales data, Sep 2026"]] }, cart: { tile: "Vape carts", type: "lasts", units: [["Cart", "One cart", 22.02, "Headset sales data, Sep 2026"]], lasts: L2, other: "carts" }, edible: { tile: "Edibles", type: "lasts", units: [["Pack", "One pack", 10.5, "Headset sales data, Sep 2026"]], lasts: L2, other: "packs" }, dab: { tile: "Dabs", type: "lasts", units: [["Gram", "One gram", null, "Often $15 to $35 a gram"]], lasts: L2, other: "grams" } };
  const ADDS = [["nicotine", "Nicotine", ["cig", "roll", "vape", "pouch", "cigar", "hookah"]], ["alcohol", "Alcohol"], ["weed", "Weed", ["flower", "preroll", "cart", "edible", "dab"]], ["porn", "Porn"], ["gaming", "Gaming"], ["phone", "Phone"], ["gambling", "Gambling"], ["other", "Something else"]];
  const PFREQ = [["3+ a day", 21], ["Once a day", 7], ["Most days (4–6 a week)", 5], ["A few times a week (2–3)", 2.5], ["About once a week", 1], ["A few times a month", 0.75], ["Less than that", 0.25]];
  const PLEN = [["Under 15 min", 10], ["15–30 min", 22], ["30–60 min", 45], ["1–2 hours", 90], ["More than 2 hours", 180]];
  const HRS = [0.5, 1, 2, 3, 4, 6, 8, 10];
  const GRANGE = [["Under $20", 10], ["$20–50", 35], ["$50–100", 75], ["$100–250", 175], ["$250–500", 375], ["$500+", 750]];
  function demo() {
    let st;
    const reset = (add) => {
      st = { add: add || null, picks: [], c: {}, taps: 0, typed: /* @__PURE__ */ new Set() };
    };
    reset();
    const wrap = $("div", "c4-demo");
    const top = $("div", "c4-adds");
    top.setAttribute("role", "group");
    top.setAttribute("aria-label", "Show the step for");
    const ph = $("div", "mph c4-ph");
    const scr = $("div", "mscr c4-scr");
    ph.append(scr);
    const tapN = $("p", "c4-taps");
    const again = $("button", "p2-again", "↺ Start from the beginning");
    again.type = "button";
    again.onclick = () => {
      reset(st.add);
      paint();
    };
    ADDS.forEach(([k, t]) => {
      const b = $("button", "chip", t);
      b.type = "button";
      b.dataset.k = k;
      b.onclick = () => {
        reset(k);
        paint();
      };
      top.append(b);
    });
    wrap.append($("p", "p2-lab", ""), top, ph, tapN, again);
    scr.addEventListener("click", (e) => {
      if (e.target.closest("button")) {
        st.taps++;
        paintTaps();
      }
    });
    scr.addEventListener("focusin", (e) => {
      const k = e.target.tagName === "INPUT" && (e.target.closest(".c4-card") ? e.target.closest(".c4-card").firstChild.textContent : "") + e.target.getAttribute("aria-label");
      if (k && !st.typed.has(k)) {
        st.typed.add(k);
        st.taps++;
        paintTaps();
      }
    });
    const paintTaps = () => {
      tapN.textContent = st.add ? "Taps and typed boxes so far: " + st.taps : "";
    };
    const cOf = (id) => st.c[id] = st.c[id] || {};
    const ch = (opts, val, set, cls) => {
      const w = $("div", "chips " + (cls || ""));
      opts.forEach(([lab, v]) => {
        const b = $("button", "chip", lab);
        b.type = "button";
        b.setAttribute("aria-pressed", String(val === v));
        b.onclick = () => {
          set(v);
          paint();
        };
        w.append(b);
      });
      return w;
    };
    const box = (val, ph0, set, lab, pre) => {
      const w = $("label", "c4-in");
      if (pre) w.append($("span", "", pre));
      const i = $("input");
      i.type = "text";
      i.inputMode = "decimal";
      i.autocomplete = "off";
      i.placeholder = ph0 || "";
      i.value = val == null ? "" : String(val);
      i.setAttribute("aria-label", lab);
      i.addEventListener("input", () => {
        const n = num(i.value);
        i.setAttribute("aria-invalid", String(Number.isNaN(n)));
        set(Number.isNaN(n) ? null : n);
        paintSum();
      });
      w.append(i);
      return w;
    };
    let sumEl = null;
    function cardMoney(id) {
      const c = cOf(id);
      if (c.skip) return 0;
      if (c.own != null) return c.own / PER[c.ownPer || "week"];
      if (id === "alc-out") return c.n != null && c.cost != null ? c.n * c.cost / PER[c.per || "week"] : null;
      if (id === "alc-home") return c.spend != null ? c.spend / PER[c.per || "week"] : null;
      const k = K[id];
      if (!k || c.u == null) return null;
      const u = k.units[c.u];
      const price = c.free ? 0 : c.price !== void 0 ? c.price : u[2];
      if (price == null) return null;
      if (k.type === "lasts") {
        if (c.lastsOther) return c.on != null ? c.on * price / PER[c.oper || "day"] : null;
        return c.lasts ? price / c.lasts : null;
      }
      return c.n != null ? c.n * price / PER[c.per || "week"] : null;
    }
    function totals() {
      const a = st.add;
      let m = 0, h = 0, any = false, all = true;
      const addM = (v) => {
        if (v == null) all = false;
        else {
          m += v;
          any = true;
        }
      };
      if (a === "nicotine" || a === "weed") {
        if (!st.picks.length) all = false;
        st.picks.forEach((id) => {
          if (!cOf(id).notQuit) addM(cardMoney(id));
        });
      } else if (a === "alcohol") {
        const w = cOf("alc-where").w || [];
        if (!w.length) all = false;
        w.forEach((x) => addM(cardMoney("alc-" + x)));
      } else if (a === "porn") {
        const c = cOf("porn");
        if (c.f != null && c.l != null) {
          h = c.f * c.l / 60;
          any = true;
        } else all = false;
        if (c.pay === "yes") {
          if (c.paid != null) {
            m = c.paid / 91.3;
          }
        }
      } else if (a === "gaming" || a === "phone") {
        const c = cOf(a);
        if (c.h != null) {
          h = c.h * (c.per === "week" ? 1 : 7);
          any = true;
        } else all = false;
        if (c.pay === "yes" && c.paid != null) m = c.paid / 30.44;
      } else if (a === "gambling") {
        const c = cOf("gamb");
        if (c.inAmt != null) {
          m = Math.max(0, c.inAmt - (c.out || 0)) / PER[c.per || "week"];
          any = true;
        } else all = false;
      } else if (a === "other") {
        const c = cOf("oth");
        if (c.v != null && c.mode) {
          if (c.mode === "money") m = c.v / PER[c.per || "week"];
          else h = c.v * 7 / PER[c.per || "week"];
          any = true;
        } else all = false;
      }
      return { m, h, any, all };
    }
    function paintSum() {
      if (!sumEl) return;
      const t = totals();
      sumEl.replaceChildren();
      if (!t.any) {
        sumEl.append($("span", "c4-muted", "Your total shows here after your first tap."));
        return;
      }
      const parts = [];
      if (t.m > 0 || ["nicotine", "weed", "alcohol", "gambling"].includes(st.add)) parts.push("About " + money(t.m * 7) + " a week · " + money(t.m * 365) + " a year");
      if (t.h > 0) {
        const yr = t.h * 52.14;
        parts.push("About " + Math.round(t.h * 10) / 10 + " hours a week · " + (yr < 100 ? Math.round(yr) + " hours a year" : Math.round(yr / 16) + " waking days a year"));
      }
      parts.forEach((p) => sumEl.append($("b", "", p)));
      if (!t.all) sumEl.append($("span", "c4-muted", "Still open: the cards without an answer."));
    }
    function ownLine(id) {
      const c = cOf(id);
      const d = $("div", "c4-own");
      if (!c.ownOpen) {
        const b = $("button", "c4-link", "Or just type what this costs you");
        b.type = "button";
        b.onclick = () => {
          c.ownOpen = true;
          paint();
        };
        d.append(b);
        return d;
      }
      d.append(box(c.own, "", (v) => {
        c.own = v;
      }, "What this costs you", "$"), ch([["a week", "week"], ["a month", "month"]], c.ownPer || "week", (v) => {
        c.ownPer = v;
      }));
      d.append($("p", "c4-small", c.own != null ? "This number wins over the card above." : "Type it, and the card above is not counted."));
      return d;
    }
    function freeQuit(id, many) {
      const c = cOf(id);
      const d = $("div", "chips c4-extra");
      const f = $("button", "chip", st.add === "weed" ? "Someone else pays / I grow it" : "Someone else pays");
      f.type = "button";
      f.setAttribute("aria-pressed", String(!!c.free));
      f.onclick = () => {
        c.free = !c.free;
        paint();
      };
      d.append(f);
      if (many) {
        const q = $("button", "chip", "Not quitting this one");
        q.type = "button";
        q.setAttribute("aria-pressed", String(!!c.notQuit));
        q.onclick = () => {
          c.notQuit = !c.notQuit;
          paint();
        };
        d.append(q);
      }
      return d;
    }
    function card2(id, many) {
      const k = K[id];
      const c = cOf(id);
      const el = $("div", "c4-card" + (c.notQuit ? " c4-off" : ""));
      el.append($("h4", "", k.tile));
      if (k.units.length > 1 || c.u == null) {
        if (k.units.length === 1) c.u = 0;
        else el.append(ch(k.units.map((u2, i) => [u2[0], i]), c.u, (v) => {
          if (c.u !== v) {
            c.u = v;
            c.price = void 0;
          }
        }));
      }
      if (c.u == null) {
        el.append($("p", "c4-small", "Tap the one you use."));
        return el;
      }
      const u = k.units[c.u];
      if (k.type === "lasts" && !(id === "roll" && c.rollCount)) {
        el.append($("p", "c4-say", u[1] + " lasts me…"));
        el.append(ch(k.lasts.map(([l, d]) => [l, d]).concat([["Other", "o"]]), c.lastsOther ? "o" : c.lasts, (v) => {
          if (v === "o") {
            c.lastsOther = true;
            c.lasts = null;
          } else {
            c.lastsOther = false;
            c.lasts = v;
          }
        }));
        if (c.lastsOther) {
          const r = $("div", "c4-row");
          r.append(box(c.on, "", (v) => {
            c.on = v;
          }, "How many", ""), $("span", "", k.other + " a"), ch([["day", "day"], ["week", "week"], ["month", "month"]], c.oper || "day", (v) => {
            c.oper = v;
          }));
          el.append(r);
        }
        if (id === "roll") {
          const b = $("button", "c4-link", "Count roll-ups instead");
          b.type = "button";
          b.onclick = () => {
            c.rollCount = true;
            paint();
          };
          el.append(b);
        }
      } else if (id === "roll") {
        const r = $("div", "c4-row");
        r.append(box(c.rolls, "", (v) => {
          c.rolls = v;
          c.on = v == null ? null : v / 50;
          c.lastsOther = true;
          c.oper = "day";
        }, "Roll-ups a day", ""), $("span", "", "roll-ups a day (we count about 50 from a 30 g pouch)"));
        el.append(r);
      } else if (u[1]) {
        const r = $("div", "c4-row");
        r.append(box(c.n, "", (v) => {
          c.n = v;
        }, "How many", ""), $("span", "", u[1] + " a"), ch([["day", "day"], ["week", "week"], ["month", "month"]], c.per || "week", (v) => {
          c.per = v;
        }));
        el.append(r);
      } else {
        el.append($("p", "c4-say", "A tin or pouch lasts me…"), ch(L2.map(([l, d]) => [l, d]), c.n == null ? null : 7 / c.n, (v) => {
          c.n = 7 / v;
          c.per = "week";
        }));
      }
      if (!c.free) {
        const lab = k.type === "lasts" ? u[1].replace(/^One /, "One ").replace(/^A /, "A ").replace(/^An /, "An ") + " costs" : u[1] ? "One costs" : "One tin or pouch costs";
        const r = $("div", "c4-row");
        r.append($("span", "", lab), box(c.price !== void 0 ? c.price : u[2], "", (v) => {
          c.price = v;
        }, lab, "$"));
        el.append(r);
        el.append($("p", "c4-small", (u[2] != null && c.price === void 0 ? "Filled in: " : "") + u[3]));
      } else el.append($("p", "c4-small", "Money: $0. We count the time and the days instead."));
      el.append(freeQuit(id, many), ownLine(id));
      return el;
    }
    function paint() {
      [...top.children].forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === st.add)));
      scr.replaceChildren();
      paintTaps();
      sumEl = null;
      const a = st.add;
      if (!a) {
        scr.append($("p", "c4-muted", "Pick an addiction above. The phone then shows the step as I propose it."));
        return;
      }
      const def = ADDS.find((x) => x[0] === a);
      if (def[2]) {
        scr.append($("p", "kick", "Market stall"), $("h3", "", "How do you take it?"), $("p", "c4-small", "Pick all you use."));
        const g = $("div", "c4-tiles");
        def[2].forEach((id) => {
          const b = $("button", "chip", K[id].tile);
          b.type = "button";
          b.setAttribute("aria-pressed", String(st.picks.includes(id)));
          b.onclick = () => {
            st.picks = st.picks.includes(id) ? st.picks.filter((x) => x !== id) : st.picks.concat(id);
            paint();
          };
          g.append(b);
        });
        scr.append(g);
        if (!st.picks.length) return;
        scr.append($("h3", "c4-h", "What it costs you"));
        st.picks.forEach((id) => scr.append(card2(id, st.picks.length > 1)));
      } else if (a === "alcohol") {
        const w = cOf("alc-where");
        w.w = w.w || [];
        scr.append($("h3", "", "Where do you drink?"), $("p", "c4-small", "Pick both if both."));
        const g = $("div", "chips");
        [["At home", "home"], ["Out (bars, restaurants)", "out"]].forEach(([l, v]) => {
          const b = $("button", "chip", l);
          b.type = "button";
          b.setAttribute("aria-pressed", String(w.w.includes(v)));
          b.onclick = () => {
            w.w = w.w.includes(v) ? w.w.filter((x) => x !== v) : w.w.concat(v);
            paint();
          };
          g.append(b);
        });
        scr.append(g);
        if (w.w.includes("out")) {
          const c = cOf("alc-out");
          const el = $("div", "c4-card");
          el.append($("h4", "", "Out"), $("p", "c4-say", "I go out drinking…"));
          el.append(ch([["1", 1], ["2", 2], ["3", 3], ["4", 4], ["5+", 5]], c.n, (v) => {
            c.n = v;
          }), ch([["times a week", "week"], ["times a month", "month"]], c.per || "week", (v) => {
            c.per = v;
          }));
          const r = $("div", "c4-row");
          r.append($("span", "", "A night costs me about"), box(c.cost, "", (v) => {
            c.cost = v;
          }, "A night costs", "$"));
          el.append(r, $("p", "c4-small", "Count rounds you buy, tips and the taxi. A bar beer is about $6.65, a cocktail about $13.75."), ownLine("alc-out"));
          scr.append(el);
        }
        if (w.w.includes("home")) {
          const c = cOf("alc-home");
          const el = $("div", "c4-card");
          el.append($("h4", "", "At home"));
          const r = $("div", "c4-row");
          r.append($("span", "", "At the shop I spend about"), box(c.spend, "", (v) => {
            c.spend = v;
          }, "Spend at the shop", "$"), ch([["a week", "week"], ["a month", "month"]], c.per || "week", (v) => {
            c.per = v;
          }));
          el.append(r);
          const add = $("div", "chips c4-extra");
          [["+ 6-pack of beer, $8.50", 8.5], ["+ bottle of wine, $10.50", 10.5]].forEach(([l, v]) => {
            const b = $("button", "chip", l);
            b.type = "button";
            b.onclick = () => {
              c.spend = Math.round(((c.spend || 0) + v) * 100) / 100;
              paint();
            };
            add.append(b);
          });
          el.append($("p", "c4-small", "Not sure? Tap what you buy in a normal week; each tap adds it."), add, $("p", "c4-small", "Prices: US government price data, Oct 2026."));
          scr.append(el);
        }
      } else if (a === "porn") {
        const c = cOf("porn");
        scr.append($("h3", "", "How often? A normal week, not a good one."), ch(PFREQ, c.f, (v) => {
          c.f = v;
        }, "c4-col"));
        scr.append($("h3", "", "How long is one session, start to finish?"), ch(PLEN, c.l, (v) => {
          c.l = v;
        }, "c4-col"));
        scr.append($("p", "c4-say", "Do you pay for any of it?"), ch([["No", "no"], ["Yes", "yes"]], c.pay, (v) => {
          c.pay = v;
        }));
        if (c.pay === "yes") scr.append(box(c.paid, "", (v) => {
          c.paid = v;
        }, "Last 3 months", "$"), $("p", "c4-small", "The last 3 months together: subscriptions, tips, tokens."));
        scr.append($("p", "c4-small", "Only you can see this."));
      } else if (a === "gaming" || a === "phone") {
        const c = cOf(a);
        c.per = c.per || (a === "gaming" ? "week" : "day");
        scr.append($("h3", "", a === "gaming" ? "About how many hours do you game?" : "About how many hours on your phone?"));
        if (a === "gaming") scr.append(ch([["a week", "week"], ["a day", "day"]], c.per, (v) => {
          c.per = v;
          c.h = null;
        }));
        scr.append(ch((c.per === "week" ? [2, 5, 10, 15, 20, 30, 40, 60] : HRS).map((n) => [n + (n === 1 ? " hour" : " hours"), n]), c.h, (v) => {
          c.h = v;
        }));
        if (a === "phone") scr.append($("p", "c4-small", "Your phone's Screen Time shows the real number: Settings, Screen Time (iPhone) or Digital Wellbeing (Android). Count the apps you want to cut."));
        else {
          scr.append($("p", "c4-say", "Do you pay for games, passes or skins?"), ch([["No", "no"], ["Yes", "yes"]], c.pay, (v) => {
            c.pay = v;
          }));
          if (c.pay === "yes") scr.append(box(c.paid, "", (v) => {
            c.paid = v;
          }, "A month", "$"), $("p", "c4-small", "About how much a month. Leave out consoles and PCs."));
        }
      } else if (a === "gambling") {
        const c = cOf("gamb");
        scr.append($("h3", "", "How much money goes in?"), $("p", "c4-small", "Money from your pocket or bank: deposits, tickets, buy-ins. Not the size of single bets."));
        scr.append(ch([["a week", "week"], ["a month", "month"]], c.per || "week", (v) => {
          c.per = v;
        }), ch(GRANGE, c.rng, (v) => {
          c.rng = v;
          c.inAmt = v;
        }), box(c.rng != null ? null : c.inAmt, "Or type it", (v) => {
          c.inAmt = v;
          c.rng = null;
        }, "Money in", "$"));
        if (!c.outOpen) {
          const b = $("button", "c4-link", "I also take money out");
          b.type = "button";
          b.onclick = () => {
            c.outOpen = true;
            paint();
          };
          scr.append(b);
        } else scr.append($("p", "c4-say", "Money I take back out, same period:"), box(c.out, "", (v) => {
          c.out = v;
        }, "Money out", "$"), $("p", "c4-small", "We never count below $0."));
      } else if (a === "other") {
        const c = cOf("oth");
        scr.append($("h3", "", "What does it cost you more: money or time?"), ch([["Money", "money"], ["Time", "time"]], c.mode, (v) => {
          c.mode = v;
          c.v = null;
        }));
        if (c.mode) {
          const r = $("div", "c4-row");
          r.append(box(c.v, "", (v) => {
            c.v = v;
          }, c.mode === "money" ? "Money" : "Hours", c.mode === "money" ? "$" : ""), $("span", "", c.mode === "money" ? "a" : "hours a"), ch([["day", "day"], ["week", "week"], ["month", "month"]], c.per || "week", (v) => {
            c.per = v;
          }));
          scr.append(r);
        }
      }
      sumEl = $("div", "c4-sum");
      sumEl.setAttribute("role", "status");
      scr.append(sumEl);
      paintSum();
      const nx = $("button", "btn", "Next");
      nx.type = "button";
      nx.disabled = !totals().all;
      scr.append(nx);
    }
    paint();
    return wrap;
  }
  function section(id, title, intro) {
    const s = $("section", "p2-sec");
    s.id = id;
    s.append($("h2", "", title));
    if (intro) s.append($("p", "p2-intro", intro));
    return s;
  }
  let PICK = {};
  let db = null;
  const pickEls = [];
  function paintPicks() {
    pickEls.forEach(([b, q, v]) => {
      const on = PICK[q] && PICK[q].pick === v;
      b.setAttribute("aria-pressed", String(on));
      b.textContent = (on ? "✓ " : "") + b.dataset.label;
    });
  }
  async function choose(q, v) {
    const cur = PICK[q] && PICK[q].pick;
    const doc = { pick: cur === v ? null : v, at: Date.now() };
    PICK[q] = doc;
    paintPicks();
    const n = host.querySelector(".c4-dbn");
    if (!db) {
      n.textContent = "";
      return;
    }
    try {
      await db.doc("c4pick/" + q).set(doc);
      n.textContent = "";
    } catch (e) {
      n.textContent = "A pick did not save. Tap it again.";
    }
  }
  const big = $("div", "c4-big");
  big.hidden = true;
  big.onclick = () => {
    big.hidden = true;
  };
  function render() {
    const root = $("div", "c4-root");
    const hd = $("div", "p2-head");
    hd.append($("p", "p2-k", "Part 2 · from v5 · the money step"), $("h1", "", ""), $("p", "", "The complaints behind this: too many taps, not everyone uses a disposable, many count in packs. I looked at " + C.counts.products + " tools and calculators. Below: your screen now, how they do it (" + C.counts.shots + " real screens), my pick as a small phone you can tap for every addiction, what 10 attackers found, and 5 choices. The flow above has not changed yet."));
    const jumps = $("div", "p2-jumps");
    [["c4-now", "Now"], ["c4-how", "How others do it"], ["c4-pick", "Six rules"], ["c4-ch", "5 choices"]].forEach(([k, t]) => {
      const a = $("a", "", t);
      a.href = "#" + k;
      jumps.append(a);
    });
    hd.append(jumps);
    const also = $("div", "c4-also");
    also.append($("b", "", "Also in this round, own page:"));
    C.also.forEach((x) => {
      const p = $("p", "");
      const a = $("a", "", x.text);
      a.href = x.url;
      a.target = "_blank";
      a.rel = "noopener";
      p.append(a);
      also.append(p, nk("c4-also-" + x.k));
    });
    hd.append(also);
    root.append(hd);
    const s0 = section("c4-now", "Your screen now");
    const nw = $("div", "c4-nowg");
    const im = $("img", "c4-shot");
    im.src = C.now.img;
    im.alt = "The money step as it is now";
    im.onclick = () => zoom(C.now.img);
    const ul = $("ul", "c4-facts");
    C.now.facts.forEach((t) => ul.append($("li", "", t)));
    nw.append(im, ul);
    s0.append(nw, nk("c4-now"));
    root.append(s0);
    const s1 = section("c4-how", "How others do it: 6 ways", "Grouped by how they get to a money number. Tap a screen to see it large. A 👍 and a note on each screen and on each way.");
    C.patterns.forEach((p, i) => {
      const art = $("article", "c4-pat");
      art.append($("h3", "", i + 1 + " · " + p.name), $("p", "", p.line), $("p", "p2-mine", p.verdict));
      const row = $("div", "c4-shots");
      p.shots.forEach((s) => {
        const f = $("figure", "c4-fig");
        const m = $("img", "c4-shot");
        m.src = s.img;
        m.alt = s.who;
        m.loading = "lazy";
        m.onclick = () => zoom(s.img);
        f.append(m, $("figcaption", "", ""));
        f.lastChild.append($("b", "", s.who), $("span", "", s.how));
        f.append(nk("c4-shot-" + s.k));
        row.append(f);
      });
      art.append(row, $("p", "p2-lab", "Your note on this way as a whole"), nk("c4-pat-" + p.id));
      s1.append(art);
    });
    root.append(s1);
    const s2 = section("c4-pick", "", "Six rules, then the step itself in a small phone. Tap it: it works for every addiction and sub group. The tap counter under it counts every tap and every box you type in.");
    C.rules.forEach(([t, x], i) => {
      const c = $("article", "p2-idea");
      c.append($("h3", "", i + 1 + ". " + t), $("p", "", x), nk("c4-rule-" + i));
      s2.append(c);
    });
    s2.append($("p", "p2-mine", 'The small phone that stood here (your note: "this looks worse than before") is gone. The working phones are now in the round-6 money block above, with the rules applied.'));
    root.append(s2);
    const s5 = section("c4-ch", "5 choices for you", "Nothing is picked. Tap one per question; tap again to undo.");
    C.choices.forEach((q) => {
      const c = $("article", "p2-idea c4-q");
      c.append($("h3", "", q.q));
      const g = $("div", "chips");
      q.opts.forEach(([v, l]) => {
        const b = $("button", "chip", l);
        b.type = "button";
        b.dataset.label = l;
        b.onclick = () => choose(q.k, v);
        pickEls.push([b, q.k, v]);
        g.append(b);
      });
      c.append(g, $("p", "p2-mine", q.lean), nk("c4-ch-" + q.k));
      s5.append(c);
    });
    s5.append($("p", "c4-dbn c4-small", ""));
    root.append(s5);
    root.append(big);
    host.prepend(root);
    paintPicks();
  }
  function zoom(src) {
    big.replaceChildren();
    const i = $("img", "");
    i.src = src;
    i.alt = "Screen, large";
    big.append(i, $("p", "", "Tap to close"));
    big.hidden = false;
  }
  render();
  let tries = 0;
  const iv = setInterval(() => {
    tries++;
    let h = null;
    try {
      h = typeof DB !== "undefined" ? DB : null;
    } catch (e) {
      h = null;
    }
    if (h) {
      clearInterval(iv);
      db = h;
      db.collection("c4pick").onSnapshot((s) => {
        s.docs.forEach((d) => {
          PICK[d.id] = d.data();
        });
        paintPicks();
      });
    } else if (tries > 40) clearInterval(iv);
  }, 500);
  return {};
})();
window.Loc = (() => {
  const C = D.v6.countries;
  const KEY2 = "qfloc";
  const subs = [];
  /**
   * THE COUNTRY, FROM THE CLOCK FIRST. The time zone says where the phone is; the language only says how its owner
   * likes to read. A Dane with an English (UK) phone has "en-GB" first and was shown pounds. So: a known zone wins,
   * then any other zone in Europe gets euros and any in the Americas dollars, and only with no zone at all does the
   * language decide.
   */
  const guess = () => {
    let tz = "";
    try {
      tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {
      tz = "";
    }
    const TZ = { "Europe/Copenhagen": "DK", "Europe/Stockholm": "SE", "Europe/Berlin": "DE", "Europe/Paris": "FR", "Europe/Madrid": "ES", "Atlantic/Canary": "ES", "Europe/Amsterdam": "NL", "Europe/London": "GB", "Europe/Belfast": "GB" };
    if (TZ[tz]) return TZ[tz];
    if (/^America\//.test(tz)) return "US";
    if (/^Europe\//.test(tz)) return "DE";
    const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    if (!tz) {
      for (const l of langs) {
        const r = (l.split("-")[1] || "").toUpperCase();
        if (C[r === "UK" ? "GB" : r]) return r === "UK" ? "GB" : r;
      }
    }
    for (const l of langs) {
      const b = l.split("-")[0];
      const BL = { da: "DK", sv: "SE", de: "DE", fr: "FR", es: "ES", nl: "NL" };
      if (BL[b]) return BL[b];
    }
    return "US";
  };
  let st = null;
  try {
    st = JSON.parse(localStorage.getItem(KEY2) || "null");
  } catch (e) {
    st = null;
  }
  // A guess is made again on every visit (an older guess may have come from the language); only a pick sticks.
  if (!st || !C[st.country] || st.guessed) st = { country: guess(), units: st && st.units === "imperial" ? "imperial" : "metric", guessed: true };
  const save3 = () => {
    try {
      localStorage.setItem(KEY2, JSON.stringify(st));
    } catch (e) {
    }
  };
  /**
   * THE COUNTRY OF THE CONNECTION beats the clock's guess (app/api/quit/country/route.ts): asked once per visit, used
   * only while the country is still a guess and only for a country we have prices for. Elsewhere the clock's guess
   * (euros in Europe, dollars otherwise) stays. A pick by hand is never overwritten.
   */
  if (st.guessed && typeof fetch === "function") {
    fetch("/api/quit/country", { credentials: "same-origin" }).then((r) => r.ok ? r.json() : null).then((j) => {
      const c = j && j.country;
      if (!st.guessed || !c || !C[c] || c === st.country) return;
      st.country = c;
      save3();
      change();
    }).catch(() => {
    });
  }
  const info = () => C[st.country];
  const fmtOf = () => {
    try {
      return new Intl.NumberFormat(info().locale, { style: "currency", currency: info().cur, maximumFractionDigits: 2 });
    } catch (e) {
      return null;
    }
  };
  const money = (n) => {
    if (n == null || Number.isNaN(n)) return "–";
    const f = info();
    let o;
    try {
      o = new Intl.NumberFormat(f.locale, { style: "currency", currency: f.cur, minimumFractionDigits: Math.abs(n) >= 100 ? 0 : 2, maximumFractionDigits: Math.abs(n) >= 100 ? 0 : 2 }).format(n);
    } catch (e) {
      o = f.sym + n.toFixed(2);
    }
    return o;
  };
  const sym = () => info().sym;
  const PR = D.v6.prices || {};
  const price = (key) => {
    const c = PR[st.country];
    return c && c[key] || null;
  };
  const units = () => st.units;
  const grams = (g) => st.units === "imperial" ? (g / 28.35).toFixed(g >= 28 ? 1 : 2) + " oz" : g + " g";
  const change = () => subs.forEach((f) => f());
  const set = (o) => {
    Object.assign(st, o, { guessed: false });
    save3();
    change();
  };
  /**
   * "[Denmark · kr]": the country pick on the money screens (his ask, 2026-12-22: "a country box,
   * so they can choose it and the input changes"). What the switch does to the amounts: the subscriber below.
   */
  function countryEl() {
    const w = document.createElement("span");
    w.className = "loc-line";
    const sel = document.createElement("select");
    sel.setAttribute("data-testid", "loc-country");
    // The box shows the country and its money ("Denmark · kr"), which says what it is; the words are for screen readers.
    sel.setAttribute("aria-label", "Prices in");
    Object.keys(C).forEach((k) => {
      const o = document.createElement("option");
      o.value = k;
      o.textContent = C[k].name + " · " + C[k].sym;
      sel.append(o);
    });
    sel.value = st.country;
    sel.onchange = () => set({ country: sel.value });
    subs.push(() => {
      sel.value = st.country;
    });
    w.append(sel);
    return w;
  }
  function switchEl() {
    const w = document.createElement("div");
    w.className = "loc-sw";
    w.setAttribute("role", "group");
    w.setAttribute("aria-label", "Country and units");
    const lab = document.createElement("span");
    lab.textContent = "Prices for";
    const sel = document.createElement("select");
    sel.setAttribute("aria-label", "Country");
    sel.setAttribute("data-testid", "loc-country");
    Object.keys(C).forEach((k) => {
      const o = document.createElement("option");
      o.value = k;
      o.textContent = C[k].name + " · " + C[k].sym;
      if (k === st.country) o.selected = true;
      sel.append(o);
    });
    sel.onchange = () => set({ country: sel.value });
    const u = document.createElement("button");
    u.type = "button";
    u.className = "loc-u";
    u.setAttribute("data-testid", "loc-units");
    u.setAttribute("aria-label", "Units");
    const paint = () => {
      u.textContent = st.units === "metric" ? "Metric (g, ml)" : "Imperial (oz)";
      u.setAttribute("aria-pressed", String(st.units === "imperial"));
      sel.value = st.country;
    };
    u.onclick = () => set({ units: st.units === "metric" ? "imperial" : "metric" });
    paint();
    subs.push(paint);
    w.append(lab, sel, u);
    if (st.guessed) {
      const g = document.createElement("small");
      g.textContent = "We guessed this from your browser.";
      w.append(g);
      subs.push(() => g.remove());
    }
    return w;
  }
  /**
   * A NEW COUNTRY MOVES THE EXAMPLE AMOUNTS, NOT THE TYPED ONES (his ask, 2026-12-22: "so they can choose it and the
   * input changes"). An amount still on the old country's typical spend (data/add.json, "day") becomes the new
   * country's; one the person typed stays. This used to empty every amount.
   */
  setTimeout(() => {
    let last = st.country;
    subs.push(() => {
      const before = last;
      last = st.country;
      try {
        if (before !== st.country && S.amt) {
          (A().prods || []).forEach((p) => {
            const m = S.amt[p.id];
            if (!m || !p.day) return;
            if (m.spend == null || m.spend === p.day[before]) m.spend = p.day[st.country] == null ? null : p.day[st.country];
          });
        }
        draw2();
      } catch (e) {
      }
    });
  }, 0);
  return { country: () => st.country, name: () => info().name, cur: () => info().cur, sym, money, price, units, grams, set, switchEl, countryEl, on: (f) => subs.push(f), info };
})();
