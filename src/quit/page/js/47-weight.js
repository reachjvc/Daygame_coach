/* eslint-disable */
{
  let formKey2 = function() {
    const ps = S.prods || [];
    if (S.add === "nicotine") return ps.length === 1 ? ps[0] : ps.length === 2 && ps.includes("cigarettes") && ps.includes("vape") ? "cigarettes+vape" : ps.length ? "nicotine+many" : null;
    if (S.add === "weed") return ps.length === 1 ? ps[0] : ps.length ? "weed+many" : null;
    return null;
  }, loopPic2 = function() {
    const fl = WD.formLoop[formKey2()] || [];
    const [cue, urge, use, rew] = group().loop.map((x, i) => fl[i] || x);
    const L = $("div", "wx-loop");
    const box = (cls, k, t) => {
      const d = $("div", "wx-lp " + cls);
      d.append($("b", "", k), t);
      return d;
    };
    const ar = (x) => $("span", "wx-ar", x);
    L.append(box("cue", T.loop_names[0], cue), ar("→"), box("", T.loop_names[1], urge), ar("↑"), $("span"), ar("↓"), box("", T.loop_names[3], rew), ar("←"), box("", T.loop_names[2], use));
    return L;
  }, pickChips2 = function(id) {
    const c = $("div", "chips");
    listOf(id).forEach((l) => {
      const b = $("button", "chip", l);
      b.type = "button";
      b.setAttribute("aria-pressed", String(S.wt[id].includes(l)));
      b.addEventListener("click", () => {
        const a = S.wt[id];
        S.wt[id] = a.includes(l) ? a.filter((x) => x !== l) : a.concat(l);
        if (id === "book") syncAids2();
        save2();
        draw2();
      });
      c.append(b);
    });
    return c;
  }, syncAids2 = function() {
    if (S.add !== "nicotine") return;
    const bk = picks("book");
    S.aids = !bk.length ? [] : bk.some((x) => /^Gum, lozenges/.test(x)) ? ["gum"] : ["talk"];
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
      s.append(pickChips2("money"));
      if (!group().money) {
        const hb = $("button", "wx-idea", T.charity_label);
        hb.type = "button";
        hb.setAttribute("aria-pressed", String(S.wt.charity));
        hb.setAttribute("data-testid", "charity-idea");
        hb.addEventListener("click", () => {
          S.wt.charity = !S.wt.charity;
          save2();
          draw2();
        });
        s.append(hb, $("p", "wx-safe", T.charity_note));
      }
      s.append($("p", "wx-safe", T.money_note));
    }
    if (id === "book") {
      s.append(pickChips2("book"));
      if (group().bookSafe) s.append($("p", "wx-safe", group().bookSafe));
    }
    if (id === "clear") {
      s.append(loopPic2(), $("p", "wx-cap", T.loop_cap), pickChips2("clear"));
      WS.timer = setInterval(() => {
        const c2 = document.querySelector(".wx-lp.cue");
        if (!c2 || !c2.isConnected) {
          clearInterval(WS.timer);
          return;
        }
        c2.classList.toggle("cut");
      }, 1400);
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
    const d = $("button", "btn", "Done");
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
  var formKey = formKey2, loopPic = loopPic2, pickChips = pickChips2, syncAids = syncAids2, sheetBody = sheetBody2, closeSheet = closeSheet2, paintCards = paintCards2;
  const WD = D.weight, T = WD.text;
  const group = () => WD.groups[WD.groupOf[S.add] || "Something else"];
  const WS = { sheet: null, timer: 0, focus: false, last: "", at: 0 };
  const clearList = () => WD.forms[formKey2()] || group().clear || ["Get it out of your home", "Keep no “emergency” one"];
  const moneyList = () => group().money || T.money_opts;
  const listOf = (id) => id === "money" ? moneyList() : id === "book" ? group().book : id === "clear" ? clearList() : [];
  const picks = (id) => S.wt[id].filter((x) => listOf(id).includes(x));
  const CARDS2 = [{ id: "decided", h: T.decided_h, p: () => T.decided_p }, { id: "tell", h: T.tell_h, p: () => T.tell_p }, { id: "money", h: T.money_h, p: () => T.money_p }, { id: "book", h: T.book_h, p: () => T.book_p }, { id: "clear", h: T.clear_h, p: () => group().clearP }, { id: "new", h: T.new_h, p: () => T.new_p }];
  const picked = (id) => id === "decided" ? S.wt.decided : id === "tell" ? !!(S.wt.name.trim() || S.wt.copied) : id === "new" ? !!S.wt.newOne.trim() : picks(id).length > 0;
  const count = () => CARDS2.filter((c) => picked(c.id)).length;
  const tellMsg = () => {
    const q = quitDate2();
    const n = S.wt.name.trim();
    return (n ? "Hey " + n + ", " : "Hey, ") + "I'm quitting " + group().thing + (q ? " on " + dstr(q) : "") + ". I'm telling you so it's real. Can I text you on a hard day?";
  };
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
    if (e.key === "Escape" && WS.sheet && S.at === "wcards") closeSheet2();
  });
  const slipList = () => {
    const n = S.wt.name.trim();
    return [{ id: "tell", label: n ? "Tell " + n : "Tell someone close" }].concat(group().slipBase.concat(group().slipX).map((x) => ({ id: x, label: x })));
  };
  const slipPicks = () => {
    const own = S.wt.slipOwn.trim();
    return slipList().filter((o) => S.wt.slip.includes(o.id)).map((o) => o.label).concat(own ? [own] : []);
  };
  SCR.wslip = { title: () => T.slip_h, render(b) {
    clearInterval(WS.timer);
    WS.sheet = null;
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
      x.addEventListener("click", () => {
        S.wt.slip = on ? S.wt.slip.filter((y) => y !== o.id) : S.wt.slip.concat(o.id);
        save2();
        draw2();
      });
      c.append(x);
    });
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
  }, next: () => "Next" };
  const startsOf = (g) => T.starts.map((t) => t.replace("{verb}", g.verb).replace("{thing}", g.thing));
  const starts = () => startsOf(group());
  const dropStaleDec = () => {
    const d = S.wt.dec.trim();
    if (d && !starts().includes(d) && Object.values(WD.groups).some((g) => startsOf(g).includes(d))) S.wt.dec = "";
  };
  const backedBy = () => {
    const out = [];
    const LB = { decided: T.decided_lb, money: "Money", book: "Real help", clear: "Cleared out", new: "Something new" };
    CARDS2.filter((c) => picked(c.id)).forEach((c) => out.push(c.id === "tell" ? S.wt.name.trim() ? "Told " + S.wt.name.trim() : "Told someone" : LB[c.id]));
    if (slipPicks().length) out.push("A plan for a slip");
    return out;
  };
  SCR.decide = { title: () => T.dec_h, render(b) {
    clearInterval(WS.timer);
    WS.sheet = null;
    dropStaleDec();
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
      refreshFoot2();
      if (window.__wxFit) window.__wxFit();
    }
    ta.addEventListener("input", () => {
      S.wt.dec = ta.value;
      sync();
      save2();
    });
    b.append(ta, st);
    const bk = backedBy();
    if (bk.length) {
      const bx = $("div", "wx-backed");
      const tx = $("span", "wx-bk-t");
      tx.append($("b", "", T.dec_backed + ":"), document.createTextNode(" " + bk.join(" · ")));
      bx.append(tx);
      b.append(bx);
    }
    const cr = $("p", "wx-say");
    cr.append($("b", "", T.dec_craving_h + " "), document.createTextNode("“" + T.dec_craving + "”"));
    b.append(cr);
    const sk = $("button", "wx-skip", T.dec_skip);
    sk.type = "button";
    sk.addEventListener("click", () => jump2("date"));
    b.append(sk);
    sync();
  }, ok: () => S.wt.dec.trim().length >= 3, next: () => T.dec_next };
  const baseDate = SCR.date.render;
  SCR.date.render = function(b) {
    baseDate.call(this, b);
    dropStaleDec();
    const d = S.wt.dec.trim();
    if (!d) return;
    const q = $("p", "wx-yours");
    q.append($("b", "", T.dec_yours + ": "), document.createTextNode("“" + d + "”"));
    const h = b.querySelector("h2");
    if (h) h.after(q);
  };
  const baseSlipdone = SCR.slipdone.render;
  SCR.slipdone.render = function(b) {
    baseSlipdone.call(this, b);
    const sp = slipPicks();
    if (!sp.length) return;
    const p = $("p", "wx-yours wx-plan");
    p.append($("b", "", T.slip_plan_h + ": "), document.createTextNode(sp.slice(0, 2).join(" · ") + (sp.length > 2 ? " +" + (sp.length - 2) : "")));
    const foot = b.querySelector(".foot");
    if (foot) foot.before(p);
    else b.append(p);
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
