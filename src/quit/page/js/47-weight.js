/* eslint-disable */
{
  let formKey2 = function() {
    const ps = S.prods || [];
    if (S.add === "nicotine") return ps.length === 1 ? ps[0] : ps.length === 2 && ps.includes("cigarettes") && ps.includes("vape") ? "cigarettes+vape" : ps.length ? "nicotine+many" : null;
    if (S.add === "weed") return ps.length === 1 ? ps[0] : ps.length ? "weed+many" : null;
    return null;
  }, pickChips2 = function(id, list) {
    const c = $("div", "chips");
    (list || listOf(id)).forEach((l) => {
      const b = $("button", "chip", l);
      b.type = "button";
      b.setAttribute("aria-pressed", String(S.wt[id].includes(l)));
      b.addEventListener("click", () => {
        const a = S.wt[id];
        S.wt[id] = a.includes(l) ? a.filter((x) => x !== l) : a.concat(l);
        save2();
        draw2();
      });
      c.append(b);
    });
    return c;
  }, ourCoach2 = function(id) {
    // Our own coaching, on top of the card's popup (his ask, 21 Dec: "our coaching should be popped up when they click
    // get real help, and put money on it should open our charity or coaching option"), sold as a really good option (his
    // ask, 26 Dec): what you get, the guarantee, one big button. The top row picks it; the button picks it and opens
    // the Talk to a coach tool.
    const w = $("div", "wx-ours");
    const on = S.wt[id].includes(OURS);
    const pk = $("button", "wx-our", "");
    pk.type = "button";
    pk.setAttribute("aria-pressed", String(on));
    pk.setAttribute("data-testid", "our-coach");
    const tx = $("span");
    tx.append($("b", "", T.coach_h), $("small", "", T.coach_p.replace("{days}", D.coach.offer.days)));
    pk.append($("span", "wx-tick", on ? "✓" : ""), tx);
    pk.addEventListener("click", () => {
      const a = S.wt[id];
      S.wt[id] = a.includes(OURS) ? a.filter((x) => x !== OURS) : a.concat(OURS);
      save2();
      draw2();
    });
    w.append(pk);
    // The full offer under "Get real help"; "Put money on it" also holds the charity, so there the row and the button.
    if (id === "book") {
      const pts = $("ul", "wx-pts");
      T.coach_points.concat(coachGuarantee()).forEach((p) => pts.append($("li", "", p)));
      w.append(pts);
    }
    const t = toolById("coach");
    if (t && t.keys && t.keys.length) {
      const o = $("button", "btn wx-open", T.coach_open);
      o.type = "button";
      o.setAttribute("data-testid", "open-coach");
      o.addEventListener("click", () => {
        if (!S.wt[id].includes(OURS)) S.wt[id] = S.wt[id].concat(OURS);
        WS.sheet = null;
        commit2();
        switchTool2("coach");
        coachFromWeight = true;
      });
      w.append(o);
    }
    return w;
  }, envPicks2 = function() {
    const E = envOf();
    const w = $("div", "wx-env");
    ["out", "hard", "way"].forEach((k, i) => {
      if (!E[k] || !E[k].length) return;
      const g = $("div", "wx-envg");
      g.append($("h4", "", T.env_heads[i]), pickChips2("clear", E[k]));
      w.append(g);
    });
    return w;
  }, sheetBody2 = function(id) {
    const s = $("div", "wx-sbody");
    const c = CARDS2.find((x) => x.id === id);
    s.append($("h3", "", c.h), $("p", "wx-sp", c.p()));
    if (id === "tell") {
      s.append($("p", "wx-hide", T.tell_hide));
      const i = $("input");
      i.type = "text";
      i.placeholder = T.tell_name_ph;
      i.value = S.wt.name;
      i.maxLength = 40;
      i.setAttribute("aria-label", T.tell_name_ph);
      const msg = $("p", "wx-msg", tellMsg());
      i.addEventListener("input", () => {
        S.wt.name = i.value;
        msg.textContent = tellMsg();
        save2();
        paintCards2();
      });
      const row = $("div", "wx-row2");
      const cp = $("button", "ghost", T.tell_copy);
      cp.type = "button";
      cp.addEventListener("click", () => {
        const done = () => {
          cp.textContent = T.tell_copied;
          S.wt.copied = true;
          save2();
          paintCards2();
        };
        const fail = () => {
          cp.textContent = T.tell_copy_fail;
        };
        try {
          navigator.clipboard.writeText(msg.textContent).then(done, fail);
        } catch (e) {
          fail();
        }
      });
      const sms = $("a", "ghost wx-a", T.tell_sms);
      sms.href = "sms:?&body=" + encodeURIComponent(msg.textContent);
      i.addEventListener("input", () => {
        sms.href = "sms:?&body=" + encodeURIComponent(msg.textContent);
      });
      row.append(cp, sms);
      s.append(i, msg, row);
    }
    if (id === "money") {
      // Our coach only while coaching is open (coachOn, 22-coach.js): a pick that leads nowhere is worse than none.
      if (coachOn()) s.append($("h4", "wx-oh", T.ours_h), ourCoach2("money"));
      if (!group().noMoney) {
        if (coachOn()) s.append($("h4", "wx-oh", T.elsewhere_h));
        const hb = $("button", "wx-idea", T.charity_label);
        hb.type = "button";
        hb.setAttribute("aria-pressed", String(S.wt.give));
        hb.setAttribute("data-testid", "charity-pick");
        hb.addEventListener("click", () => {
          S.wt.give = !S.wt.give;
          save2();
          draw2();
        });
        s.append(hb, $("p", "wx-safe", T.charity_note), pickChips2("money", [T.money_friend]));
      }
      s.append($("p", "wx-safe", T.money_note));
    }
    if (id === "book") {
      if (coachOn()) s.append($("h4", "wx-oh", T.ours_h), ourCoach2("book"), $("h4", "wx-oh", T.elsewhere_h));
      s.append(pickChips2("book", group().book));
      if (group().bookSafe) s.append($("p", "wx-safe", group().bookSafe));
    }
    if (id === "clear") {
      s.append(envPicks2(), $("p", "wx-safe wx-why", (WD.envWhy[WD.groupOf[S.add]] || WD.envWhy.default)));
    }
    if (id === "new") {
      const t = $("textarea");
      t.rows = 2;
      t.maxLength = 300;
      t.placeholder = T.new_ph;
      t.value = S.wt.newOne;
      t.setAttribute("aria-label", T.new_h);
      t.addEventListener("input", () => {
        S.wt.newOne = t.value;
        save2();
        paintCards2();
      });
      s.append(t);
    }
    // One main button per popup: where our coach is offered, that one is it.
    const d = $("button", s.querySelector(".wx-open") ? "ghost" : "btn", "Done");
    d.type = "button";
    d.addEventListener("click", closeSheet2);
    s.append(d);
    return s;
  }, closeSheet2 = function() {
    WS.sheet = null;
    clearInterval(WS.timer);
    draw2();
    setTimeout(() => {
      const k = document.querySelector('#app .wx-card[data-id="' + WS.last + '"]');
      if (k) k.focus({ preventScroll: true });
    }, 0);
  }, paintCards2 = function() {
    document.querySelectorAll("#app .wx-card").forEach((b) => {
      const on = picked(b.dataset.id);
      b.setAttribute("aria-pressed", String(on));
      b.querySelector(".wx-tick").textContent = on ? "✓" : "";
    });
    const h = document.querySelector("#app .wx-hint");
    if (h) h.hidden = count() > 0;
    refreshFoot2();
  };
  var formKey = formKey2, ourCoach = ourCoach2, envPicks = envPicks2, pickChips = pickChips2, sheetBody = sheetBody2, closeSheet = closeSheet2, paintCards = paintCards2;
  const WD = D.weight, T = WD.text;
  const group = () => WD.groups[WD.groupOf[S.add] || "Something else"];
  const WS = { sheet: null, timer: 0, focus: false, focusOwn: false, last: "", at: 0 };
  const OURS = T.coach_pick;
  const envOf = () => WD.env[formKey2()] || WD.env[WD.groupOf[S.add] || "Something else"];
  const envFlat = () => {
    const E = envOf();
    return [].concat(E.out || [], E.hard || [], E.way || []);
  };
  const listOf = (id) => id === "money" ? [OURS].concat(group().noMoney ? [] : [T.money_friend]) : id === "book" ? [OURS].concat(group().book) : id === "clear" ? envFlat() : [];
  const picks = (id) => S.wt[id].filter((x) => listOf(id).includes(x));
  const CARDS2 = [{ id: "decided", h: T.decided_h, p: () => T.decided_p }, { id: "tell", h: T.tell_h, p: () => T.tell_p }, { id: "money", h: T.money_h, p: () => T.money_p }, { id: "book", h: T.book_h, p: () => coachOn() ? T.book_p_coach : T.book_p }, { id: "clear", h: T.clear_h, p: () => T.clear_p }, { id: "new", h: T.new_h, p: () => T.new_p }];
  /* His pick, 25 Dec: we never hold the money. Someone who slips gives it himself, on the charity's own page. */
  const charityOn = () => S.wt.give && !group().noMoney;
  const charityLinks = () => {
    const w = $("div", "wx-row2");
    T.charity_links.forEach((l) => {
      const a = $("a", "ghost wx-a", l.label);
      a.href = l.url;
      a.target = "_blank";
      a.rel = "noopener";
      a.setAttribute("aria-label", "Give to the " + T.charity_who + " for " + l.label + ", opens a new page");
      w.append(a);
    });
    return w;
  };
  const picked = (id) => id === "money" && charityOn() ? true : id === "decided" ? S.wt.decided : id === "tell" ? !!(S.wt.name.trim() || S.wt.copied) : id === "new" ? !!S.wt.newOne.trim() : picks(id).length > 0;
  const count = () => CARDS2.filter((c) => picked(c.id)).length;
  const tellMsg = () => {
    const q = quitDate2();
    const n = S.wt.name.trim();
    return (n ? "Hey " + n + ", " : "Hey, ") + "I'm quitting " + group().thing + (q ? " on " + dstr(q) : "") + ". I'm telling you so it's real. Can I text you on a hard day?";
  };
  /* the same message for "Until day 1" (js/21-prep.js) */
  window.QuitTellMsg = tellMsg;
  const fillLine = (t) => t.replace("{verb}", group().verb).replace("{thing}", group().thing);
  SCR.wcards = { title: () => T.title, render(b) {
    clearInterval(WS.timer);
    if (WS.sheet && WS.at !== shownAt) WS.sheet = null;
    b.classList.add("wx-scr", "wx-cards");
    b.append($("p", "kick", "Your plan"), $("h2", "", T.title), $("p", "lead", T.lead), $("p", "wx-boost", T.boost));
    CARDS2.forEach((c) => {
      const on = picked(c.id);
      const k = $("button", "wx-card");
      k.type = "button";
      k.dataset.id = c.id;
      k.setAttribute("aria-pressed", String(on));
      const tx = $("div");
      tx.append($("h3", "", c.h), $("p", "", c.p()));
      k.append($("span", "wx-tick", on ? "✓" : ""), tx);
      k.addEventListener("click", () => {
        if (c.id === "decided") {
          S.wt.decided = !S.wt.decided;
          save2();
          draw2();
          return;
        }
        WS.sheet = c.id;
        WS.last = c.id;
        WS.focus = true;
        WS.at = shownAt;
        draw2();
      });
      b.append(k);
    });
    const h = $("p", "wx-hint", T.hint0);
    h.hidden = count() > 0;
    b.append(h);
    if (WS.sheet) {
      const sc = $("div", "wx-scrim");
      sc.addEventListener("click", closeSheet2);
      const sh = $("div", "wx-sheet");
      sh.setAttribute("role", "dialog");
      sh.setAttribute("aria-modal", "true");
      sh.setAttribute("aria-label", CARDS2.find((x) => x.id === WS.sheet).h);
      sh.append(sheetBody2(WS.sheet));
      b.append(sc, sh);
      setTimeout(() => fitSheet(sh), 0);
      if (WS.focus) {
        WS.focus = false;
        setTimeout(() => {
          const h2 = sh.querySelector("h3");
          if (h2) {
            h2.tabIndex = -1;
            h2.focus({ preventScroll: true });
          }
        }, 0);
      }
    }
  }, ok: () => count() > 0, next: () => T.next1 };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && WS.sheet && (S.at === "wcards" || S.at === "decide")) closeSheet2();
  });
  const slipList = () => {
    const n = S.wt.name.trim();
    return [{ id: "tell", label: n ? "Tell " + n : "Tell someone close" }].concat(group().slipBase.concat(group().slipX).map((x) => ({ id: x, label: x })));
  };
  /* "Get real help" opens a menu (his note, 28 Dec: "The button here should open up a menu, with AA or NA for those types
     of addictions, and with the coaching available too"). What he picks there is kept with the slip picks. */
  const OLD_HELP = { "Book a coach or therapist": "Start therapy", "Go to an AA or SMART meeting": "Start AA", "Go to a Marijuana Anonymous or SMART meeting": "Start Marijuana Anonymous", "Go to a Gamblers Anonymous meeting": "Start Gamblers Anonymous" };
  S.wt.slip = [...new Set(S.wt.slip.map((x) => Object.hasOwn(OLD_HELP, x) ? OLD_HELP[x] : x))];
  const helpPicks = () => {
    const own = S.wt.helpOwn.trim();
    return (coachOn() ? [OURS] : []).concat(group().slipHelp.map((h) => h.label)).filter((x) => S.wt.slip.includes(x)).concat(own ? [own] : []);
  };
  const slipPicks = () => {
    const own = S.wt.slipOwn.trim();
    return slipList().filter((o) => S.wt.slip.includes(o.id)).map((o) => o.label).concat(helpPicks(), own ? [own] : []);
  };
  const flipSlip = (id) => {
    S.wt.slip = S.wt.slip.includes(id) ? S.wt.slip.filter((y) => y !== id) : S.wt.slip.concat(id);
    save2();
    draw2();
  };
  const HM = { open: false, at: 0, focus: "" };
  const closeHelp = () => {
    HM.open = false;
    draw2();
    setTimeout(() => {
      const k = document.querySelector("#app .wx-helpb");
      if (k) k.focus({ preventScroll: true });
    }, 0);
  };
  const helpMenu = (b) => {
    const sc = $("div", "wx-scrim");
    sc.addEventListener("click", closeHelp);
    const sh = $("div", "wx-sheet");
    sh.setAttribute("role", "dialog");
    sh.setAttribute("aria-modal", "true");
    sh.setAttribute("aria-label", T.slip_help);
    const s = $("div", "wx-sbody");
    const h = $("h3", "", T.slip_help);
    h.tabIndex = -1;
    s.append(h, $("p", "wx-hp", T.slip_help_p));
    if (coachOn()) s.append(ourCoach2("slip"));
    group().slipHelp.forEach((o) => {
      const row = $("div", "wx-hrow");
      const on = S.wt.slip.includes(o.label);
      const p = $("button", "wx-our");
      p.type = "button";
      p.setAttribute("aria-pressed", String(on));
      p.append($("span", "wx-tick", on ? "✓" : ""), $("b", "", o.label));
      p.addEventListener("click", () => {
        HM.focus = o.label;
        flipSlip(o.label);
      });
      row.append(p);
      if (o.url) {
        const a = $("a", "ghost wx-a", T.slip_help_find + " ↗");
        a.href = o.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.setAttribute("aria-label", T.slip_help_find + ": " + o.label.replace(/^Start /, "") + ", opens a new page");
        row.append(a);
      }
      s.append(row);
    });
    const t = $("input");
    t.type = "text";
    t.maxLength = 120;
    t.placeholder = T.slip_help_own;
    t.value = S.wt.helpOwn;
    t.setAttribute("aria-label", T.slip_help_own);
    t.addEventListener("input", () => {
      S.wt.helpOwn = t.value;
      save2();
    });
    const d = $("button", "btn", "Done");
    d.type = "button";
    d.addEventListener("click", closeHelp);
    s.append(t, d);
    sh.append(s);
    b.append(sc, sh);
    setTimeout(() => {
      fitSheet(sh);
      const f = HM.focus === "title" ? h : [...sh.querySelectorAll(".wx-hrow .wx-our")].find((x) => x.querySelector("b").textContent === HM.focus);
      if (f) f.focus({ preventScroll: true });
      HM.focus = "";
    }, 0);
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && HM.open && S.at === "wslip") closeHelp();
  });
  SCR.wslip = { title: () => T.slip_h, render(b) {
    clearInterval(WS.timer);
    WS.sheet = null;
    if (HM.open && HM.at !== shownAt) HM.open = false;
    b.classList.add("wx-scr");
    b.append($("p", "kick", "Your plan"), $("h2", "", T.slip_h), $("p", "lead", T.slip_lead));
    const bx = $("div", "box");
    bx.append($("h3", "wx-box-h", T.slip_q));
    const c = $("div", "wx-grid2");
    slipList().forEach((o) => {
      const x = $("button", "chip", o.label);
      x.type = "button";
      const on = S.wt.slip.includes(o.id);
      x.setAttribute("aria-pressed", String(on));
      x.addEventListener("click", () => flipSlip(o.id));
      c.append(x);
    });
    const hp = helpPicks();
    const hb = $("button", "chip wx-helpb");
    hb.type = "button";
    hb.setAttribute("aria-haspopup", "dialog");
    if (hp.length) hb.classList.add("on");
    hb.append($("span", "", T.slip_help + (hp.length ? ": " + hp.join(", ") : "")), $("b", "", "›"));
    hb.addEventListener("click", () => {
      HM.open = true;
      HM.at = shownAt;
      HM.focus = "title";
      draw2();
    });
    c.append(hb);
    const t = $("input");
    t.type = "text";
    t.maxLength = 120;
    t.placeholder = T.slip_own_ph;
    t.value = S.wt.slipOwn;
    t.setAttribute("aria-label", T.slip_own_ph);
    t.addEventListener("input", () => {
      S.wt.slipOwn = t.value;
      save2();
    });
    bx.append(c, t);
    b.append(bx, $("p", "small wx-slipline", T.slipline));
    if (HM.open) helpMenu(b);
  }, next: () => "Next" };
  const startsOf = (g) => T.starts.map((t) => t.replace("{verb}", g.verb).replace("{thing}", g.thing));
  const starts = () => startsOf(group());
  const dropStaleDec = () => {
    const d = S.wt.dec.trim();
    if (d && !starts().includes(d) && Object.values(WD.groups).some((g) => startsOf(g).includes(d))) S.wt.dec = "";
  };
  const backedBy = () => {
    const out = [];
    const LB = { decided: T.decided_lb, money: "Money", book: "Real help", clear: "Surroundings changed", new: "Something new" };
    CARDS2.filter((c) => picked(c.id)).forEach((c) => out.push(c.id === "tell" ? S.wt.name.trim() ? "Told " + S.wt.name.trim() : "Told someone" : LB[c.id]));
    if (slipPicks().length) out.push("A plan for a slip");
    return out;
  };
  // Day 1, picked on the decision screen (his ask, 21 Dec: "it should have a date show up ... The date is important,
  // because it should feed into the tracker system"). Stored as before (S.when "own" + S.dateOwn), so quitDate2()
  // feeds Until day 1, Start day 1 and Your record unchanged. A date written in the decision ("from the 30th of
  // january") fills the box while the user has not picked one by hand.
  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const dateInWords = (t) => {
    const s2 = t.toLowerCase();
    const at = (n) => {
      const d = new Date(TODAY);
      d.setDate(d.getDate() + n);
      return isoDay(d);
    };
    if (/\btoday\b|\bright now\b/.test(s2)) return isoDay(TODAY);
    if (/\btomorrow\b/.test(s2)) return at(1);
    const mn = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
    const m1 = s2.match(new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?" + mn));
    const m2 = s2.match(new RegExp("\\b" + mn + "\\s+(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\b"));
    const day = m1 ? +m1[1] : m2 ? +m2[2] : 0;
    const mon = m1 ? MONTHS.indexOf(m1[2]) : m2 ? MONTHS.indexOf(m2[1]) : -1;
    if (!day || day > 31 || mon < 0) return "";
    for (let y = TODAY.getFullYear(); y <= TODAY.getFullYear() + 1; y++) {
      const d = new Date(y, mon, day);
      if (d.getMonth() !== mon) return "";
      if (d >= TODAY) return isoDay(d);
    }
    return "";
  };
  // Only an empty day 1, or one these words filled a moment ago, is filled from the words: a day picked by hand stays.
  let dayFromText = "";
  const dayFromWords = () => {
    const mine = S.when === "own" && S.dateOwn && S.dateOwn === dayFromText;
    if (S.when && !mine) return false;
    const iso = dateInWords(S.wt.dec);
    if (!iso || iso === S.dateOwn && S.when === "own") return false;
    S.when = "own";
    S.dateOwn = dayFromText = iso;
    return true;
  };
  const dayRow = () => {
    const w = $("div", "wx-day");
    const row = $("label", "wx-day-row");
    row.append($("b", "", T.day_h));
    const i = $("input");
    i.type = "date";
    i.id = "qdate";
    i.min = isoDay(TODAY);
    const q = quitDate2();
    i.value = q ? isoDay(q) : "";
    i.addEventListener("change", () => {
      S.when = i.value ? "own" : null;
      S.dateOwn = i.value;
      dayFromText = "";
      save2();
      paintDay();
      refreshFoot2();
    });
    row.append(i);
    const tx = $("p", "wx-day-tx");
    tx.setAttribute("aria-live", "polite");
    w.append(row, tx);
    return w;
  };
  function paintDay() {
    const w = document.querySelector("#app .wx-day");
    if (!w) return;
    const i = w.querySelector("input"), tx = w.querySelector(".wx-day-tx");
    const q = quitDate2();
    if (q && i.value !== isoDay(q)) i.value = isoDay(q);
    tx.classList.remove("err");
    if (S.when === "own" && S.dateOwn && !ownOk()) {
      tx.textContent = T.day_past;
      tx.classList.add("err");
    } else if (q) {
      const n = Math.round((q - TODAY) / 864e5);
      tx.textContent = dstr(q) + " · " + (n === 0 ? T.day_today : n === 1 ? T.day_one : T.day_n.replace("{n}", n));
    } else tx.textContent = T.day_none;
  }
  // What the user says when a craving comes (his ask, 21 Dec: the craving line "should be a popup ... with our default
  // line/lines, and then an option to input themselves what they will say"; then "let users click and input multiple"):
  // any of the 3 lines, and as many of their own as they like. "Then I will" moved to the 80% exercise (js/21-prep.js);
  // Craving now? shows both.
  const sayLines = () => T.say_lines.map(fillLine);
  const myLines = () => {
    const L = sayLines();
    return S.wt.says.filter((k) => /^\d$/.test(k) && L[+k]).sort().map((k) => L[+k]).concat(S.wt.sayMine.map((x) => x.trim()).filter(Boolean));
  };
  const myActs = () => {
    const o = D.prep.tabs.gap.then.opts;
    return o.filter((x) => S.wt.act.includes(x)).concat(S.wt.actOwn.trim() ? [S.wt.actOwn.trim()] : []);
  };
  const sheetHead = (sh, h, p) => {
    const x = $("button", "wx-x", "×");
    x.type = "button";
    x.setAttribute("aria-label", T.close);
    x.addEventListener("click", closeSheet2);
    sh.append(x, $("h3", "", h));
    if (p) sh.append($("p", "wx-sp", p));
  };
  const saySheet = (sh) => {
    sh.classList.add("wx-say-sheet");
    sheetHead(sh, T.say_h, T.say_p);
    const L = $("div", "wx-lines");
    sayLines().forEach((l, n) => {
      const x = $("button", "wx-line", "“" + l + "”");
      x.type = "button";
      x.setAttribute("aria-pressed", String(S.wt.says.includes(String(n))));
      x.addEventListener("click", () => {
        const k = String(n);
        S.wt.says = S.wt.says.includes(k) ? S.wt.says.filter((y) => y !== k) : S.wt.says.concat(k);
        save2();
        draw2();
      });
      L.append(x);
    });
    sh.append(L);
    S.wt.sayMine.forEach((m, n) => {
      const row = $("div", "wx-mine-row");
      row.append($("span", "wx-line", "“" + m + "”"));
      const rm = $("button", "wx-rm", "×");
      rm.type = "button";
      rm.setAttribute("aria-label", T.say_del + ": " + m);
      rm.addEventListener("click", () => {
        S.wt.sayMine = S.wt.sayMine.filter((_, i) => i !== n);
        save2();
        draw2();
      });
      row.append(rm);
      sh.append(row);
    });
    const addRow = $("div", "wx-add-row");
    const own = $("input");
    own.type = "text";
    own.maxLength = 200;
    own.placeholder = T.say_own_ph;
    own.setAttribute("aria-label", T.say_own_ph);
    const add = $("button", "ghost wx-add", T.say_add);
    add.type = "button";
    add.disabled = true;
    const put = () => {
      const v = own.value.trim();
      if (!v) return;
      S.wt.sayMine = S.wt.sayMine.concat(v);
      save2();
      WS.focusOwn = true;
      draw2();
    };
    own.addEventListener("input", () => {
      add.disabled = !own.value.trim();
    });
    own.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        put();
      }
    });
    add.addEventListener("click", put);
    addRow.append(own, add);
    const go = $("button", "btn", T.say_next);
    go.type = "button";
    go.setAttribute("data-testid", "say-next");
    go.disabled = !myLines().length;
    go.addEventListener("click", () => {
      // a line typed but not added yet counts as added
      const v = own.value.trim();
      if (v) {
        S.wt.sayMine = S.wt.sayMine.concat(v);
        save2();
      }
      WS.sheet = null;
      go2(1);
    });
    own.addEventListener("input", () => {
      go.disabled = !myLines().length && !own.value.trim();
    });
    sh.append(addRow, go);
    if (WS.focusOwn) {
      WS.focusOwn = false;
      setTimeout(() => own.focus({ preventScroll: true }), 0);
    }
  };
  const notReadySheet = (sh) => {
    sheetHead(sh, T.notyet_h, D.date.notyet);
    waiting2(sh);
    const m = $("button", "btn", T.notyet_map);
    m.type = "button";
    m.addEventListener("click", () => {
      WS.sheet = null;
      jump2("menu");
    });
    sh.append(m);
  };
  // A popup that runs past a small phone gets smaller in up to 4 steps (wx-sf1..4, base.css), like the screens' wfit steps.
  const SF = ["wx-sf1", "wx-sf2", "wx-sf3", "wx-sf4"];
  const fitSheet = (sh) => {
    if (!sh.isConnected) return;
    sh.classList.remove(...SF);
    for (const c of SF) {
      if (sh.scrollHeight <= sh.clientHeight + 1) break;
      sh.classList.add(c);
    }
  };
  addEventListener("resize", () => {
    const sh = document.querySelector("#app .wx-sheet.wx-full");
    if (sh) fitSheet(sh);
  });
  SCR.decide = { title: () => T.dec_h, render(b) {
    clearInterval(WS.timer);
    if (WS.sheet && (WS.at !== shownAt || !["say", "notyet"].includes(WS.sheet))) WS.sheet = null;
    dropStaleDec();
    if (dayFromWords()) save2();
    b.classList.add("wx-scr");
    b.append($("p", "kick", T.dec_kick), $("h2", "", T.dec_h), $("p", "lead", T.dec_lead));
    const ta = $("textarea", "wx-dec");
    ta.id = "wx-dec";
    ta.rows = 3;
    ta.maxLength = 300;
    ta.placeholder = T.dec_ph;
    ta.value = S.wt.dec;
    ta.setAttribute("aria-label", T.dec_h);
    const st = $("div", "wx-start");
    st.append($("small", "", T.dec_start));
    const sl = $("div", "chips");
    starts().forEach((l) => {
      const x = $("button", "chip", l);
      x.type = "button";
      x.addEventListener("click", () => {
        S.wt.dec = l;
        ta.value = l;
        sync();
        save2();
        ta.focus({ preventScroll: true });
        ta.setSelectionRange(l.length, l.length);
      });
      sl.append(x);
    });
    const again = $("button", "wx-again", T.dec_clear);
    again.type = "button";
    again.addEventListener("click", () => {
      S.wt.dec = "";
      ta.value = "";
      sync();
      save2();
      ta.focus({ preventScroll: true });
    });
    st.append(sl, again);
    const own = () => {
      const v = S.wt.dec.trim();
      return v !== "" && !starts().includes(v);
    };
    function sync() {
      sl.hidden = own();
      st.firstChild.hidden = own();
      again.hidden = !S.wt.dec.trim();
      dayFromWords();
      paintDay();
      refreshFoot2();
      if (window.__wxFit) window.__wxFit();
    }
    ta.addEventListener("input", () => {
      S.wt.dec = ta.value;
      sync();
      save2();
    });
    b.append(ta, st, dayRow());
    const bk = backedBy();
    if (bk.length) {
      const bx = $("div", "wx-backed");
      const tx = $("span", "wx-bk-t");
      tx.append($("b", "", T.dec_backed + ":"), document.createTextNode(" " + bk.join(" · ")));
      bx.append(tx);
      b.append(bx);
    }
    const sk = $("button", "wx-skip", T.dec_skip);
    sk.type = "button";
    sk.addEventListener("click", () => {
      WS.sheet = "notyet";
      WS.at = shownAt;
      WS.focus = true;
      draw2();
    });
    b.append(sk);
    if (WS.sheet) {
      const sc = $("div", "wx-scrim");
      sc.addEventListener("click", closeSheet2);
      const sh = $("div", "wx-sheet wx-full");
      sh.setAttribute("role", "dialog");
      sh.setAttribute("aria-modal", "true");
      sh.setAttribute("aria-label", WS.sheet === "say" ? T.say_h : T.notyet_h);
      if (WS.sheet === "say") saySheet(sh);
      else notReadySheet(sh);
      b.append(sc, sh);
      setTimeout(() => fitSheet(sh), 0);
      if (WS.focus) {
        WS.focus = false;
        setTimeout(() => {
          const h2 = sh.querySelector("h3");
          if (h2) {
            h2.tabIndex = -1;
            h2.focus({ preventScroll: true });
          }
        }, 0);
      }
    }
    sync();
  },
  // Next opens the craving popup first; its own button goes on to Until day 1.
  inner(arg, dir) {
    if (dir < 0 || WS.sheet) return false;
    WS.sheet = "say";
    WS.at = shownAt;
    WS.focus = true;
    return true;
  }, ok: () => S.wt.dec.trim().length >= 3 && !!quitDate2(), next: () => T.dec_next };
  window.__quitCraving = () => ({ lines: myLines(), acts: myActs() });
  /* his decision for the other screens, without a starting line kept from an addiction he had picked before */
  window.__quitDec = () => {
    dropStaleDec();
    return S.wt.dec.trim();
  };
  /* for Today's lesson (data/live.json "mine"): the person he told, and his plan for a slip */
  window.__quitWeight = () => ({ name: S.wt.name.trim(), slip: slipPicks(), newOne: S.wt.newOne.trim() });
  const baseSos = SCR.sos.render;
  SCR.sos.render = function(b) {
    baseSos.call(this, b);
    const l = myLines(), a = myActs();
    if (!l.length && !a.length) return;
    const p = $("div", "wx-mine");
    l.forEach((x) => p.append($("p", "wx-mine-l", "“" + x + "”")));
    if (a.length) p.append($("p", "small", T.act_then + " " + a.join(" · ")));
    const lead = b.querySelector(".lead");
    if (lead) lead.after(p);
    else b.append(p);
  };
  const baseSlipdone = SCR.slipdone.render;
  SCR.slipdone.render = function(b) {
    baseSlipdone.call(this, b);
    const sp = slipPicks();
    const foot = b.querySelector(".foot");
    const put = (el) => foot ? foot.before(el) : b.append(el);
    if (sp.length) {
      const p = $("p", "wx-yours wx-plan");
      p.append($("b", "", T.slip_plan_h + ": "), document.createTextNode(sp.slice(0, 2).join(" · ") + (sp.length > 2 ? " +" + (sp.length - 2) : "")));
      put(p);
    }
    if (charityOn()) {
      const c = $("div", "wx-give");
      c.setAttribute("data-testid", "charity-give");
      c.append($("p", "wx-safe", T.charity_slip), charityLinks());
      put(c);
    }
  };
  {
    const app2 = document.getElementById("app");
    const STEPS = ["wfit1", "wfit2", "wfit3", "wfit4", "wfit5", "wfit6", "wfit7", "wfit8"];
    let busy = false;
    const over = (scr) => {
      const end = scr.querySelector(":scope > .foot") || scr;
      return end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight;
    };
    const fit = () => {
      if (busy || !app2) return;
      busy = true;
      try {
        app2.classList.remove(...STEPS);
        const scr = app2.querySelector(".scr.wx-scr");
        if (!scr || innerWidth >= 720 || Math.abs(app2.getBoundingClientRect().width - document.documentElement.clientWidth) > 2) return;
        for (const s of STEPS) {
          if (over(scr) <= 0) break;
          app2.classList.add(s);
        }
      } finally {
        busy = false;
      }
    };
    if (app2) {
      new MutationObserver(fit).observe(app2, { childList: true, subtree: true });
      addEventListener("resize", fit);
      if (document.fonts) document.fonts.ready.then(fit);
    }
    window.__wxFit = fit;
  }
}
