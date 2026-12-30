/* eslint-disable */
/*
 * WHO YOU ARE NOW (tool `identity`, an option on the "Your day" island): one sentence, one tap each morning.
 *
 * First visit: he picks a sentence he can believe today (words: data/identity.json), or writes his own. After that the
 * screen shows his sentence; a tap says it for today and lights today's lantern. The seven lanterns are the last seven
 * days. A missed morning stays dark and nothing is reset. "What shows it" counts only his own records: clean days,
 * cravings ridden out, mornings said.
 *
 * Kept in S.who: say (the sentence), own (what he typed), add (the addiction it was picked for), days (dates said).
 */
(() => {
  const T = D.identity;
  let editing = false;
  const who = () => {
    const w = S.who && typeof S.who === "object" && !Array.isArray(S.who) ? S.who : (S.who = {});
    ["say", "own", "add"].forEach((k) => {
      if (typeof w[k] !== "string") w[k] = "";
    });
    if (!Array.isArray(w.days)) w.days = [];
    // a sentence picked for another addiction is never shown for this one
    if (w.say && w.add !== addKey()) w.say = w.own = "";
    return w;
  };
  // what he no longer does, in the words for how he takes it
  const doing = () => {
    const P = S.prods || [], only = (...a) => P.length > 0 && P.every((x) => a.includes(x));
    if (addKey() === "nicotine") return only("vape") ? "vape" : only("cigarettes", "roll", "cigar") ? "smoke" : only("pouches") ? "use pouches" : "use nicotine";
    if (addKey() === "weed") return only("joint") ? "smoke weed" : "use weed";
    return { alcohol: "drink", porn: "watch porn", gambling: "gamble", gaming: "game", phone: "scroll all day" }[addKey()] || "do it";
  };
  const lines = () => T.lines.map((l) => l.replace("{do}", doing()));
  const picking = () => editing || !who().say;
  const dayBack = (n) => {
    const d = new Date(TODAY);
    d.setDate(d.getDate() - n);
    return d;
  };
  const plural = (n, one, many) => n + " " + (n === 1 ? one : many);
  /* only what his own records say, and only what is above zero */
  const proof = () => {
    const dn = dayNo(), slips = slipDays2();
    let clean = 0;
    for (let k = 1; k < dn; k++) if (!slips.has(isoDay(dayBack(k)))) clean++;
    return [[clean, "clean day", "clean days"], [S.crav || 0, "craving ridden out", "cravings ridden out"], [who().days.length, "morning said", "mornings said"]].filter((x) => x[0] > 0).map((x) => plural(...x));
  };
  /* the last seven days as lanterns on a rope, today last */
  const lanterns = (fresh) => {
    const w = who(), box = $("div", "wn-lan" + (fresh ? " wn-new" : ""));
    let g = "";
    for (let i = 0; i < 7; i++) {
      const d = dayBack(6 - i), on = w.days.includes(isoDay(d)), x = 25 + i * 45, y = 20 + 15 * (1 - Math.pow((i - 3) / 3, 2));
      g += '<g class="wn-l' + (on ? " on" : "") + (i === 6 ? " now" : "") + '" transform="translate(' + x + " " + y.toFixed(1) + ')"><circle class="wn-glow" cy="21" r="30"/><path class="wn-hang" d="M0 0v8M-6 11q6-7 12 0"/><path class="wn-body" d="M-8 11h16l2 20h-20z"/><path class="wn-fire" d="M0 15c4 5 5 7 5 10a5 5 0 0 1-10 0c0-3 2-5 5-10z"/><path class="wn-hang" d="M-11 32h22"/><text y="50">' + (i === 6 ? "Today" : d.toLocaleDateString("en-GB", { weekday: "short" })) + "</text></g>";
    }
    const said = w.days.filter((x) => x >= isoDay(dayBack(6))).length;
    box.innerHTML = '<svg viewBox="0 0 320 92" role="img" aria-label="Said on ' + said + ' of the last 7 days"><defs><radialGradient id="wn-g"><stop offset="0" stop-color="#ffb35c" stop-opacity=".6"/><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"/></radialGradient></defs><path class="wn-rope" d="M0 14Q160 56 320 14"/>' + g + "</svg>";
    return box;
  };
  const choose = (say) => {
    Object.assign(who(), { say, add: addKey() });
    editing = false;
    commit2();
    draw2(true);
  };
  const pick = (b) => {
    const w = who();
    b.append($("h2", "", T.ask), $("p", "lead", T.askLead));
    const L = $("div", "wn-pick");
    lines().forEach((l) => {
      const x = $("button", "wn-line", l);
      x.type = "button";
      x.setAttribute("aria-pressed", String(w.say === l));
      x.onclick = () => choose(l);
      L.append(x);
    });
    b.append(L);
    const use = $("button", "ghost", T.ownUse);
    use.type = "button";
    use.disabled = !w.own.trim();
    use.onclick = () => choose(w.own.trim());
    const f = field2(T.own, "", w.own, (v) => {
      w.own = v;
      use.disabled = !v.trim();
    }, { id: "who-own", ph: T.ownPh });
    const i = f.querySelector("input");
    i.maxLength = 60;
    i.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && w.own.trim()) choose(w.own.trim());
    });
    const r = $("div", "wn-own");
    i.replaceWith(r);
    r.append(i, use);
    b.append(f);
  };
  let fresh = false;
  const today = (b) => {
    const w = who(), dn = dayNo(), iso = isoDay(TODAY), said = w.days.includes(iso);
    b.append($("p", "kick", T.kick + (dn ? " · Day " + dn : "")), lanterns(fresh), $("h2", "wn-say" + (w.say.length > 40 ? " wn-long" : ""), w.say));
    fresh = false;
    const slips = slipDays2();
    if (dn && !said && (slips.has(iso) || slips.has(isoDay(dayBack(1))))) b.append($("p", "wn-mid", T.slip));
    if (!dn) b.append($("p", "wn-mid", T.before));
    else if (said) {
      const p = $("p", "wn-mid wn-ok", T.said);
      p.setAttribute("role", "status");
      b.append(p);
    } else {
      const t = $("button", "btn", T.tap);
      t.type = "button";
      t.onclick = () => {
        if (!w.days.includes(iso)) w.days.push(iso);
        fresh = true;
        finishTool2("identity");
        commit2();
        draw2();
      };
      b.append(t);
    }
    const P = dn ? proof() : [];
    if (P.length) {
      const x = $("div", "wn-proof");
      const l = $("p", "");
      P.forEach((t, n) => l.append($("span", "", t + (n < P.length - 1 ? " ·" : "")), " "));
      x.append($("small", "", T.proof), l);
      b.append(x);
    }
    const c = $("button", "more wn-chg", T.change);
    c.type = "button";
    c.onclick = () => {
      editing = true;
      draw2(true);
    };
    b.append(c);
  };
  SCR.who = {
    title: () => T.kick,
    get noNext() {
      return picking();
    },
    render(b) {
      b.classList.add("wn");
      picking() ? pick(b) : today(b);
    },
    next: () => "Back to the map",
  };
})();
