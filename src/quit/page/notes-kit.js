/* eslint-disable */
const NotesKit = /* @__PURE__ */ (() => {
  let db = null, ready = false, CHG = null;
  const NOTES = {}, LIKES = {}, W = {};
  const fmt = (at) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const list = (k) => {
    const d = NOTES[k];
    if (!d) return [];
    if (Array.isArray(d.notes)) return d.notes;
    return d.text ? [{ id: "old", text: d.text, at: d.at }] : [];
  };
  function videoTime(el) {
    const host = el.closest("article, .opt, .card, .theme") || el.parentElement;
    if (!host) return null;
    let best = null;
    host.querySelectorAll("video").forEach((v) => {
      if (v.currentTime > 0.2 && (!best || !v.paused || best.v.paused)) {
        const cap = v.closest("figure")?.querySelector("figcaption")?.textContent.trim() || "video";
        best = { v, s: `${clock(v.currentTime)} in ${cap}` };
      }
    });
    return best ? best.s : null;
  }
  function build(el) {
    const key = el.dataset.nk;
    if (W[key] && W[key].el.isConnected) return;
    const open = el.hasAttribute("data-nk-open"), like = !el.hasAttribute("data-nk-nolike");
    const box = document.createElement("div");
    box.className = "nk" + (open ? " nk-open" : "");
    box.innerHTML = `
      <div class="nk-row">
        ${like ? `<button type="button" class="nk-like" aria-pressed="false">👍 Like</button>` : ""}
        ${open ? "" : `<button type="button" class="nk-add">+ Note</button>`}
      </div>
      <div class="nk-box" ${open ? "" : "hidden"}>
        <textarea rows="2" placeholder="Your note on this screen (saves as you type)"></textarea>
        <div class="nk-badge" role="status"></div>
        <div class="nk-hist"></div>
      </div>`;
    const target = el.tagName === "TR" ? el.lastElementChild : el;
    target.appendChild(box);
    const w = W[key] = { key, el, box, ta: box.querySelector("textarea"), badge: box.querySelector(".nk-badge"), hist: box.querySelector(".nk-hist"), likeBtn: box.querySelector(".nk-like"), add: box.querySelector(".nk-add"), inner: box.querySelector(".nk-box"), session: null, timer: null, state: "" };
    if (w.add) w.add.onclick = () => {
      w.inner.hidden = false;
      w.add.hidden = true;
      w.ta.focus();
    };
    if (w.likeBtn) w.likeBtn.onclick = () => toggleLike(key);
    w.ta.addEventListener("input", () => typed(w));
    w.ta.addEventListener("blur", () => {
      flush(w);
    });
    paint(w);
  }
  function typed(w) {
    if (!w.session) w.session = { id: Math.random().toString(36).slice(2, 10), at: Date.now(), vt: videoTime(w.el) };
    w.session.text = w.ta.value;
    setBadge(w, "warn", "Not saved yet");
    clearTimeout(w.timer);
    w.timer = setTimeout(() => save(w), 900);
  }
  async function flush(w) {
    if (w.timer) {
      clearTimeout(w.timer);
      await save(w);
    }
    if (w.state === "ok" || !w.session || !w.session.text?.trim()) {
      setTimeout(() => {
        if (document.activeElement === w.ta || w.state !== "ok" && w.session?.text?.trim()) return;
        w.session = null;
        w.ta.value = "";
        paint(w);
      }, 600);
    }
  }
  async function save(w) {
    w.timer = null;
    const s = w.session;
    if (!s) return;
    if (!db) {
      setBadge(w, "err", "");
      return;
    }
    setBadge(w, "saving", "Saving…");
    const at = Date.now();
    const entry = { id: s.id, text: s.text, at };
    if (s.vt) entry.vt = s.vt;
    let all = list(w.key).filter((n) => n.id !== s.id);
    if (s.text.trim()) all = [...all, entry];
    try {
      const last = all[all.length - 1];
      await db.doc("notes/" + w.key).set({ text: last ? last.text : "", at, notes: all });
      NOTES[w.key] = { text: last ? last.text : "", at, notes: all };
      w.state = "ok";
      paint(w);
    } catch (e) {
      setBadge(w, "err", "Not saved. Your text is kept; type or click away to try again.");
    }
  }
  function setBadge(w, kind, text) {
    w.state = kind;
    w.badge.className = "nk-badge nk-" + kind;
    w.badge.textContent = text;
  }
  async function toggleLike(key) {
    const on = !LIKES[key];
    LIKES[key] = on;
    paintLike(key);
    if (CHG) CHG();
    if (!db) return;
    try {
      await db.doc("thumbs/" + key).set({ on, at: Date.now() });
    } catch {
      LIKES[key] = !on;
      paintLike(key);
    }
  }
  function paintLike(key) {
    const b = W[key]?.likeBtn;
    if (!b) return;
    const on = !!LIKES[key];
    b.setAttribute("aria-pressed", on);
    b.textContent = on ? "👍 Liked" : "👍 Like";
  }
  function paint(w) {
    const notes = list(w.key).slice().sort((a, b) => b.at - a.at);
    const shown = w.session ? notes.filter((n) => n.id !== w.session.id) : notes;
    if (notes.length && w.add) {
      w.inner.hidden = false;
      w.add.hidden = true;
    }
    if (!["warn", "err", "saving"].includes(w.state)) {
      if (notes.length) {
        w.badge.className = "nk-badge nk-ok";
        w.badge.textContent = `✓ Saved ${fmt(notes[0].at)} · ${notes.length} note${notes.length > 1 ? "s" : ""} on this`;
      } else {
        w.badge.className = "nk-badge";
        w.badge.textContent = "";
      }
    }
    w.hist.innerHTML = shown.length ? `<div class="nk-hl">Your notes on this (${shown.length}), newest first</div>` + shown.map((n) => `<div class="nk-n"><span class="nk-t">${fmt(n.at)}${n.vt ? ` · at ${esc(n.vt)}` : ""}</span>${esc(n.text)}</div>`).join("") : "";
    paintLike(w.key);
  }
  function scan(root = document) {
    root.querySelectorAll("[data-nk]").forEach(build);
  }
  async function init(dbHandle, onChange) {
    scan();
    db = dbHandle;
    CHG = onChange || null;
    if (!db) return;
    db.collection("thumbs").onSnapshot((s) => {
      s.docs.forEach((d) => LIKES[d.id] = !!d.data().on);
      Object.keys(W).forEach(paintLike);
      if (CHG) CHG();
    });
    db.collection("notes").onSnapshot((s) => {
      s.docs.forEach((d) => NOTES[d.id] = d.data());
      Object.values(W).forEach(paint);
      if (CHG) CHG();
    });
  }
  const has = (k) => !!LIKES[k] || list(k).length > 0;
  return { init, scan, LIKES, has };
})();
