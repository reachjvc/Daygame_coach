/* eslint-disable */
window.Cost6 = (() => {
  const host = document.getElementById("p2");
  const M = window.MV;
  if (!host || !M || !window.Loc || !window.V6) return {};
  const { btn, skeleton, nk } = M;
  const mk = V6.mk;
  const WK = 52 / 12;
  const num = (s) => {
    s = String(s).trim().replace(/\s/g, "");
    if (!s) return null;
    if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(",", ".");
    return /^(\d+\.?\d*|\.\d+)$/.test(s) ? parseFloat(s) : NaN;
  };
  const r2 = (n) => Math.round(n * 100) / 100;
  const eighth = () => {
    const a = Loc.price("weed_eighth");
    if (a) return r2(a.typ);
    const b = Loc.price("weed_g");
    return b ? r2(b.typ * 3.5) : null;
  };
  const six = () => {
    const a = Loc.price("beer_shop_6pack");
    if (a) return r2(a.typ);
    const b = Loc.price("beer_shop_050");
    return b ? r2(b.typ * 6) : null;
  };
  const pr = (key, mult) => {
    const r = Loc.price(key);
    return r && r.typ != null ? r2(r.typ * (mult || 1)) : null;
  };
  const srcLine = (key) => {
    const r = Loc.price(key);
    const p = mk("p", "small c6-src");
    if (!r) {
      p.textContent = "No price found for " + Loc.name() + " yet. Type what you pay.";
      return p;
    }
    p.append(document.createTextNode("Typical in " + Loc.name() + ": " + Loc.money(r.typ) + (r.low != null && r.high != null ? " (" + Loc.money(r.low) + " to " + Loc.money(r.high) + ")" : "") + (r.unit ? " for " + r.unit : "") + " · "));
    const a = mk("a", "", r.src || "source");
    if (r.url) {
      a.href = r.url;
      a.target = "_blank";
      a.rel = "noopener";
    }
    p.append(a, document.createTextNode((r.kind ? " · " + r.kind : "") + (r.date ? " · read " + r.date : "")));
    if (r.flag && r.note) p.append(mk("span", "c6-flag", " Note: " + r.note.slice(0, 160) + (r.note.length > 160 ? "…" : "")));
    return p;
  };
  const U = () => Loc.units();
  const VARS = { nicotine: [{ id: "n1", name: "Packs a week, price of a pack", how: '"At most, how many packs do you smoke in a week?" and what one pack costs. Both boxes filled with typical numbers.', pro: "How people think about it: you buy packs.", con: "Someone who counts cigarettes has to divide.", rows: [{ t: "num", k: "packs", label: "At most, how many packs do you smoke in a week?", def: () => 4, suf: "packs" }, { t: "money", k: "pack", label: "One pack (20) costs", pk: "cig_pack20" }], calc: (g) => g("packs") * g("pack") }, { id: "n2", name: "Cigarettes a day, price of a pack (20 pre-picked)", how: '"How many cigarettes a day?" plus the price of a pack. The pack size is already on 20, the usual one, and can be changed.', pro: "Matches people who count cigarettes. 20 is right for most.", con: "A pre-picked size is a guess for someone with packs of 25 or 10.", rows: [{ t: "num", k: "cigs", label: "How many cigarettes a day?", def: () => 10, suf: "a day" }, { t: "money", k: "pack", label: "One pack costs", pk: "cig_pack20" }, { t: "chips", k: "size", label: "Cigarettes in a pack", opts: [["10", 10], ["20", 20], ["25", 25]], def: 20 }], calc: (g) => g("cigs") * 7 * g("pack") / g("size") }, { id: "n3", name: "Cigarettes a day, pack size not picked", how: "", pro: "Nothing is picked for him.", con: "One more tap for the many who have 20.", rows: [{ t: "num", k: "cigs", label: "How many cigarettes a day?", def: () => 10, suf: "a day" }, { t: "money", k: "pack", label: "One pack costs", pk: "cig_pack20" }, { t: "chips", k: "size", label: "Cigarettes in a pack", opts: [["10", 10], ["20", 20], ["25", 25]], def: null }], calc: (g) => g("cigs") * 7 * g("pack") / g("size") }, { id: "n4", name: "Roll-ups: a pouch, how long it lasts (nothing pre-picked)", how: '"What does a pouch of tobacco cost?" and "how long does one last you?". Papers and filters as an extra line.', pro: "Roll-up smokers buy pouches, not cigarettes.", con: '"How long does it last" is harder to answer than "how many a day".', rows: [{ t: "money", k: "pouch", label: "One 30 g pouch costs", pk: "roll_30g" }, { t: "chips", k: "last", label: "One pouch lasts me", opts: [["1 day", 1], ["2 days", 2], ["3 to 4 days", 3.5], ["A week", 7]], def: null }, { t: "money", k: "papers", label: "Papers and filters, one pack costs (extra)", pk: "papers", opt: true }, { t: "chips", k: "plast", label: "A pack of papers lasts me (extra)", opts: [["A week", 7], ["2 weeks", 14], ["A month", 30]], def: null, opt: true }], calc: (g) => g("pouch") * 7 / g("last") + (g("papers") != null && g("plast") ? g("papers") * 7 / g("plast") : 0) }, { id: "n8", name: 'Roll-ups, "lasts" pre-picked (3 to 4 days)', how: 'The same as N4, but the "one pouch lasts me" chip is already on 3 to 4 days, so the total shows at once.', pro: "Fewer taps; 3 to 4 days is the usual for a 30 g pouch.", con: "A pre-picked guess for someone who rolls thinner or fatter.", rows: [{ t: "money", k: "pouch", label: "One 30 g pouch costs", pk: "roll_30g" }, { t: "chips", k: "last", label: "One pouch lasts me", opts: [["1 day", 1], ["2 days", 2], ["3 to 4 days", 3.5], ["A week", 7]], def: 3.5 }], calc: (g) => g("pouch") * 7 / g("last") }, { id: "n5", name: "Vape: pick the kind first, then its own questions", how: "Disposable, pods or a bottle: each has its own calculator. Nothing is pre-picked.", pro: "Not everyone uses a disposable; each kind is asked the way it is bought.", con: "One more tap before the numbers.", kind: true, kinds: [["Disposable", "disp", [{ t: "num", k: "n", label: "At most, how many disposables a week?", def: () => 1, suf: "a week" }, { t: "money", k: "p", label: "One disposable costs", pk: "vape_disposable" }], (g) => g("n") * g("p")], ["Pods", "pods", [{ t: "num", k: "n", label: "At most, how many packs of pods a week?", def: () => 1, suf: "a week" }, { t: "money", k: "p", label: "One pack of pods costs", pk: "vape_pods" }], (g) => g("n") * g("p")], ["Bottle", "liq", [{ t: "num", k: "n", label: "At most, how many bottles (50 to 60 ml) a month?", def: () => 1, suf: "a month" }, { t: "money", k: "p", label: "One 50 to 60 ml bottle costs", pk: "eliquid_50ml" }], (g) => g("n") * g("p") / WK]] }, { id: "n6", name: "Pouches and snus: cans a week", how: '"At most, how many cans a week?" and the price of a can.', pro: "The way they are bought.", con: "Pouches and snus differ in price; one box for both is a blur.", rows: [{ t: "num", k: "cans", label: "At most, how many cans a week?", def: () => 4, suf: "cans" }, { t: "money", k: "can", label: "One can costs", pk: "pouch_can" }], calc: (g) => g("cans") * g("can") }, { id: "n7", name: "One box: what you spend a week", how: "", pro: "Fewest taps; fine for people who just know.", con: "The number is a guess; there is nothing to check it against.", rows: [{ t: "money", k: "wk", label: "I spend about … a week", def: () => pr("cig_pack20", 4), pk: "cig_pack20" }], calc: (g) => g("wk"), note: "typical: 4 packs of 20", pk: "cig_pack20" }], alcohol: [{ id: "a1", name: "How often you buy, and for how much", how: '"How many times a week do you buy alcohol?" and "about how much each time?" (filled with the cost of a six-pack).', pro: "Two easy questions; people remember shopping trips.", con: "", rows: [{ t: "num", k: "t", label: "I buy alcohol about … times a week", def: () => 2, suf: "times" }, { t: "money", k: "each", label: "and spend about … each time", def: () => six(), pk: "beer_shop_6pack", note: "typical: a six-pack of beer" }], calc: (g) => g("t") * g("each") }, { id: "a2", name: "Average weekly spend", how: 'One box: "on average, what do you spend on alcohol in a week?" Filled with six beers and a bottle of wine.', pro: "Fastest. Your note: weekly spend is fine for drinking.", con: "A guess; some under-count.", rows: [{ t: "money", k: "wk", label: "On average I spend … on alcohol a week", def: () => {
    const a = six(), b = pr("wine_bottle", 1);
    return a != null && b != null ? r2(a + b) : null;
  }, pks: [() => Loc.price("beer_shop_6pack") ? "beer_shop_6pack" : "beer_shop_050", "wine_bottle"], note: "typical: six beers and a bottle of wine" }], calc: (g) => g("wk") }, { id: "a3", name: "Shop and bar, asked separately", how: "Two blocks: at home or from the shop (times a week and what each costs) and going out (nights a week and what a night costs).", pro: "Your point: what you buy yourself and what you buy at the bar differ. Each gets its own cost.", con: "Two blocks, the most boxes; people who never go out fill only one.", rows: [{ t: "note", text: "At home, from the shop" }, { t: "num", k: "t1", label: "Times I buy a week", def: () => 2, suf: "times" }, { t: "money", k: "e1", label: "Spend each time", def: () => six(), pk: "beer_shop_6pack", note: "typical: a six-pack" }, { t: "note", text: "Going out" }, { t: "num", k: "t2", label: "Nights out a week", def: () => 1, suf: "nights" }, { t: "money", k: "e2", label: "A night costs about", def: () => pr("beer_bar_050", 4), pk: "beer_bar_050", note: "typical: 4 beers in a bar" }], calc: (g) => g("t1") * g("e1") + g("t2") * g("e2") }], weed: [{ id: "w1", name: "How often you buy, and for how much (with the extras)", how: '"How many times a month do you buy?" and "how much each time?" Rolling papers and filters as an extra line.', pro: "Matches how people buy; the extras (papers, filters) you pointed out are counted.", con: "Prices differ most between legal and street markets.", rows: [{ t: "num", k: "t", label: "I buy about … times a month", def: () => 2, suf: "times" }, { t: "money", k: "each", label: "and spend about … each time", def: () => eighth(), pk: () => Loc.price("weed_eighth") ? "weed_eighth" : "weed_g", note: "typical: 3.5 g" }, { t: "money", k: "papers", label: "Papers and filters, a pack costs (extra)", pk: "weed_papers", opt: true }, { t: "chips", k: "plast", label: "A pack lasts me (extra)", opts: [["A week", 7], ["2 weeks", 14], ["A month", 30]], def: null, opt: true }], calc: (g) => g("t") * g("each") / WK + (g("papers") != null && g("plast") ? g("papers") * 7 / g("plast") : 0) }, { id: "w2", name: "Average weekly spend", how: "", pro: "Fastest.", con: "A guess.", rows: [{ t: "money", k: "wk", label: "On average I spend … on weed a week", def: () => {
    const e = eighth();
    return e == null ? null : r2(e / 2);
  }, pk: () => Loc.price("weed_eighth") ? "weed_eighth" : "weed_g", note: "typical: about 1.75 g a week" }], calc: (g) => g("wk") }, { id: "w3", name: "By the weight (grams, ounces only if switched)", how: '"At most, how much do you use in a week?" in grams, times the price per gram. The unit follows the switch at the top.', pro: "", con: "People forget how much they buy; a gram is not a feeling.", rows: [{ t: "num", k: "g", label: "At most, how much do you use in a week?", def: () => 3.5, suf: "grams", unit: "g" }, { t: "money", k: "pg", label: "One gram costs", pk: "weed_g" }], calc: (g) => g("g") * g("pg") }], gambling: [{ id: "g1", name: "Money put in a week", how: '"How much money goes in a week?" (deposits, tickets, buy-ins, not single bets) with a link "I also take money out".', pro: "", con: "People who win and lose can think it is zero.", rows: [{ t: "money", k: "wk", label: "Money that goes in each week", def: () => null }, { t: "note2", text: "No typical number is filled in: the real numbers I found (regulators of the UK, Germany, France, Spain, Netherlands, Denmark, Sweden) measure different things (money lost or money put in, per adult or per player), so one number would mislead. See the price table." }, { t: "out", k: "out" }], calc: (g) => g("wk") - (g("out") || 0) > 0 ? g("wk") : g("wk") }] };
  function phone(add, v) {
    const sk = skeleton({ tile: add, it: add.toLowerCase() }, "tool");
    sk.body.replaceChildren();
    sk.row.querySelector(".brand b") && (sk.row.querySelector(".brand b").textContent = "Quit " + add.toLowerCase());
    sk.h.querySelector(".phname b") && (sk.h.querySelector(".phname b").textContent = "How much");
    const SRC = /* @__PURE__ */ new Set();
    const srcBox = mk("div", "c6-srcbox");
    const S2 = { vals: {}, taps: 0, typed: /* @__PURE__ */ new Set(), kind: null, own: false, per: "week", outOpen: false, wk: null };
    const body = sk.body;
    const rowsOf = () => v.kind ? S2.kind ? v.kinds.find((x) => x[1] === S2.kind)[2] : [] : v.rows;
    const calcOf = () => v.kind ? v.kinds.find((x) => x[1] === S2.kind)[3] : v.calc;
    const get = (r) => {
      if (S2.vals[r.k] !== void 0) return S2.vals[r.k];
      if (r.t === "money") return r.def ? r.def() : r.pk ? pr(r.pk) : null;
      return r.def ? typeof r.def === "function" ? r.def() : r.def : null;
    };
    const g = (k) => {
      const r = rowsOf().find((x2) => x2.k === k);
      if (!r) return null;
      const x = get(r);
      return x;
    };
    const tap = () => {
      S2.taps++;
      tapEl.textContent = "Taps and typed boxes so far: " + S2.taps;
    };
    const tapEl = mk("p", "c4-taps small");
    tapEl.textContent = "Taps and typed boxes so far: 0";
    function input(r) {
      const w = mk("label", "c4-in");
      if (r.t === "money") w.append(mk("span", "", Loc.sym()));
      const i = mk("input");
      i.type = "text";
      i.inputMode = "decimal";
      i.autocomplete = "off";
      const val = get(r);
      i.value = val == null ? "" : String(val).replace(".", Loc.info().locale.startsWith("en") ? "." : ",");
      i.setAttribute("aria-label", r.label);
      i.addEventListener("focus", () => {
        if (!S2.typed.has(r.k)) {
          S2.typed.add(r.k);
          tap();
        }
      });
      i.addEventListener("input", () => {
        const n = num(i.value);
        i.setAttribute("aria-invalid", String(Number.isNaN(n)));
        S2.vals[r.k] = Number.isNaN(n) ? void 0 : n;
        paintOut();
      });
      w.append(i);
      if (r.suf) w.append(mk("span", "c4-suf", r.t === "num" && r.unit === "g" && U() === "imperial" ? "g (" + Loc.grams(num(i.value) || 0) + ")" : r.suf));
      return w;
    }
    const out = mk("p", "c4-say c6-out");
    out.setAttribute("aria-live", "polite");
    function paintOut() {
      let w = null;
      if (S2.own) {
        const x = S2.vals.own;
        w = x != null && !Number.isNaN(x) ? x / (S2.per === "month" ? WK : 1) : null;
      } else {
        try {
          const need = rowsOf().filter((r) => r.t !== "note" && r.t !== "note2" && r.t !== "out" && !r.opt);
          w = v.kind && !S2.kind || need.some((r) => get(r) == null || Number.isNaN(get(r))) ? null : calcOf()(g);
        } catch (e) {
          w = null;
        }
      }
      if (w == null || !Number.isFinite(w) || w < 0) {
        out.textContent = v.kind && !S2.kind && !S2.own ? "Pick the kind first." : "Fill in the boxes to see the cost.";
        out.classList.remove("ok");
        return;
      }
      out.classList.add("ok");
      out.textContent = "About " + Loc.money(w) + " a week · " + Loc.money(w * WK) + " a month · " + Loc.money(w * 52) + " a year";
    }
    function paint() {
      SRC.clear();
      srcBox.replaceChildren();
      body.replaceChildren();
      body.append(mk("p", "mv-kick", "What it costs you"), mk("h3", "", "How much, and what does it cost?"));
      if (S2.own) {
        body.append(mk("p", "c4-say", "What does it cost you?"));
        const r = { k: "own", t: "money", label: "What this costs you", def: null };
        body.append(input(r));
        const ch = mk("div", "chips");
        [["a week", "week"], ["a month", "month"]].forEach(([l, k]) => {
          const b = btn("chip", l, "", () => {
            S2.per = k;
            tap();
            paint();
          });
          b.setAttribute("aria-pressed", String(S2.per === k));
          ch.append(b);
        });
        body.append(ch);
        const back = btn("c4-link", "← Back to the questions", "", () => {
          S2.own = false;
          tap();
          paint();
        });
        body.append(back);
      } else {
        if (v.kind) {
          body.append(mk("p", "c4-say", "How do you vape?"));
          const ch = mk("div", "chips");
          v.kinds.forEach(([l, k]) => {
            const b = btn("chip", l, "", () => {
              S2.kind = k;
              S2.vals = {};
              tap();
              paint();
            });
            b.setAttribute("aria-pressed", String(S2.kind === k));
            b.setAttribute("data-testid", "c6-kind-" + k);
            ch.append(b);
          });
          body.append(ch);
        }
        rowsOf().forEach((r) => {
          if (r.t === "note") {
            body.append(mk("p", "c6-grp", r.text));
            return;
          }
          if (r.t === "note2") {
            body.append(mk("p", "small c6-src", r.text));
            return;
          }
          if (r.t === "out") {
            if (!S2.outOpen) {
              const b = btn("c4-link", "I also take money out", "", () => {
                S2.outOpen = true;
                tap();
                paint();
              });
              body.append(b);
            } else {
              body.append(mk("p", "c4-say", "Money I take back out, same week:"));
              const rr = { k: "out", t: "money", label: "Money out", def: null };
              body.append(input(rr), mk("p", "c4-small small", "We never count below zero."));
            }
            return;
          }
          const d = mk("div", "c4-card");
          d.append(mk("span", "c4-q", r.label));
          if (r.t === "chips") {
            const ch = mk("div", "chips");
            const cur2 = S2.vals[r.k] !== void 0 ? S2.vals[r.k] : r.def;
            r.opts.forEach(([l, val]) => {
              const b = btn("chip", l, "", () => {
                S2.vals[r.k] = cur2 === val ? null : val;
                tap();
                paint();
              });
              b.setAttribute("aria-pressed", String(cur2 === val));
              ch.append(b);
            });
            d.append(ch);
          } else {
            d.append(input(r));
            if (r.t === "money" && (r.pk || r.pks)) {
              (r.pks || [r.pk]).forEach((k) => {
                const key = typeof k === "function" ? k() : k;
                if (key && !SRC.has(key)) {
                  SRC.add(key);
                  srcBox.append(srcLine(key));
                }
              });
            }
            if (r.note) d.append(mk("p", "small c6-src", "Filled with " + r.note + ". Change it."));
          }
          body.append(d);
        });
        body.append(btn("c4-link", "Or just type what this costs you", "", () => {
          S2.own = true;
          tap();
          paint();
        }));
      }
      body.append(out, tapEl);
      paintOut();
    }
    Loc.on(() => {
      S2.vals = {};
      paint();
    });
    paint();
    const wrap = mk("div", "c6-wrap");
    wrap.append(sk.ph, mk("p", "small c6-srchd", "Where these prices come from (review only, not in the app):"), srcBox);
    return wrap;
  }
  const root = mk("div", "mv-root v6-root c6-root");
  const hd = mk("div", "p2-head");
  hd.id = "c6-money";
  hd.append(mk("p", "p2-k", "Part 2 · round 6 · the money step"), mk("h1", "", "How much, and what it costs: the variants you asked for"), mk("p", "", 'From your notes on the money screens: price per pack, "at most, how much do you use in a week" with typical numbers already in the boxes, weekly spend for vaping, gambling and drinking, a vape type that leads to its own calculator, alcohol at home versus out, weed with papers, and alcohol and weed both ways (how often you buy and for how much, versus one weekly average). Every phone below works. The prices are real ones with a source, for the country you pick; the switch changes currency and units (metric, no ounces unless you flip it). Your 👍 stay as they are below.'));
  root.append(hd);
  const sw = mk("div", "c6-switch");
  sw.append(Loc.switchEl());
  root.append(sw);
  root.append(mk("p", "p2-mine", "These small phones show only the content of the money screen, so you can compare the ways. They are not the finished screen: the one you pick goes into the real phone above, with the warrior, XP, coins and Back/Next, in the next version. The phone above already follows the country switch for its prices."));
  const tabs = mk("div", "mv-stage");
  const area = mk("div", "c6-area");
  let cur = "nicotine";
  const ADDS = [["nicotine", "Nicotine"], ["alcohol", "Alcohol"], ["weed", "Weed"], ["gambling", "Gambling"]];
  function paintArea() {
    area.replaceChildren();
    const g = mk("div", "p2-grid mv-grid");
    const nm = ADDS.find((a) => a[0] === cur)[1];
    VARS[cur].forEach((v) => {
      const c = mk("article", "p2-card");
      c.append(mk("h3", "", v.id.toUpperCase() + " · " + v.name), mk("p", "", v.how), phone(nm, v), mk("p", "small", "Good: " + v.pro), mk("p", "small", "Watch out: " + v.con), nk("v6-c6-" + v.id));
      g.append(c);
    });
    area.append(g, V6.pick("c6-pick-" + cur, "Which way do we build for " + nm.toLowerCase() + "? (tap every one you like)", VARS[cur].map((v) => ({ k: v.id, label: v.id.toUpperCase() + " · " + v.name })), cur === "alcohol" ? "" : cur === "nicotine" ? "" : null, true));
  }
  ADDS.forEach(([k, t]) => {
    const b = btn("", t, "", () => {
      cur = k;
      [...tabs.children].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      paintArea();
    });
    b.setAttribute("aria-pressed", String(k === cur));
    b.setAttribute("data-testid", "c6-tab-" + k);
    tabs.append(b);
  });
  Loc.on(() => {
    paintArea();
  });
  root.append(tabs, area);
  paintArea();
  const PL = [["Nicotine", [["cig_pack20", "Cigarettes, pack of 20"], ["roll_30g", "Rolling tobacco, 30 g pouch"], ["roll_50g", "Rolling tobacco, 50 g pouch"], ["papers", "Rolling papers, one pack"], ["filters", "Filters, one pack"], ["cigarillo", "Cigarillo, one"], ["cigar", "Cigar, one"], ["pipe_50g", "Pipe tobacco, 50 g"], ["heated_20", "Heated tobacco sticks, 20"], ["vape_disposable", "Disposable vape"], ["vape_pods", "Pods, one pack"], ["eliquid_10ml", "E-liquid, 10 ml"], ["eliquid_50ml", "E-liquid, 50 to 60 ml bottle"], ["pouch_can", "Nicotine pouches, one can"], ["snus_can", "Snus, one can"], ["hookah_tobacco_50g", "Hookah tobacco, 50 g"]]], ["Weed", [["weed_g", "Flower, 1 g"], ["weed_eighth", "Flower, 3.5 g"], ["weed_28g", "Flower, 28 g"], ["weed_preroll", "Pre-roll"], ["weed_cart", "Vape cartridge"], ["weed_edible", "Edibles (as listed)"], ["weed_dab_g", "Concentrate, 1 g"], ["weed_papers", "Papers and tips"]]], ["Alcohol", [["beer_shop_050", "Beer from the shop, 0.5 l"], ["beer_shop_6pack", "Beer, six-pack"], ["wine_bottle", "Wine, bottle (0.75 l)"], ["spirits_bottle", "Spirits, bottle (0.7 l)"], ["whisky_bottle", "Whisky, bottle (0.7 l)"], ["cider_shop", "Cider from the shop (as listed)"], ["beer_bar_050", "Beer in a bar (size as listed)"], ["wine_bar", "Wine in a bar, glass (size as listed)"], ["cocktail_bar", "Cocktail in a bar"], ["shot_bar", "Shot in a bar"]]], ["Gambling and gaming", [["gamble_week", "Typical weekly money put in (gambling)"], ["gaming_month", "Typical monthly spend (gaming)"]]]];
  const ptab = mk("section", "p2-sec");
  ptab.id = "c6-prices";
  function paintPrices() {
    ptab.replaceChildren(mk("h2", "", "The price table: " + Loc.name()), mk("p", "p2-intro", 'Every price the screens fill in comes from here, for the country in the switch above. Each has its source, what kind of source it is (official numbers beat a shop page, a shop page beats a crowd list) and the day it was read. Prices change; a row that says "not found yet" stays empty on the screens, you type it. Table built ' + (D.v6.pricesBuilt || "") + "."));
    PL.forEach(([g, items]) => {
      ptab.append(mk("h3", "c6-gt", g));
      const t = mk("table", "v6-tab c6-ptab");
      const th = mk("tr");
      ["Product", "Typical", "Range", "Source"].forEach((x) => th.append(mk("th", "", x)));
      t.append(th);
      items.forEach(([k, lab]) => {
        const r = Loc.price(k);
        const tr = mk("tr");
        tr.append(mk("td", "", lab));
        if (!r) {
          const td = mk("td", "", k === "gamble_week" || k === "gaming_month" ? "not filled in on purpose: the numbers found measure different things (loss or stake, per adult or per player)" : "not found yet");
          td.colSpan = 3;
          td.className = "c6-nf";
          tr.append(td);
        } else {
          tr.append(mk("td", "", Loc.money(r.typ)), mk("td", "", r.low != null && r.high != null ? Loc.money(r.low) + " to " + Loc.money(r.high) : ""), (() => {
            const td = mk("td");
            const a = mk("a", "", r.src || "source");
            if (r.url) {
              a.href = r.url;
              a.target = "_blank";
              a.rel = "noopener";
            }
            td.append(a, document.createTextNode(" · " + (r.kind || "") + " · " + (r.date || "") + (r.unit ? " · for " + r.unit : "")));
            if (r.flag && r.note) td.append(mk("span", "c6-flag", " Note: " + r.note.slice(0, 140) + (r.note.length > 140 ? "…" : "")));
            return td;
          })());
        }
        t.append(tr);
      });
      ptab.append(t);
    });
    ptab.append(nk("v6-prices", true));
  }
  Loc.on(paintPrices);
  paintPrices();
  root.append(ptab);
  const big = mk("div", "c4-big");
  big.hidden = true;
  big.onclick = () => {
    big.hidden = true;
  };
  document.body.append(big);
  const zoom = (src) => {
    big.replaceChildren();
    const i = mk("img");
    i.src = src;
    i.alt = "Capture, large";
    big.append(i, mk("p", "", "Tap to close"));
    big.hidden = false;
  };
  const shotCard = (it, key) => {
    const c = mk("article", "p2-card c6-comp");
    const h = mk("h3");
    const a = mk("a", "", it.name);
    a.href = it.url;
    a.target = "_blank";
    a.rel = "noopener";
    h.append(a);
    c.append(h);
    const f = mk("figure", "c4-fig");
    const m = mk("img", "c4-shot");
    m.src = it.img;
    m.alt = it.name;
    m.loading = "lazy";
    m.onclick = () => zoom(it.img);
    f.append(m);
    c.append(f);
    c.append(mk("p", "small", (it.place ? it.place + " · " : "") + (it.addictions || []).join(", ")));
    if (it.asks && it.asks.length) c.append(mk("p", "small", "Asks: " + it.asks.join(" · ")));
    if (it.shows) c.append(mk("p", "small", "Shows: " + it.shows));
    if (it.better) c.append(mk("p", "p2-mine", "" + it.better));
    if (it.what) c.append(mk("p", "small", it.what));
    c.append(nk(key));
    return c;
  };
  const caps = D.v6.caps || { items: [] };
  const s7 = mk("section", "p2-sec");
  s7.id = "c6-caps";
  s7.append(mk("h2", "", "The three you asked to see in full"), mk("p", "p2-intro", 'Your notes: "I would like to see more of this app, so I can see it more fully, i.e. what it ends up showing" (Habit Doom), "I dont see it from your picture here" (GambleAware), "I also need to see more, this is also a logical variant to have, which I want to test out" (Alcohol Change UK typical week). Captures taken new on ' + (caps.taken || "5 Dec") + ". Tap a picture to see it large."));
  if (caps.items.length) {
    const g = mk("div", "p2-grid mv-grid");
    caps.items.forEach((it, i) => g.append(shotCard(it, "v6-cap-" + i)));
    s7.append(g);
  } else s7.append(mk("p", "p2-mine", "Captures not ready yet."));
  s7.append(nk("v6-caps", true));
  root.append(s7);
  const comp = D.v6.comp;
  const s8 = mk("section", "p2-sec");
  s8.id = "c6-comp";
  s8.append(mk("h2", "", "How others do the money screen: " + comp.items.length + " real ones"), mk("p", "p2-intro", "Picked from the research chat's list (" + comp.total_records + " tools found, " + comp.walked_with_shots + " walked through with a real screen; taken " + comp.taken + "). Grouped by the way they ask. Each has its link and a real capture; tap a picture to see it large. Your 👍 at the end of this section is what lets me drop it from the next page."));
  const by = {};
  comp.items.forEach((it) => {
    (by[it.groupTitle] = by[it.groupTitle] || []).push(it);
  });
  Object.keys(by).forEach((t) => {
    s8.append(mk("h3", "c6-gt", t));
    const g = mk("div", "p2-grid mv-grid");
    by[t].forEach((it) => g.append(shotCard(it, "v6-comp-" + it.src.replace(/\W+/g, "-"))));
    s8.append(g);
  });
  s8.append(mk("p", "p2-mine", "Not finished (goes on the next version's list): the research chat's wider round (coaches, forums, creators, other countries) is still running, and " + (comp.total_records - comp.walked_with_shots) + " of its records were only read from a search or a store page, not walked through. I will add what it finds. Prices of the tools themselves are not part of this."));
  s8.append(mk("p", "p2-lab", "Your 👍 on this whole competitors section"), nk("v6-comp", true));
  root.append(s8);
  const mvr = host.querySelector(".mv-root:not(.v6-root):not(.c6-root)");
  host.prepend(root);
  window.Cost6Root = root;
  return { VARS, root };
})();
window.LookHere = (() => {
  const ITEMS = { scale: ["v6-scale", "Question 1: how the 1 to 5 scale looks", "6 designs, one is your belief bar"], oq: ["oq", "Questions 2 to 8: names and wordings", "the 7 choices from the Beliefs page"] };
  const EXT = {};
  const BY = { g: ["scale", "oq"], og: ["scale", "oq"], bgot: ["oq"] };
  const land = (el) => {
    const t0 = performance.now();
    let ok = 0;
    const tick = () => {
      const top = el.getBoundingClientRect().top;
      if (Math.abs(top - 8) > 4) {
        ok = 0;
        window.scrollBy(0, top - 8);
      } else ok++;
      if (ok < 6 && performance.now() - t0 < 4e3) requestAnimationFrame(tick);
    };
    tick();
  };
  const dev2 = document.getElementById("dev");
  if (!dev2) return null;
  const box = document.createElement("div");
  box.className = "lh";
  box.dataset.testid = "look-here";
  box.setAttribute("data-testid", "look-here");
  dev2.after(box);
  const extLink = (k) => {
    const [href, t, sub] = EXT[k];
    const a = document.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    a.className = "lh-a";
    const b = document.createElement("b");
    b.textContent = t + " ↗";
    const sp = document.createElement("span");
    sp.textContent = sub;
    a.append(b, sp);
    return a;
  };
  const link = (k) => {
    const [id, t, sub] = ITEMS[k];
    const a = document.createElement("a");
    a.href = "#" + id;
    a.className = "lh-a";
    const b = document.createElement("b");
    b.textContent = t;
    const s = document.createElement("span");
    s.textContent = sub;
    a.append(b, s);
    a.onclick = (e) => {
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      land(el);
    };
    return a;
  };
  return function(base) {
    const here = (BY[base] || []).filter((k) => EXT[k] || document.getElementById(ITEMS[k][0]));
    box.replaceChildren();
    const h = document.createElement("p");
    h.className = "lh-h";
    h.textContent = here.length ? "To judge on this screen (scroll down, or tap):" : "Nothing to choose on this screen. All choices of this round:";
    box.append(h);
    const list = here.length ? here : Object.keys(ITEMS).filter((k) => document.getElementById(ITEMS[k][0]));
    const row = document.createElement("div");
    row.className = "lh-row" + (here.length ? "" : " lh-all");
    list.forEach((k) => row.append(EXT[k] ? extLink(k) : link(k)));
    box.append(row);
  };
})();
const B7 = D.book7 || { texts: {} };
const SCALE7 = ["Disagree strongly", "Disagree", "Neither", "Agree", "Agree strongly"];
const asParas = (t) => (Array.isArray(t) ? t : String(t || "").split(/\n{2,}/)).filter((p) => p && p.trim());
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
let jov = null;
const devTop = () => {
  const d = document.getElementById("dev");
  if (d) {
    const t = d.getBoundingClientRect().top;
    if (t < 0 || t > innerHeight * 0.5) window.scrollTo({ top: window.scrollY + t - 8 });
  }
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && jov) closeJournal2();
});
addEventListener("resize", () => fitContents2());
if (document.fonts) document.fonts.ready.then(() => fitContents2());
SCR.bgot = { title: () => "Your book", render(b) {
  S.bookReady = true;
  const ch = bookParts2();
  const st = bookStats2(ch);
  b.append($("p", "kick", "Beliefs"), $("h2", "", st.beliefs ? "A book was added to your journal" : "Nothing to read this time"));
  if (st.beliefs) {
    b.append($("p", "lead", "It answers the " + plural(st.beliefs, "belief") + " you rated 4 or 5. Read it now, or keep going and read it later."));
    const card7 = $("button", "b7-bookcard");
    card7.type = "button";
    card7.setAttribute("data-testid", "read-book");
    card7.append($("span", "b7-bkico", "📖"), (() => {
      const d = $("span", "b7-bktx");
      d.append($("b", "", "What " + A().it + " really gives you"), $("small", "", plural(st.chapters, "chapter") + " · about " + plural(st.min, "minute")));
      return d;
    })(), $("span", "b7-bkgo", "Read it now"));
    card7.onclick = () => openJournal2();
    b.append(card7);
    b.append($("p", "small b7-where", "It stays in your journal, top right, for whenever you want it."));
  } else b.append($("p", "lead", "You rated every belief 1, 2 or 3. Your journal still holds why you're right about them."));
} };
const OQ = (() => {
  const PICK = {};
  const btns = [];
  let db = null;
  const paint = () => btns.forEach(({ id, k, b, card: card2 }) => {
    const on = PICK[id] && PICK[id].pick === k;
    b.setAttribute("aria-pressed", String(!!on));
    b.textContent = on ? "✓ Picked" : k === "you" ? "Pick for me" : "Pick this";
    card2.classList.toggle("on", !!on);
    const st = document.querySelector('[data-oqst="' + id + '"]');
    if (st) {
      const pk = PICK[id] && PICK[id].pick;
      st.textContent = pk ? "✓ Answered" : "Not answered";
      st.classList.toggle("ok", !!pk);
    }
  });
  async function choose(id, k) {
    const cur = PICK[id] && PICK[id].pick;
    PICK[id] = { pick: cur === k ? null : k, at: Date.now() };
    paint();
    if (db) {
      try {
        await db.doc("v6pick/b7-" + id).set(PICK[id]);
      } catch (e) {
      }
    }
  }
  (async () => {
    try {
      db = window.claude && window.claude.use ? await window.claude.use("db") : null;
    } catch (e) {
      db = null;
    }
    if (!db) return;
    db.collection("v6pick").onSnapshot((s) => {
      s.docs.forEach((d) => {
        if (d.id.startsWith("b7-")) PICK[d.id.slice(3)] = d.data();
      });
      paint();
    });
  })();
  return { reg: (id, k, b, card2) => {
    btns.push({ id, k, b, card: card2 });
    b.onclick = () => choose(id, k);
  }, paint };
})();
const X7 = "Smoking";
const SHOW = { hardname: { a: () => mini2("Too hard, or not cut out for it", ["Quitting will be too hard"]), b: () => mini2("Too hard, or not cut out for it", ["Quitting will be very difficult"]), you: "a" }, cantname: { a: () => mini2("Too hard, or not cut out for it", ["I’m a confirmed addict. I can’t quit"]), b: () => mini2("Too hard, or not cut out for it", ["I have an addictive personality, so quitting isn’t for me"]), c: () => mini2("Too hard, or not cut out for it", ["I’m just one of those people who can’t quit"]), you: "c", why: "the one you gave a 👍" }, habit: { a: () => mini2("Harmless, or under control", ["It’s just a habit, not an addiction", "I use a lighter version, so it is not that important"]), b: () => mini2("Harmless, or under control", ["I use a lighter version, so it is not that important"], (() => {
  const d = $("p", "oq-sub");
  d.textContent = "Also counts: “It’s just a habit, not an addiction”, “Only on weekends”";
  return d;
})()), you: "a", why: "you named it as missing, so it gets its own answer" }, doing: { a: () => mini2("Fun and company", [X7 + " gives me something to do"]), b: () => mini2(X7 + " gives me…", ["…a way to calm down", "…something to do", "…a moment to myself"]), you: "b", why: "you called it part of the “X gives me Y” pattern" }, coffee: { a: () => mini2("Fun and company", ["I enjoy it while drinking my coffee, my day won’t be the same"]), b: () => mini2("Fun and company", ["I enjoy it with my morning chai or coffee"]), c: () => mini2("Fun and company", ["I believe I’ll enjoy this with my coffee"]), you: "a", why: "your own wording" }, weedcalm: { a: () => mini2("Feelings · weed", ["Weed helps my anxiety and depression"]), b: () => mini2("Feelings · weed", ["Weed takes the edge off my anxiety and depression"]), c: () => mini2("Feelings · weed", ["I use weed to deal with my anxiety and depression"]), you: "a", why: "smallest change" }, recheck: { a: () => {
  const s = $("div", "oq-mini");
  s.append($("p", "oq-mk", "In the book, after each answer"), $("p", "oq-txt", "…so the break did the work."), mini2("", ["How much do you believe it now?"]));
  return s;
}, b: () => {
  const s = $("div", "oq-mini");
  s.append($("p", "oq-mk", "Once, at the end of the book"), mini2("", ["It’s how I calm down", "Quitting will be too hard", "I’ll quit later"]));
  return s;
}, c: () => {
  const s = $("div", "oq-mini");
  s.append($("p", "oq-mk", "End of the book"), $("p", "oq-txt", "Next: set your quit date →"));
  return s;
}, you: "b", why: "one question, not one per answer" } };
(() => {
  const p2 = document.getElementById("p2");
  if (!p2) return;
  const scale = document.getElementById("v6-scale");
  const scaleCards = scale ? [...scale.querySelectorAll(".p2-card")] : [];
  p2.replaceChildren();
  const root = $("div", "oq7");
  root.id = "oq";
  root.append($("p", "p1k", "Part 2"), $("h2", "oq7-h", "Open questions for you"), $("p", "oq7-sub", "Tap the one you like. Not sure? Tap “Pick for me”. Tap again to undo."));
  const items = [];
  const qsec = (id, title, why) => {
    const sec = $("section", "p2-sec oq7-q");
    sec.id = "oq-" + id;
    const h = $("div", "oq-hd");
    const st = $("span", "oq-st", "Not answered");
    st.dataset.oqst = id;
    h.append($("h2", "", title), st);
    sec.append(h);
    if (why) sec.append($("p", "oq-why", why));
    return sec;
  };
  const optCard = (id, k, label, screen) => {
    const c = $("div", "oq-opt");
    if (label) c.append($("b", "oq-lab", label));
    c.append(screen);
    const b = $("button", "oq-pick");
    b.type = "button";
    b.setAttribute("data-testid", "choice-" + id + "-" + k);
    OQ.reg(id, k, b, c);
    c.append(b);
    return c;
  };
  const youCard = (id, k, why, label) => {
    const c = $("div", "oq-opt oq-you");
    c.append($("b", "oq-lab", "You pick for me"), $("p", "oq-txt", "" + label + (why ? " (" + why + ")" : "") + "."));
    const b = $("button", "oq-pick");
    b.type = "button";
    b.setAttribute("data-testid", "choice-" + id + "-you");
    OQ.reg(id, "you", b, c);
    c.append(b);
    return c;
  };
  if (scaleCards.length) {
    const sec = qsec("scale", "How the 1 to 5 scale looks", "Tap the numbers inside each one to try it.");
    const g = $("div", "oq-grid oq-wide");
    scaleCards.forEach((c, i) => {
      const name = (c.querySelector("h3") || {}).textContent || "";
      const scr = c.querySelector(".lv-scr");
      const card2 = optCard("scale", String(i + 1), name, scr);
      const nk7 = c.querySelector("[data-nk]");
      if (nk7) card2.append(nk7);
      g.append(card2);
    });
    g.append(youCard("scale", "you", "your 👍", "4 · Slider with 5 stops"));
    sec.append(g);
    const n = $("div");
    n.dataset.nk = "v6-scale";
    n.setAttribute("data-nk-open", "");
    sec.append($("p", "p2-lab", "Your note"), n);
    items.push(sec);
  }
  (D.oq7 || []).forEach((q) => {
    const S7 = SHOW[q.id];
    const sec = qsec(q.id, q.title.replace(/^The name of /, "Name: "), "");
    const g = $("div", "oq-grid");
    q.opts.forEach((o) => g.append(optCard(q.id, o.v, o.v.toUpperCase(), S7 && S7[o.v] ? S7[o.v]() : $("p", "oq-txt", o.t))));
    if (S7 && S7.you) {
      const o = q.opts.find((x) => x.v === S7.you);
      g.append(youCard(q.id, "you", S7.why || "", S7.you.toUpperCase() + (o ? ": " + o.t : "")));
    }
    sec.append(g);
    const n = $("div");
    n.dataset.nk = "oq-" + q.id;
    n.setAttribute("data-nk-open", "");
    sec.append($("p", "p2-lab", "Your note"), n);
    items.push(sec);
  });
  items.forEach((el, i) => {
    const w = $("div", "oq7-item");
    w.append($("span", "oq7-n", String(i + 1)), el);
    root.append(w);
  });
  const end = $("section", "p2-sec");
  end.append($("h2", "", "A note on the whole page"));
  const n2 = $("div");
  n2.dataset.nk = "b7-page";
  n2.setAttribute("data-nk-open", "");
  end.append(n2);
  root.append(end);
  p2.append(root);
  NotesKit.scan(p2);
  OQ.paint();
})();
(() => {
  const h = (D.others.beliefs || []).find((b) => b.id === "hard");
  if (h) h.says = "Quitting will be too hard.";
})();
if (false) {
  S.add = "nicotine";
  S.prods = ["cigarettes"];
  S.amtDone = true;
  S.tool = "beliefs";
  S.at = "g:" + (groupsFor()[0] || {}).id;
  commit2();
}
const LABEL7 = { coffee: { all: "I enjoy it while drinking my coffee, my day won’t be the same" }, cope: { weed: "Weed helps my anxiety and depression" } };
(() => {
  const p = (D.others.beliefs || []).find((b) => b.id === "personality");
  if (p) p.says = "I’m just one of those people who can’t quit.";
})();
rateHead2 = function(b, key, name) {
  const L = rateScreens2();
  const i = L.indexOf(key);
  b.append($("p", "kick", name + " · " + (i + 1) + " of " + L.length));
  if (i === 0) b.append($("h2", "", "What do you believe about " + A().it + "?"));
  const lg = $("div", "lv-bar b7-bar");
  lg.append($("div", "lv-grad"));
  const e = $("div", "lv-ends");
  e.append($("span", "", "Do not believe"), $("span", "", "Fully believe"));
  lg.append(e);
  const t = $("div", "lv-ticks");
  [1, 2, 3, 4, 5].forEach((n) => t.append($("span", "", String(n))));
  lg.append(t);
  b.append(lg);
};
(() => {
  const stage = document.querySelector(".stage");
  if (!stage) return;
  const bar = $("div", "b7-skip");
  bar.setAttribute("aria-label", "Skip ahead, for your review only");
  bar.append($("b", "", "Skip ahead"), $("span", "b7-skipn", "Only for your review. The user never sees this."));
  const row = $("div", "b7-skiprow");
  const mkb = (t, fn, id) => {
    const x = $("button", "", t);
    x.type = "button";
    x.setAttribute("data-testid", id);
    x.onclick = fn;
    row.append(x);
  };
  const sample = () => {
    const seq = [5, 4, 2, 5, 3, 1, 4];
    cardsFor().forEach((c, i) => {
      S.rate[c.id] = seq[i % seq.length];
    });
    obFor().forEach((o, i) => {
      S.orate[o.id] = seq[(i + 3) % seq.length];
    });
    syncRates2();
  };
  const goTo = (k) => {
    if (jov) closeJournal2();
    S.tool = "beliefs";
    arrive2(k);
    S.tool = "beliefs";
    commit2();
    draw2(true);
  };
  mkb("Fill the ratings with a sample and show the book", () => {
    sample();
    S.bookReady = true;
    goTo("bgot");
    openJournal2();
  }, "skip-book");
  mkb("Fill the ratings, stop on the last rating screen", () => {
    sample();
    const L = rateScreens2();
    goTo(L[L.length - 1]);
  }, "skip-last");
  mkb("Clear the ratings, back to screen 1", () => {
    S.rate = {};
    S.orate = {};
    syncRates2();
    goTo(rateScreens2()[0]);
  }, "skip-clear");
  const sel = $("select", "b7-skipsel");
  sel.id = "b7-skipsel";
  sel.setAttribute("aria-label", "Go to a rating screen");
  sel.append(new Option("Go to a rating screen…", ""));
  rateScreens2().forEach((k, i) => sel.append(new Option(i + 1 + " · " + shortName2(k), k)));
  sel.onchange = () => {
    if (sel.value) goTo(sel.value);
    sel.value = "";
  };
  row.append(sel);
  bar.append(row);
  stage.before(bar);
})();
const W8 = { safer: "It is not that bad. It doesn’t really count.", toolate: "I’ve done it too long. It’s too late for me.", personality: "I have an addictive personality, and cannot quit.", nottime: "I don’t want to quit right now, I will quit when…", missout: "Life will be boring without it." };
(() => {
  (D.others.beliefs || []).forEach((b) => {
    if (W8[b.id]) b.says = W8[b.id];
  });
  if (window.Decide && Decide.word) {
    const ow = Decide.word;
    Decide.word = (id) => W8[id] || ow(id);
  }
})();
(() => {
  const ADD8 = [{ id: "likeit", says: "I like it.", short: "I like it", core: ["Such a belief makes quitting feel like giving up a real pleasure.", "Think of something you truly enjoy, like a good meal. You enjoy it while you have it, but you don't feel cheated on the days you don't. So why can you take or leave far better things, but not this?", "It's the same trick. The good feeling is a short climb out of a dip the last one dug. It brings you back to your own normal, never above it. How can you be satisfied unless you were unsatisfied first?", "Once you see this, quitting stops feeling like giving up a pleasure. You only give up the dip."] }, { id: "moderate", says: "I want to use moderately.", short: "I want to use moderately", core: ["Such a belief keeps the decision in your hands, and that part is right.", "How you quit is yours to shape: when you start, what support you use, what takes its place. Nobody should force one way on you.", "The part to look at is moderating. Each one you allow yourself keeps the craving alive, so you have to hold the line with willpower, every day. And the less you use, the bigger the relief feels when you do, which makes you want it more.", "So choose your own way, and point it at stopping. Cutting down keeps the fight going for good."] }];
  ADD8.forEach((b) => {
    if (!OB.some((x) => x.id === b.id)) OB.push(Object.assign({ hide: [] }, b));
  });
})();
DROPPED.push("bored");
const MOVED8 = "missout";
V3.ogroups = V3.ogroups.filter((g) => g.id !== "cost" && g.id !== "later").map((g) => g.id === "hard" ? Object.assign({}, g, { ids: ["toolate"].concat(g.ids.filter((id) => id !== "hard"), ["nottime"]) }) : g.id === "harm" ? Object.assign({}, g, { ids: g.ids.concat(["moderate"]) }) : g);
const XG8 = { 0: [MOVED8], 1: ["likeit"] };
const xOn = (id) => obFor().some((o) => o.id === id);
const extrasFor = (gid) => (XG8[groupsFor().findIndex((g) => g.id === gid)] || []).filter(xOn);
const SHORT8 = { missout: "life is boring without it", likeit: "I like it" };
(() => {
  const t = toolById("beliefs");
  if (t && !t.keys.includes("own8")) t.keys.splice(t.keys.indexOf("bgot"), 0, "own8");
})();
rateScreens2 = function() {
  return groupsFor().map((g) => "g:" + g.id).concat(ogFor().map((g) => "og:" + g.id), ["own8"]);
};
S.own8 = Array.isArray(S.own8) ? S.own8 : [];
S.useOwn = false;
const gRender7 = SCR.g.render, gOk7 = SCR.g.ok;
SCR.g.render = function(b, gid) {
  gRender7.call(this, b, gid);
  b.querySelectorAll("details.whyd").forEach((e) => e.remove());
  const own = b.querySelector("#own");
  if (own) own.closest(".field").remove();
  const l = b.querySelector(".rlist");
  if (l) extrasFor(gid).forEach((id) => {
    const o = ob(id);
    l.append(rateRow2(o.says, S.orate[id], (n) => {
      S.orate[id] = n;
    }));
  });
};
SCR.g.ok = (gid) => gOk7(gid) && extrasFor(gid).every((id) => !!S.orate[id]);
SCR.og.next = (gid) => SCR.og.ok(gid) ? "Next" : "Rate each one to go on";
const MAX8 = 5;
/** Every belief he rated, in the screens' order, with his own words last. */
function ratedBeliefs() {
  const L = [];
  groupsFor().forEach((g) => {
    cardsFor().filter((c) => c.group === g.id && !c.new).forEach((c) => L.push({ key: c.id, q: cardLabel2(c), n: S.rate[c.id] || 0 }));
    extrasFor(g.id).forEach((id) => L.push({ key: id, q: ob(id).says, n: S.orate[id] || 0 }));
  });
  ogFor().forEach((g) => g.ids.forEach((id) => L.push({ key: id, q: ob(id).says, n: S.orate[id] || 0 })));
  S.own8.forEach((it) => L.push({ key: "w:" + it.t, q: it.t, n: it.n || 0, own: true }));
  const seen = /* @__PURE__ */ new Set();
  return L.filter((x) => seen.has(x.key) ? false : (seen.add(x.key), true));
}
/* The left page of his beliefs book (his ask, 30 Dec 2026): what he rated 4 or 5, a bullet each, and a line at the top to
   write more. What he writes here keeps him addicted by his own word, so it counts as a 5 and is not rated again. */
const OWN_N = 5;
let bpNew = null;
/** What stands in the write line, not added yet. */
const ownDraft = () => {
  const ta = document.querySelector("#app .blp-add textarea");
  return ta ? ta.value.trim() : "";
};
/** Puts a line he wrote on the page. The same words again move the line he has to the top, in its old spelling: his picks
    are kept by those exact words. */
const addOwn = (raw) => {
  const t = raw.trim().replace(/\s+/g, " ");
  if (!t) return false;
  const had = S.own8.find((it) => it.t.toLowerCase() === t.toLowerCase());
  if (!had && S.own8.length >= MAX8) return false;
  S.own8 = S.own8.filter((it) => it !== had).concat([{ t: had ? had.t : t, n: OWN_N }]);
  bpNew = had ? had.t : t;
  return true;
};
/** A list inside a screen gets the room left above Back and Next, and scrolls when it holds more. */
const fitInside = (l, min) => {
  l.style.maxHeight = "";
  const foot = document.querySelector("#app .foot");
  const scr = l.closest(".scr");
  const box = l.closest(".blp");
  const under = box ? box.getBoundingClientRect().bottom - l.getBoundingClientRect().bottom : 0;
  const room = innerHeight - (l.getBoundingClientRect().top + scrollY) - under - (foot ? foot.offsetHeight + (parseFloat(getComputedStyle(foot).marginTop) || 0) + (parseFloat(getComputedStyle(scr).rowGap) || 0) : 0) - (parseFloat(getComputedStyle(scr).paddingBottom) || 0);
  const h = Math.max(min, Math.floor(room));
  l.style.maxHeight = h + "px";
  const more = () => l.classList.toggle("cutoff", l.scrollHeight - l.clientHeight - l.scrollTop > 4);
  more();
  l.onscroll = more;
  return h;
};
const fitPage = () => {
  const l = document.querySelector("#app .blp-list");
  if (!l) return;
  l.style.height = "";
  l.style.height = Math.min(fitInside(l, 112), 476) + "px";
  l.onscroll();
};
addEventListener("resize", fitPage);
if (document.fonts) document.fonts.ready.then(fitPage);
SCR.own8 = { title: () => "Beliefs currently keeping me addicted", render(b) {
  // Written before 30 Dec 2026 and never rated: on the page like any other.
  S.own8.forEach((it) => {
    if (!it.n) it.n = OWN_N;
  });
  // His own lines are always here, also one he rated low on the old screen, so he can take any of them off.
  const mine = S.own8.map((it) => ({ q: it.t, own: true })).reverse();
  const rated = window.QuitPicks.pickable(ratedBeliefs()).filter((x) => !x.own);
  const all = mine.concat(rated);
  const L = rateScreens2();
  b.append($("p", "kick", "Your beliefs · " + (L.indexOf("own8") + 1) + " of " + L.length));
  const page = $("section", "blp");
  page.append($("h2", "blp-h", "Beliefs currently keeping me addicted"));
  const add = $("div", "blp-add");
  const ta = $("textarea");
  ta.rows = 1;
  ta.maxLength = 140;
  ta.setAttribute("aria-label", "Your belief");
  ta.setAttribute("data-testid", "own8-input");
  const ab = $("button", "blp-addb", "Add");
  ab.type = "button";
  ab.setAttribute("data-testid", "own8-add");
  const full = mine.length >= MAX8;
  ta.disabled = full;
  ta.placeholder = full ? "That’s 5 of your own. Remove one to add another." : "Write your own…";
  const sync = () => {
    ab.disabled = full || !ta.value.trim();
    ta.style.height = "auto";
    ta.style.height = ta.scrollHeight + "px";
    if (l.isConnected) fitPage();
  };
  const doAdd = () => {
    if (!addOwn(ta.value)) return;
    save2();
    draw2();
    const nt = document.querySelector("#app .blp-add textarea");
    if (nt) nt.focus({ preventScroll: true });
  };
  ab.onclick = doAdd;
  ta.addEventListener("input", sync);
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      doAdd();
    }
  });
  add.append(ta, ab);
  const l = $("ul", "blp-list");
  l.setAttribute("data-testid", "belief-page");
  l.tabIndex = 0;
  l.setAttribute("aria-label", "Beliefs currently keeping me addicted");
  if (!all.length) l.append($("li", "blp-none", "You rated nothing 4 or 5. If something else keeps you hooked, write it above."));
  all.forEach((it) => {
    const li = $("li", it.own ? "blp-own" : "");
    li.append($("span", "blp-t", it.q));
    if (it.own) {
      if (it.q === bpNew) li.classList.add("blp-new");
      const x = $("button", "blp-x", "×");
      x.type = "button";
      x.setAttribute("aria-label", "Remove: " + it.q);
      x.onclick = () => {
        S.own8 = S.own8.filter((o) => o.t !== it.q);
        save2();
        draw2();
      };
      li.append(x);
    }
    l.append(li);
  });
  bpNew = null;
  page.append(add, l);
  b.append(page);
  sync();
  requestAnimationFrame(() => {
    if (ta.isConnected) sync();
  });
  // the pen's font can arrive after the screen; the box is measured again then
  if (document.fonts) document.fonts.load("600 21px Caveat").then(() => {
    if (ta.isConnected) sync();
  }, () => {});
}, next: () => "Next", ok: () => true, onNext() {
  // Next also keeps a line he typed without tapping Add.
  if (addOwn(ownDraft())) save2();
} };
const bookParts7 = bookParts2;
bookParts2 = function() {
  const ch = bookParts7();
  groupsFor().forEach((g, gi) => extrasFor(g.id).filter((id) => believes(S.orate[id])).forEach((id) => {
    const o = ob(id);
    const it = { id, q: o.says, n: S.orate[id], text: addKey() === "nicotine" && B7.texts[id] || (window.Decide && Decide.ans(id) || o.core) };
    const c = ch.find((x) => x.name === g.name);
    if (c) c.items.push(it);
    else {
      const after = groupsFor().slice(0, gi).map((x) => x.name);
      let at = 0;
      ch.forEach((x, k) => {
        if (after.includes(x.name)) at = k + 1;
      });
      ch.splice(at, 0, { name: g.name, items: [it] });
    }
  }));
  const mine = S.own8.filter((it) => it.n >= 3);
  if (mine.length) {
    const at = ch.findIndex((c2) => c2.unsure);
    const c = { name: "In your own words", items: mine.map((it, k) => ({ id: "own8-" + k, q: "“" + it.t + "”", n: it.n, text: addKey() === "nicotine" && B7.texts.own || D.ownAnswer.core })) };
    if (at < 0) ch.push(c);
    else ch.splice(at, 0, c);
  }
  return ch;
};
const noList7 = noList2;
noList2 = function() {
  return noList7().concat(S.own8.filter((it) => it.n && it.n <= 2).map((it) => ({ q: "“" + it.t + "”", n: it.n, t: "You don't believe this, and you're right." })));
};
(() => {
  const row = document.querySelector(".b7-skiprow");
  if (!row) return;
  const sel = document.getElementById("b7-skipsel");
  if (sel) {
    sel.replaceChildren(new Option("Go to a rating screen…", ""));
    rateScreens2().forEach((k, i) => sel.append(new Option(i + 1 + " · " + (k === "own8" ? "In your own words" : shortName2(k)), k)));
  }
})();
const shortName7 = shortName2;
shortName2 = function(k) {
  return k === "own8" ? "Own words" : k === "bgot" ? "Your book" : shortName7(k);
};
