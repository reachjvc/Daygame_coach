/* eslint-disable */
(() => {
  const QP = window.QuitPicks;
  if (!QP) throw new Error("pick7: public/quit-picks.js did not load");
  function list() {
    const L = [];
    groupsFor().forEach((g) => {
      cardsFor().filter((c) => c.group === g.id && !c.new).forEach((c) => L.push({ key: c.id, q: cardLabel2(c), n: S.rate[c.id] || 0 }));
      extrasFor(g.id).forEach((id) => L.push({ key: id, q: ob(id).says, n: S.orate[id] || 0 }));
    });
    ogFor().forEach((g) => g.ids.forEach((id) => L.push({ key: id, q: ob(id).says, n: S.orate[id] || 0 })));
    S.own8.forEach((it) => L.push({ key: "w:" + it.t, q: it.t, n: it.n || 0, own: true }));
    const seen = /* @__PURE__ */ new Set();
    return QP.pickable(L.filter((x) => seen.has(x.key) ? false : (seen.add(x.key), true)));
  }
  const picks = () => {
    if (S.pick7 && S.pick7.length && S.pick7For !== void 0 && S.pick7For !== S.add) S.pick7 = [];
    return S.pick7 = QP.parsePicks(S.pick7, list().map((x) => x.key));
  };
  DEF.pick7 = [];
  S.pick7 = QP.parsePicks(S.pick7);
  (() => {
    const t = toolById("beliefs");
    if (t && !t.keys.includes("pick7")) t.keys.push("pick7");
  })();
  const toolList9 = toolList2;
  toolList2 = function(t) {
    const L = toolList9(t);
    return t && t.id === "beliefs" && !list().length ? L.filter((k) => k !== "pick7") : L;
  };
  const o8 = SCR.own8;
  const o8Next = o8.next;
  const o8OnNext = o8.onNext;
  o8.next = function() {
    const t = o8Next.apply(this, arguments);
    return list().length && /^(Nothing to add|See your answers)/.test(t) ? "Next" : t;
  };
  o8.onNext = function() {
    const ready = S.bookReady;
    const fresh = S.bookFresh;
    if (o8OnNext) o8OnNext.apply(this, arguments);
    if (list().length) {
      S.bookReady = ready;
      if (fresh === void 0) delete S.bookFresh;
      else S.bookFresh = fresh;
    }
  };
  const bookKey = (it) => {
    if (!it.n || it.n < QP.AGREE) return null;
    if (typeof it.id === "string" && it.id.startsWith("own8-")) return it.q.length > 2 && it.q[0] === "“" && it.q[it.q.length - 1] === "”" ? "w:" + it.q.slice(1, -1) : null;
    return typeof it.id === "string" ? it.id : null;
  };
  const bookParts9 = bookParts2;
  bookParts2 = function() {
    return QP.putPickedFirst(bookParts9.apply(this, arguments), picks(), bookKey, "The ones you believe most");
  };
  const snapshot8Before = snapshot82;
  snapshot82 = function(kind) {
    const box = snapshot8Before.apply(this, arguments);
    const wrap = box.querySelector(".s9-hp");
    if (kind !== "b9-hp" || !wrap) return box;
    const shown = by9(snapData2().filter((x) => x.n >= 3));
    const rows = [...wrap.children].filter((r) => r.classList.contains("s9-hr"));
    if (rows.length !== shown.length) return box;
    const all = list();
    const first = [...new Set(picks().map((k) => shown.findIndex((x) => x.q === (all.find((y) => y.key === k) || {}).q)))].filter((i) => i >= 0);
    wrap.prepend(...first.map((i) => rows[i]));
    return box;
  };
  const fitList = () => {
    const l = document.querySelector("#app .pick7-list");
    if (!l) return;
    l.style.maxHeight = "";
    const foot = document.querySelector("#app .foot");
    const scr = l.closest(".scr");
    const room = innerHeight - (l.getBoundingClientRect().top + scrollY) - (foot ? foot.offsetHeight + (parseFloat(getComputedStyle(foot).marginTop) || 0) + (parseFloat(getComputedStyle(scr).rowGap) || 0) : 0) - (parseFloat(getComputedStyle(scr).paddingBottom) || 0);
    l.style.maxHeight = Math.max(132, Math.floor(room)) + "px";
    const more = () => l.classList.toggle("more", l.scrollHeight - l.clientHeight - l.scrollTop > 4);
    more();
    l.onscroll = more;
  };
  addEventListener("resize", fitList);
  if (document.fonts) document.fonts.ready.then(fitList);
  SCR.pick7 = { title: () => "Your strongest beliefs", render(b) {
    const all = list();
    const cnt = $("span", "pick7-cnt");
    cnt.setAttribute("aria-live", "polite");
    cnt.setAttribute("data-testid", "pick7-count");
    const top = $("div", "pick7-top");
    top.append($("p", "kick", "Your beliefs"), cnt);
    b.append(top, $("h2", "", "Order the most important beliefs"), $("p", "lead pick7-lead", "Pick up to 5 beliefs that feel the strongest to you."));
    const rows = [];
    const paint = (nudge) => {
      const P = picks();
      const full = P.length >= QP.MAX_PICKS;
      cnt.textContent = nudge ? "That’s 5. Take one off first." : P.length + " of 5 picked";
      cnt.classList.toggle("full", full || !!nudge);
      rows.forEach(({ it, r, ck }) => {
        const at = P.indexOf(it.key);
        r.setAttribute("aria-pressed", String(at >= 0));
        r.toggleAttribute("data-full", full && at < 0);
        ck.textContent = at >= 0 ? String(at + 1) : "";
      });
      if (l.isConnected) fitList();
    };
    const l = $("div", "pick7-list");
    let last = null;
    all.forEach((it) => {
      if (it.n !== last) {
        last = it.n;
        l.append($("p", "pick7-div", "You said " + it.n + " · " + SCALE7[it.n - 1].toLowerCase()));
      }
      const r = $("button", "pick7-row" + (it.own ? " own" : ""));
      r.type = "button";
      r.setAttribute("data-testid", "pick7-row");
      const ck = $("span", "pick7-ck");
      ck.setAttribute("aria-hidden", "true");
      r.append(ck, $("span", "pick7-tx", it.own ? "“" + it.q + "”" : it.q));
      if (it.own) r.append($("span", "pick7-tag", "your words"));
      r.onclick = () => {
        const res = QP.togglePick(picks(), it.key);
        S.pick7 = res.picks;
        S.pick7For = S.add;
        save2();
        paint(res.result === "full");
      };
      rows.push({ it, r, ck });
      l.append(r);
    });
    b.append(l);
    paint(false);
    requestAnimationFrame(fitList);
  }, next: () => "Next", ok: () => true, onNext() {
    picks();
    if (!S.bookReady) S.bookFresh = true;
    S.bookReady = true;
  } };
})();
setView2(S.view || "phone");
(async () => {
  const note = document.getElementById("dbnote");
  const t = setTimeout(() => {
    note.hidden = false;
    note.textContent = "";
  }, 1e4);
  let db = null;
  try {
    db = window.claude && window.claude.use ? await window.claude.use("db") : null;
  } catch (e) {
    db = null;
  }
  clearTimeout(t);
  if (!db) {
    note.hidden = false;
    note.textContent = "";
  }
  DB = db;
  if (window.HL) HL.init(db);
  if (window.Decide) Decide.init(db);
  if (window.V2Parts && V2Parts.init) V2Parts.init(db);
  NotesKit.init(db, () => {
    paintMap2();
    const [L, i] = idx2();
    const [base, arg] = L[i].split(":");
    const r = D.r2[arg];
    if (r && (base === "ans" || base === "oans") && deckAt(arg) === deckCards2(r).length - 1) {
      const ta = document.activeElement;
      if (!ta || ta.tagName !== "TEXTAREA") {
        const y = scrollY;
        draw2();
        scrollTo(0, y);
      }
    }
  });
  if (db) db.collection("marks").onSnapshot((snap) => {
    snap.docs.forEach((d) => {
      MARKS[d.id] = new Set(d.data().s || []);
    });
    paintMarks2();
  });
})();
