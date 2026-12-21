/* eslint-disable */
window.Decide = (() => {
  const CH = {};
  let db = null;
  let warned = false;
  const NIC = "nicotine";
  const ORIG = { g: {}, slip: null };
  const GROUPS2 = [{ id: "why", name: "Why reasons" }, { id: "gname", name: "Belief screen names" }, { id: "words", name: "Belief card words" }, { id: "ans", name: "Belief answers" }, { id: "p2words", name: "Part 2: belief words" }, { id: "p2ans", name: "Part 2: answers" }, { id: "bintro", name: "Before the answers" }, { id: "line", name: "Stress answer: one sentence" }, { id: "regroup", name: "Rating screens: grouping" }, { id: "tlook", name: "Timeline look" }, { id: "slip", name: "Slip tool name" }, { id: "gum", name: "Gum line" }];
  const pickOf = (id) => CH[id] && CH[id].pick || [];
  const made = (id) => !!(CH[id] && CH[id].at);
  const tst = $("button", "dc-toast");
  tst.type = "button";
  tst.hidden = true;
  document.body.append(tst);
  let tt = null;
  function say(msg, up) {
    tst.textContent = msg;
    tst.hidden = false;
    tst.onclick = () => {
      tst.hidden = true;
      if (up) document.getElementById("dev").scrollIntoView({ block: "start", behavior: "smooth" });
    };
    clearTimeout(tt);
    tt = setTimeout(() => {
      tst.hidden = true;
    }, 5e3);
  }
  function toast(d) {
    if (innerWidth >= 960) return;
    const r = document.getElementById("dev").getBoundingClientRect();
    if (r.bottom > 80) return;
    say("✓ Done. Tap to see it on the screen ↑", true);
  }
  function regroupOpts() {
    const V = D.v6, nm = (x) => x.says || NIC_X + " helps me " + x.y;
    const NIC_X = "Nicotine";
    const cards = CARDS.filter((c) => !(c.hide || []).includes(NIC)).map((c) => ({ id: c.id, g: c.group, t: "helps me " + c.y }));
    const obs = OB.filter((b) => !(b.hide || []).includes(NIC) && b.id !== "justone").map((b) => ({ id: b.id, t: b.says }));
    const fmt = (title, arr) => title + " (" + arr.length + "): " + arr.map((x) => "“" + x.t + "”").join(" · ");
    const today = GSCR.map((g) => [g.name, cards.filter((c) => c.g === g.id)]).concat(D.v3.ogroups.map((g) => [g.name, g.ids.map((id) => obs.find((o) => o.id === id)).filter(Boolean)])).filter((x) => x[1].length);
    const cat = (id) => V.catOf[id] || "2a";
    const byCat = {};
    cards.concat(obs).forEach((x) => {
      (byCat[cat(x.id)] = byCat[cat(x.id)] || []).push(x);
    });
    const order = ["1a", "1b", "2a", "2b", "3a", "3b", "4a"];
    const s1 = order.filter((k) => byCat[k]).map((k) => [V.cats[k], byCat[k]]);
    const split = [];
    order.filter((k) => byCat[k]).forEach((k) => {
      if (k !== "2a") {
        split.push([V.cats[k], byCat[k]]);
        return;
      }
      GSCR.forEach((g) => {
        const a = byCat["2a"].filter((x) => x.g === g.id);
        if (a.length) split.push(["It gives me something: " + g.name.toLowerCase(), a]);
      });
    });
    const txt = (L) => L.map((x) => fmt(x[0], x[1])).join("\n\n");
    return [{ k: "today", who: "As today: " + today.length + " screens", text: txt(today) + "\n\nThe last four screens already follow the new belief categories; the first three are all “It gives me something”.", from: "What you clicked through above. “Just one won't hurt” moves out to the craving and slip tools (Beliefs v3, your 👍)." }, { k: "cats", who: "Exactly the belief categories: " + s1.length + " screens", text: txt(s1) + "\n\n“It gives me something” would be one long screen. Categories 1b “I can control it” is not asked for nicotine (rule on Beliefs v3).", from: V.catSource }, { k: "split", who: "Categories, with “It gives me something” split by theme: " + split.length + " screens", text: txt(split) + "\n\nSame as the second way, but short screens on a phone.", from: V.catSource }];
  }
  let LIST = null;
  function list() {
    if (LIST) return LIST;
    const L = [];
    GSCR.forEach((g) => {
      ORIG.g[g.id] = ORIG.g[g.id] || g.name;
      const R = D.review["g:" + g.id] || {};
      if (!R.opts) return;
      L.push({ id: "gname-" + g.id, group: "gname", screens: ["g:" + g.id], q: "Name on top of this screen", nic: true, opts: R.opts.map((o) => {
        const t = o[1].replace(/\s*\(now\)$/, "");
        return { k: t, label: t };
      }) });
    });
    L.push({ id: "why-" + NIC, group: "why", screens: ["why"], q: "Which reasons are tiles? Tap to keep or drop. The screen shows your kept ones.", many: true, nic: true, opts: WHY.pools[NIC].map((o) => ({ k: o[0], label: o[1], who: WHY.srcName[o[2]] || o[2], draft: !!o[3] })) });
    CARDS.filter((c) => !(c.hide || []).includes(NIC)).forEach((c) => {
      const r = D.r2[c.id];
      if (!r) return;
      const ws = r.words.filter((w) => w.useable);
      if (ws.length) L.push({ id: "words-" + c.id, group: "words", screens: ["ans:" + c.id], q: "Words on the card", nic: true, card: c.id, opts: ws.map((w) => ({ k: w.k, label: "Nicotine helps me " + w.t.charAt(0).toLowerCase() + w.t.slice(1), val: w.t, who: w.src })) });
      const as = r.ans.filter((a) => !a.about || !a.about.length || a.about.includes(NIC));
      if (as.length) L.push({ id: "ans-" + c.id, group: "ans", screens: ["ans:" + c.id], q: "The answer", nic: true, card: c.id, long: true, opts: as.map((a) => ({ k: a.k, who: a.who, tags: (a.ez ? [""] : []).concat(a.tags || []), from: a.from, url: a.url, text: a.t })) });
    });
    OB.filter((b) => !(b.hide || []).includes(NIC)).forEach((b) => {
      const r = D.r2[b.id];
      if (!r) return;
      if (r.words.length) L.push({ id: "words-" + b.id, group: "p2words", screens: ["oans:" + b.id], q: "How the belief is worded", nic: true, ob: b.id, opts: r.words.map((w) => ({ k: w.k, label: w.t, val: w.t, who: w.src })) });
      if (r.ans.length) L.push({ id: "ans-" + b.id, group: "p2ans", screens: ["oans:" + b.id], q: "The answer", nic: true, ob: b.id, long: true, opts: r.ans.map((a) => ({ k: a.k, who: a.who, tags: (a.ez ? [""] : []).concat(a.tags || []), from: a.from, url: a.url, text: a.t })) });
    });
    L.push({ id: "bintro", group: "bintro", screens: ["bintro"], q: D.v2.bintro.q.replace("", ""), opts: D.v2.bintro.opts.map((o) => {
      const f = (t) => t.replace(/^\{X\}/, "Nicotine").replace(/\{X\}/g, "nicotine").replace(/\{it\}/g, "nicotine").replace(/\{n\}/g, "4");
      return { k: o[0], label: f(o[1]) + " … " + f(o[2]), val: o };
    }) });
    L.push({ id: "line-cope", group: "line", screens: ["ans:cope"], q: D.v2.copeLine.q, nic: true, card: "cope", opts: [{ k: "now", label: D.v2.copeLine.now, val: null }].concat(D.v2.copeLine.opts.map((o) => ({ k: o[0], label: o[1], val: o[1], who: o[2] }))) });
    L.push({ id: "regroup", group: "regroup", screens: ["g:fun"], q: "", nic: true, long: true, opts: regroupOpts() });
    L.push({ id: "tlook", group: "tlook", screens: ["lineA", "lineB", "lineC"], q: "Which timeline look? After you pick, the flow shows only that one.", opts: [["lineA", "A: pins on a line"], ["lineB", "B: the curve"], ["lineC", "C: story path"]].map((o) => ({ k: o[0], label: o[1] })) });
    L.push({ id: "slipname", group: "slip", screens: ["slip"], q: "Name of this tool (shows in the menu)", opts: [["a", "Had a slip?", "Find what set it off"], ["b", "Learn from a slip", ""], ["c", "What happened?", ""]].map((o) => ({ k: o[0], label: o[1] + (o[2] ? " · " + o[2] : ""), name: o[1], line: o[2] })) });
    L.push({ id: "gum", group: "gum", screens: ["sosmore"], q: `Keep the line "If you use gum or lozenges: use one now"? (4 apps have it; it's not in your five steps.)`, opts: [{ k: "keep", label: "Keep it" }, { k: "cut", label: "Cut it" }] });
    LIST = L;
    return L;
  }
  const byId = (id) => list().find((d) => d.id === id);
  const isNic = () => S.add === NIC;
  function word(id) {
    if (!isNic()) return null;
    const d = byId("words-" + id);
    const p = pickOf("words-" + id)[0];
    const o = d && d.opts.find((x) => x.k === p);
    return o ? o.val : null;
  }
  function ans(id) {
    if (!isNic()) return null;
    const d = byId("ans-" + id);
    const p = pickOf("ans-" + id)[0];
    const o = d && d.opts.find((x) => x.k === p);
    return o ? o.text.split(/\n{2,}/) : null;
  }
  function line(id) {
    if (!isNic()) return null;
    const d = byId("line-" + id);
    const p = pickOf("line-" + id)[0];
    const o = d && d.opts.find((x) => x.k === p);
    return o ? o.val : null;
  }
  function bintro() {
    const d = byId("bintro");
    const o = d.opts.find((x) => x.k === pickOf("bintro")[0]);
    return o ? o.val : null;
  }
  function why(add) {
    return add === NIC && made("why-" + NIC) ? pickOf("why-" + NIC) : null;
  }
  const tlook = () => pickOf("tlook")[0] || null;
  const gumCut = () => pickOf("gum")[0] === "cut";
  function apply() {
    GSCR.forEach((g) => {
      ORIG.g[g.id] = ORIG.g[g.id] || g.name;
      const p = isNic() && pickOf("gname-" + g.id)[0];
      g.name = p || ORIG.g[g.id];
    });
    const t = toolById("slip");
    if (!ORIG.slip) ORIG.slip = { name: t.name, line: t.line };
    const o = byId("slipname").opts.find((x) => x.k === pickOf("slipname")[0]);
    t.name = o ? o.name : ORIG.slip.name;
    if (o && o.line) t.line = o.line + ".";
    else t.line = ORIG.slip.line;
  }
  function onScreen(d, o) {
    if (d.group === "why") return (why(NIC) || WHY.pools[NIC].filter((x) => x[3]).map((x) => x[0])).includes(o.k);
    if (d.group === "words") return card(d.card).y === o.val;
    if (d.group === "p2words") return ob(d.ob).says === o.val;
    if (d.group === "ans") return pickOf(d.id)[0] ? pickOf(d.id)[0] === o.k : o.k === ((D.r2[d.card] || {}).def || "o5-" + d.card);
    if (d.group === "bintro") return pickOf(d.id)[0] ? pickOf(d.id)[0] === o.k : o.k === "b1";
    if (d.group === "line") return pickOf(d.id)[0] ? pickOf(d.id)[0] === o.k : o.k === "now";
    if (d.group === "p2ans") return pickOf(d.id)[0] === o.k;
    if (d.group === "gname") return GSCR.find((g) => "gname-" + g.id === d.id).name === o.k;
    if (d.group === "tlook") return pickOf(d.id)[0] ? pickOf(d.id)[0] === o.k : S.at === o.k;
    if (d.group === "slip") return toolById("slip").name === o.name;
    if (d.group === "gum") return gumCut() ? o.k === "cut" : o.k === "keep";
    return false;
  }
  async function choose(d, o) {
    let pick;
    if (d.many) {
      const cur = made(d.id) ? pickOf(d.id) : d.opts.filter((x) => onScreen(d, x)).map((x) => x.k);
      pick = cur.includes(o.k) ? cur.filter((x) => x !== o.k) : cur.concat(o.k);
    } else pick = pickOf(d.id)[0] === o.k ? [] : [o.k];
    const doc = { pick, at: Date.now() };
    if (!d.many && !pick.length) doc.at = 0;
    if (d.many && made(d.id) === false) {
    }
    const draft = d.many ? d.opts.filter((x) => x.draft).map((x) => x.k).sort().join() : null;
    if (d.many && pick.slice().sort().join() === draft) doc.at = 0;
    CH[d.id] = doc;
    apply();
    if (d.id === "tlook" && /^line[ABC]$/.test(S.at)) {
      S.at = pick[0] || S.at;
      commit2();
    }
    const y = scrollY;
    draw2();
    scrollTo(0, y);
    toast(d);
    if (!db) {
      if (!warned) {
        warned = true;
        const n = document.getElementById("dbnote");
        n.hidden = false;
        n.textContent = "";
      }
      return;
    }
    try {
      await db.doc("choice/" + d.id).set(doc);
    } catch (e) {
      const n = document.getElementById("dbnote");
      n.hidden = false;
      n.textContent = "A choice did not save. Tap it again.";
    }
  }
  function box(key) {
    const ds = list().filter((d) => d.screens.includes(key) && (!d.nic || isNic()));
    if (!ds.length) {
      if (list().some((d) => d.screens.includes(key))) {
        const p = $("div", "dc");
        p.append($("p", "small", "The choices on this screen are for nicotine. Pick Nicotine on the first screen to see them."));
        return p;
      }
      return null;
    }
    const wrap = $("div", "dc");
    ds.forEach((d) => {
      const sec = $("section", "dc-one");
      sec.dataset.dc = d.id;
      const hd = $("div", "dc-hd");
      hd.append($("b", "", "Your choice"), $("span", "", made(d.id) ? "✓ Chosen" : "Not chosen yet"));
      sec.append(hd, $("h3", "", d.q));
      sec.append($("p", "small", d.group === "tlook" && !made(d.id) ? 'You are looking at the one marked "On the screen now"; the next screens show the others. Choose one, and the flow keeps only that one.' : d.many ? (made(d.id) ? "Tap to keep or drop." : 'The screen shows our draft (marked "On the screen now"). Tap Keep or Drop to start your own list.') + " Select any words to rewrite or comment on them." : made(d.id) ? "Tap your pick again to go back to our draft. Select any words to rewrite or comment on them." : 'The screen shows our draft (marked "On the screen now"). Tap one to choose it. Select any words to rewrite or comment on them.'));
      if (d.group === "p2ans" && !made(d.id)) sec.append($("p", "small", "On the screen now: our 1 Dec draft, which is not one of these."));
      const ol = $("div", "dc-opts");
      d.opts.forEach((o, i) => {
        const on = onScreen(d, o);
        const chosen = d.many ? made(d.id) && pickOf(d.id).includes(o.k) : pickOf(d.id)[0] === o.k;
        const it = $("div", "dc-opt" + (on ? " on" : "") + (d.long ? " long" : ""));
        const top2 = $("div", "dc-top");
        if (d.long) top2.append($("b", "", i + 1 + ". " + o.who));
        else top2.append($("b", "", o.label));
        (o.tags || []).forEach((t) => top2.append($("span", "o-chip" + (t === "" ? " ez" : ""), t)));
        if (!d.long && o.who) top2.append($("span", "o-chip", o.who));
        if (on) top2.append($("span", "o-chip shown", made(d.id) ? "On the screen now" : "On the screen now · our draft"));
        it.append(top2);
        if (d.long) {
          const tx = $("div", "dc-text");
          o.text.split(/\n{2,}/).forEach((p) => tx.append($("p", "", p)));
          it.append(tx);
          if (o.from) it.append($("p", "small", "Built from: " + o.from));
          if (o.url && /^https:\/\//.test(o.url)) {
            const a = $("a", "dc-src", "Source");
            a.href = o.url;
            a.target = "_blank";
            a.rel = "noopener";
            it.append(a);
          }
        }
        const bt = $("button", "dc-pick", d.many ? made(d.id) ? chosen ? "✓ Kept · tap to drop" : "Keep" : on ? "Drop it" : "Keep" : chosen ? "✓ Your pick" : "Choose this");
        bt.type = "button";
        bt.setAttribute("data-testid", "choice-" + d.id + "-" + o.k);
        bt.setAttribute("aria-pressed", String(d.many ? made(d.id) && chosen : chosen));
        bt.onclick = () => choose(d, o);
        it.append(bt);
        ol.append(it);
      });
      sec.append(ol);
      wrap.append(sec);
    });
    return wrap;
  }
  function goTo(d) {
    if (d.nic && S.add !== NIC) {
      S.add = NIC;
      S.prods = [];
    }
    if (!S.add) {
      S.add = NIC;
      S.prods = [];
    }
    let ticked = null;
    if (d.card && !S.picks.includes(d.card)) {
      S.rate[d.card] = 4;
      syncRates2();
      ticked = card(d.card).y;
    }
    if (d.ob && !S.opicks.includes(d.ob)) {
      S.orate[d.ob] = 4;
      syncRates2();
      ticked = ob(d.ob).says;
    }
    let k = d.screens[0];
    if (d.id === "tlook" && tlook()) k = tlook();
    apply();
    commit2();
    jump2(k);
    setTimeout(() => {
      const el = document.querySelector('#rvin [data-dc="' + d.id + '"]');
      if (el) el.scrollIntoView({ block: "start" });
      if (ticked) say("I rated “" + ticked + "” a 4 (agree) for you, so this screen shows.", false);
    }, 50);
  }
  function top() {
    const host = document.getElementById("dchoices");
    if (!host) return;
    host.replaceChildren();
    const L = list();
    const n = L.filter((d) => made(d.id)).length;
    host.append($("p", "dc-sum", "Your choices: " + n + " of " + L.length + " made. Tap a group to go to its next open choice."));
    const row = $("div", "dc-groups");
    GROUPS2.forEach((g) => {
      const ds = L.filter((d) => d.group === g.id);
      if (!ds.length) return;
      const m = ds.filter((d) => made(d.id)).length;
      const bt = $("button", "dc-g" + (m === ds.length ? " done" : ""), "");
      bt.type = "button";
      bt.append($("span", "", g.name), $("b", "", m + "/" + ds.length));
      bt.onclick = () => {
        const open = ds.filter((d) => !made(d.id));
        const shown = open.find((d) => d.card && S.picks.includes(d.card) || d.ob && S.opicks.includes(d.ob));
        goTo(shown || open[0] || ds[0]);
      };
      row.append(bt);
    });
    host.append(row);
  }
  if (D.review.why) D.review.why.name = "Why you want to quit";
  function init(handle) {
    db = handle;
    apply();
    top();
    if (!db) return;
    db.collection("choice").onSnapshot((snap) => {
      snap.docs.forEach((d) => {
        CH[d.id] = d.data();
      });
      apply();
      top();
      const ta = document.activeElement;
      if (!ta || ta.tagName !== "TEXTAREA") {
        const y = scrollY;
        draw2();
        scrollTo(0, y);
      }
    });
  }
  return { init, box, top, word, ans, why, line, bintro, tlook, gumCut, apply, list, CH };
})();
