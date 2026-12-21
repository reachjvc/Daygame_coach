/* eslint-disable */
window.V2Parts = (() => {
  const P = D.v3.p2, P2 = D.v2.p2;
  let db = null;
  const BEL = {};
  const host = document.getElementById("p2");
  if (!host) return {};
  const nk = (key, open) => {
    const d = $("div", "p2-nk");
    d.dataset.nk = key;
    if (open) d.setAttribute("data-nk-open", "");
    return d;
  };
  function section(id, title, intro) {
    const s = $("section", "p2-sec");
    s.id = "p2-" + id;
    s.append($("h2", "", title));
    if (intro) s.append($("p", "p2-intro", intro));
    return s;
  }
  function render() {
    host.replaceChildren();
    const hd = $("div", "p2-head");
    hd.append($("p", "p2-k", "Part 2"), $("h1", "", ""), $("p", "", ""));
    const jumps = $("div", "p2-jumps");
    [["notes", "Your notes"], ["orig", "The original"], ["diff", "Where we differ"], ["facts", "Their fact questions"], ["open", "Still open from v2"]].forEach(([k, t]) => {
      const a = $("a", "", t);
      a.href = "#p2-" + k;
      jumps.append(a);
    });
    hd.append(jumps);
    host.append(hd);
    const n = section("notes", "Where your notes went", null);
    P.ledger.rows.forEach(([you, did], i) => {
      const c = $("article", "p2-idea");
      c.append($("p", "p2-you", you), $("p", "", did), nk("v3-led-" + i));
      n.append(c);
    });
    host.append(n);
    const o = section("orig", P.orig.title, null);
    const og = $("div", "p2-orig");
    const fig = $("figure", "p2-shot");
    const im = $("img");
    im.src = D.v3img;
    im.alt = "";
    fig.append(im, $("figcaption", "", "Their step 4 of 9 on a phone (14 Nov). The red lines are their own form errors."));
    og.append(fig);
    const ol = $("div", "p2-steps");
    P.orig.steps.forEach((t, i) => {
      const c = $("div", "p2-step");
      c.append($("p", "", t), nk("v3-orig-" + i));
      ol.append(c);
    });
    const mail = $("div", "p2-step");
    const pre = $("div", "p2-mail");
    P.orig.mail.split(/\n{2,}/).forEach((t) => pre.append($("p", "", t)));
    mail.append($("b", "", "Their result email, one belief"), pre, $("p", "small", P.orig.mailNote), nk("v3-orig-mail"));
    ol.append(mail);
    og.append(ol);
    o.append(og);
    host.append(o);
    const df = section("diff", P.diffs.title, null);
    P.diffs.rows.forEach(([t, x], i) => {
      const c = $("article", "p2-idea");
      c.append($("h3", "", t), $("p", "", x), nk("v3-diff-" + i));
      df.append(c);
    });
    host.append(df);
    const f = section("facts", P.facts.title, null);
    const fc = $("article", "p2-idea");
    const ul = $("ol", "p2-scr");
    P.facts.list.forEach((t) => ul.append($("li", "", t)));
    fc.append(ul, $("p", "small", P.facts.note), $("p", "p2-mine", ""), nk("v3-facts"));
    f.append(fc);
    host.append(f);
    const bl = section("open", P.open, P2.beliefs.intro);
    const src = { picker: "On your list in the belief picker", flow: "Only in the flow" };
    let total = 0, none = 0, noneOnly = 0;
    P2.beliefs.groups.forEach(([gn, rows]) => {
      if (!rows.length) return;
      const gs = $("div", "p2-bg");
      gs.append($("h3", "", gn + " (" + rows.length + ")"));
      rows.forEach(([id, t, where, from, only]) => {
        total++;
        if (where === "none") {
          none++;
          if (only) noneOnly++;
        }
        const row = $("div", "p2-b");
        row.dataset.bel = id;
        const top = $("div", "p2-bt");
        top.append($("b", "", "“" + t + "”"));
        const meta = $("div", "p2-chips");
        meta.append($("span", "p2-chip w-" + where, where === "none" ? "In no screen yet" : "Rated in the flow now"), $("span", "p2-chip", src[from]));
        if (only) meta.append($("span", "p2-chip", only + " only"));
        top.append(meta);
        row.append(top);
        const acts = $("div", "p2-acts");
        [["in", "In the flow"], ["later", "Later"], ["out", "Out"]].forEach(([k, l]) => {
          const b = $("button", "p2-pick", l);
          b.type = "button";
          b.dataset.k = k;
          b.onclick = () => pickBel(id, k);
          acts.append(b);
        });
        row.append(acts, nk("v2-bel-" + id));
        gs.append(row);
      });
      bl.append(gs);
    });
    bl.insertBefore($("p", "p2-count", total + " beliefs. " + none + " are in no screen yet (" + noneOnly + " of those are porn or gambling only)."), bl.children[2]);
    bl.append($("p", "p2-dbn", ""), nk("v2-bel", true));
    P2.ideas.list.filter(([k]) => k === "s3" || k === "s4").forEach(([k, t, x]) => {
      const c = $("article", "p2-idea");
      c.append($("h3", "", "My suggestion: " + t), $("p", "", x), nk("v2-idea-" + k));
      bl.append(c);
    });
    host.append(bl);
    paintBel();
  }
  function paintBel() {
    host.querySelectorAll(".p2-b").forEach((row) => {
      const p = BEL[row.dataset.bel] && BEL[row.dataset.bel].pick;
      row.querySelectorAll(".p2-pick").forEach((b) => {
        const on = b.dataset.k === p;
        b.setAttribute("aria-pressed", String(on));
        b.textContent = (on ? "✓ " : "") + { in: "In the flow", later: "Later", out: "Out" }[b.dataset.k];
      });
      row.classList.toggle("done", !!p);
    });
  }
  async function pickBel(id, k) {
    const cur = BEL[id] && BEL[id].pick;
    const doc = cur === k ? { pick: null, at: Date.now() } : { pick: k, at: Date.now() };
    BEL[id] = doc;
    paintBel();
    const n = host.querySelector(".p2-dbn");
    if (!db) {
      n.textContent = "";
      return;
    }
    try {
      await db.doc("bel/" + id).set(doc);
      n.textContent = "";
    } catch (e) {
      n.textContent = "A pick did not save. Tap it again.";
    }
  }
  render();
  async function init(handle) {
    db = handle;
    if (!db) return;
    db.collection("bel").onSnapshot((s) => {
      s.docs.forEach((d) => {
        BEL[d.id] = d.data();
      });
      paintBel();
    });
  }
  return { init };
})();
window.V6 = (() => {
  const PICK = {};
  const els = [];
  let db = null;
  const status = [];
  const mk = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  };
  const paint = () => {
    els.forEach(({ id, k, b }) => {
      const pk = PICK[id] && PICK[id].pick;
      const on = Array.isArray(pk) ? pk.includes(k) : pk === k;
      b.setAttribute("aria-pressed", String(on));
      b.textContent = on ? "✓ Your pick" : "Choose this";
      b.closest(".dc-opt").classList.toggle("v6-on", !!on);
    });
    status.forEach(({ id, s }) => {
      const pk = PICK[id] && PICK[id].pick;
      s.textContent = (Array.isArray(pk) ? pk.length : pk) ? "✓ Chosen" : "Not chosen yet";
    });
  };
  const unsaved = {};
  async function flush() {
    if (!db) return;
    for (const id of Object.keys(unsaved)) {
      try {
        await db.doc("v6pick/" + id).set(PICK[id]);
        delete unsaved[id];
        unsaved.__msg && unsaved.__msg[id] && (unsaved.__msg[id].textContent = "");
      } catch (e) {
        return false;
      }
    }
    return true;
  }
  const MSG = {};
  setInterval(() => {
    if (Object.keys(unsaved).length) flush();
  }, 4e3);
  async function choose(id, k, msg, many) {
    const cur = PICK[id] && PICK[id].pick;
    const doc = many ? { pick: (Array.isArray(cur) ? cur : []).includes(k) ? cur.filter((x) => x !== k) : (Array.isArray(cur) ? cur : []).concat(k), at: Date.now() } : { pick: cur === k ? null : k, at: Date.now() };
    PICK[id] = doc;
    paint();
    unsaved[id] = true;
    unsaved.__msg = unsaved.__msg || {};
    unsaved.__msg[id] = msg;
    if (!db) {
      msg.textContent = "Not saved yet: it will be saved as soon as the page can reach its storage. Your pick stays on the screen.";
      return;
    }
    try {
      await db.doc("v6pick/" + id).set(doc);
      delete unsaved[id];
      msg.textContent = "";
    } catch (e) {
      msg.textContent = "Not saved yet: trying again in a few seconds. Your pick stays on the screen.";
    }
  }
  function pick(id, q, opts, lean, many) {
    const sec = mk("section", "dc-one v6-pick");
    sec.dataset.v6 = id;
    const hd = mk("div", "dc-hd");
    const st = mk("span", "", "Not chosen yet");
    hd.append(mk("b", "", "Your choice"), st);
    status.push({ id, s: st });
    sec.append(hd, mk("h3", "", q));
    if (lean) sec.append(mk("p", "small v6-lean", lean));
    sec.append(mk("p", "small", many ? "Nothing is chosen. Tap every one you want; tap again to undo." : "Nothing is chosen. Tap one; tap again to undo."));
    const msg = mk("p", "small v6-msg", "");
    const ol = mk("div", "dc-opts");
    opts.forEach((o) => {
      const it = mk("div", "dc-opt");
      const top = mk("div", "dc-top");
      top.append(mk("b", "", o.label));
      it.append(top);
      if (o.sub) it.append(mk("p", "small", o.sub));
      const b = mk("button", "dc-pick", "Choose this");
      b.type = "button";
      b.setAttribute("data-testid", "choice-" + id + "-" + o.k);
      b.setAttribute("aria-pressed", "false");
      b.onclick = () => choose(id, o.k, msg, many);
      els.push({ id, k: o.k, b });
      it.append(b);
      ol.append(it);
    });
    sec.append(ol, msg);
    paint();
    return sec;
  }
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
      flush();
      db.collection("v6pick").onSnapshot((s) => {
        s.docs.forEach((d) => {
          if (!unsaved[d.id]) PICK[d.id] = d.data();
        });
        paint();
      });
    } else if (tries > 40) clearInterval(iv);
  }, 500);
  return { pick, mk };
})();
