/* eslint-disable */
window.HL = (() => {
  let db = null;
  const ALL = {};
  let pend = null;
  const strip = (s) => String(s).replace(/\s+/g, "");
  const scrKey = () => {
    if (document.querySelector(".b7-jbody")) return "book";
    const [L, i] = idx2();
    return L[i];
  };
  const scr = () => app.querySelector(".scr");
  const roots = () => [document.querySelector(".b7-jbody"), scr(), document.querySelector("#rvin .dc")].filter(Boolean);
  const fmt = (at) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const btn = $("button", "hl-btn", "✎ Note on this");
  btn.type = "button";
  btn.hidden = true;
  document.body.append(btn);
  const sheet = $("div", "hl-sheet");
  sheet.hidden = true;
  sheet.setAttribute("role", "dialog");
  sheet.setAttribute("aria-label", "Note on the words you picked");
  document.body.append(sheet);
  function selInfo() {
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
    const r = sel.getRangeAt(0);
    const root = roots().find((x) => x.contains(r.commonAncestorContainer));
    if (!root) return null;
    const a = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
    if (a.closest("textarea, input, button, .nk")) return null;
    const quote = sel.toString().trim();
    if (strip(quote).length < 2) return null;
    const pre = document.createRange();
    pre.setStart(root, 0);
    pre.setEnd(r.startContainer, r.startOffset);
    const full = root.textContent;
    const off = pre.toString().length;
    return { quote, before: full.slice(Math.max(0, off - 40), off), after: full.slice(off + r.toString().length, off + r.toString().length + 40), rect: r.getBoundingClientRect() };
  }
  let t = null;
  function onSel() {
    clearTimeout(t);
    t = setTimeout(() => {
      if (!sheet.hidden) return;
      const s = selInfo();
      if (!s) {
        btn.hidden = true;
        pend = null;
        return;
      }
      pend = s;
      btn.hidden = false;
      const bw = btn.offsetWidth || 150;
      const x = Math.min(Math.max(8, s.rect.left + s.rect.width / 2 - bw / 2), innerWidth - bw - 8);
      const touch = matchMedia("(pointer: coarse)").matches;
      let y = touch ? s.rect.bottom + 10 : s.rect.top - 52;
      if (y > innerHeight - 56) y = Math.max(8, s.rect.top - 52);
      if (y < 8) y = s.rect.bottom + 10;
      btn.style.left = x + "px";
      btn.style.top = y + "px";
    }, 180);
  }
  document.addEventListener("selectionchange", onSel);
  btn.addEventListener("mousedown", (e) => e.preventDefault());
  btn.addEventListener("click", () => {
    if (!pend) return;
    const p = pend;
    btn.hidden = true;
    open({ quote: p.quote, before: p.before, after: p.after }, []);
  });
  addEventListener("scroll", () => {
    if (!btn.hidden) onSel();
  }, { passive: true });
  function open(q, olds) {
    sheet.replaceChildren();
    sheet.hidden = false;
    const hd = $("div", "hl-hd");
    hd.append($("b", "", olds.length ? "Your notes on these words" : "Note on these words"));
    const x = $("button", "hl-x", "✕");
    x.type = "button";
    x.setAttribute("aria-label", "Close");
    x.onclick = close;
    hd.append(x);
    sheet.append(hd);
    sheet.append($("blockquote", "hl-q", q.quote));
    olds.forEach((n) => {
      const d = $("div", "hl-old");
      d.append($("small", "", fmt(n.at) + (n.kind ? " · " + (n.kind === "rewrite" ? "Rewrite" : "Comment") : "")), $("p", "", n.text));
      sheet.append(d);
    });
    let kind = "";
    const kinds = $("div", "hl-k");
    [["rewrite", "Rewrite"], ["comment", "Comment"]].forEach(([k, l]) => {
      const b = $("button", "", l);
      b.type = "button";
      b.setAttribute("aria-pressed", "false");
      b.onclick = () => {
        kind = kind === k ? "" : k;
        kinds.querySelectorAll("button").forEach((o) => o.setAttribute("aria-pressed", String(o === b && kind === k)));
        ta.placeholder = kind === "rewrite" ? "How it should say it" : kind === "comment" ? "Your comment" : "Rewrite it, or say what's wrong";
      };
      kinds.append(b);
    });
    sheet.append(kinds);
    const ta = $("textarea");
    ta.rows = 4;
    ta.placeholder = "Rewrite it, or say what's wrong";
    sheet.append(ta);
    if (kinds) {
      const tx = q.quote;
      kinds.firstChild.addEventListener("click", () => {
        if (kind === "rewrite" && !ta.value.trim()) {
          ta.value = tx;
          ta.focus();
          ta.select();
        }
      });
    }
    const st = $("p", "hl-st");
    st.setAttribute("role", "status");
    const ft = $("div", "hl-ft");
    const cn = $("button", "ghost", "Cancel");
    cn.type = "button";
    cn.onclick = close;
    const sv2 = $("button", "btn", "Save note");
    sv2.type = "button";
    sv2.disabled = true;
    ta.addEventListener("input", () => {
      sv2.disabled = !ta.value.trim();
    });
    sv2.onclick = async () => {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const doc = { screen: scrKey(), add: S.add || "", quote: q.quote, before: q.before || "", after: q.after || "", kind, text: ta.value.trim(), at: Date.now() };
      if (!db) {
        st.textContent = "";
        st.className = "hl-st err";
        return;
      }
      sv2.disabled = true;
      st.textContent = "Saving…";
      st.className = "hl-st";
      try {
        await db.doc("hl/" + id).set(doc);
        ALL[id] = doc;
        close();
        paint();
        panel();
      } catch (e) {
        sv2.disabled = false;
        st.textContent = "Not saved. Your text is still here; try again.";
        st.className = "hl-st err";
      }
    };
    ft.append(cn, sv2);
    sheet.append(st, ft);
    setTimeout(() => ta.focus({ preventScroll: true }), 30);
  }
  function close() {
    sheet.hidden = true;
    pend = null;
    const s = getSelection();
    if (s) s.removeAllRanges();
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !sheet.hidden) close();
  });
  const mine = () => {
    const k = scrKey();
    return Object.entries(ALL).filter(([, d]) => d.screen === k).sort((a, b) => a[1].at - b[1].at);
  };
  function paint() {
    roots().forEach(paintIn);
  }
  function paintIn(root) {
    root.querySelectorAll("mark.hlm").forEach((m) => {
      const p = m.parentNode;
      m.replaceWith(...m.childNodes);
      p.normalize();
    });
    const groups = {};
    mine().forEach(([id, d]) => {
      const g = strip(d.quote);
      (groups[g] = groups[g] || { q: d, list: [] }).list.push(d);
    });
    Object.values(groups).forEach(({ q, list }) => {
      const nodes = [];
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => n.parentElement.closest("textarea, button, .nk, .foot, .dc-pick") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
      let s = "";
      const map = [];
      for (let n; n = w.nextNode(); ) {
        nodes.push(n);
        for (let i = 0; i < n.data.length; i++) if (!/\s/.test(n.data[i])) {
          s += n.data[i];
          map.push([n, i]);
        }
      }
      const need = strip(q.quote);
      if (!need) return;
      const hits = [];
      for (let at2 = s.indexOf(need); at2 >= 0; at2 = s.indexOf(need, at2 + 1)) hits.push(at2);
      if (!hits.length) return;
      const bf = strip(q.before).slice(-15);
      const at = hits.find((h) => bf && s.slice(0, h).endsWith(bf)) ?? hits[0];
      const per = /* @__PURE__ */ new Map();
      for (let k = at; k < at + need.length; k++) {
        const [n, i] = map[k];
        const v = per.get(n) || [i, i];
        v[1] = i;
        per.set(n, v);
      }
      per.forEach(([a, b], n) => {
        const r = document.createRange();
        r.setStart(n, a);
        r.setEnd(n, b + 1);
        const m = $("mark", "hlm");
        m.title = list.length + " note" + (list.length > 1 ? "s" : "") + " · tap to read";
        m.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          open(q, list);
        };
        try {
          r.surroundContents(m);
        } catch (e) {
        }
      });
    });
  }
  function panel() {
    const old = rvin.querySelector(".hl-panel");
    if (old) old.remove();
    const items = mine();
    const box = $("div", "hl-panel");
    box.append($("h3", "", "Your highlights on this screen" + (items.length ? " (" + items.length + ")" : "")));
    if (!items.length) box.append($("p", "small", 'Select any words on the screen, then tap "✎ Note on this".'));
    items.slice().reverse().forEach(([, d]) => {
      const it = $("div", "hl-old");
      it.append($("small", "", fmt(d.at) + (d.kind ? " · " + (d.kind === "rewrite" ? "Rewrite" : "Comment") : "")), $("blockquote", "hl-q", d.quote), $("p", "", d.text));
      box.append(it);
    });
    const host = [...rvin.children].find((c) => c.querySelector && c.querySelector(".nk"));
    if (host) host.after(box);
    else rvin.append(box);
  }
  function init(handle) {
    db = handle;
    if (!db) return;
    db.collection("hl").onSnapshot((snap) => {
      snap.docs.forEach((d) => {
        ALL[d.id] = d.data();
      });
      if (sheet.hidden && !getSelection().toString()) paint();
      panel();
    });
  }
  const selecting = () => !!(getSelection() && getSelection().toString().trim());
  return { init, paint, panel, selecting };
})();
