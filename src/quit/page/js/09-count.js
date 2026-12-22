// THE VISITOR COUNT (his ask, 22 Dec: "how many walked through each step, how long it took, where they got stuck").
// Each screen shown, Back, a tap on a grey Next, leaving and coming back, and a few actions are sent to /api/visits
// in small batches, as "ms since the tab opened | kind | tool | screen key | action". Never a word the visitor typed
// or an answer, only the names of screens and the habit picked. The visit's id lives in this script's memory only:
// nothing is written to the phone, and it ends with the tab. Not sent at all: in ?present=1, on his PC's servers,
// and when the browser asks not to be tracked (Global Privacy Control, Do Not Track).
// What the server accepts: src/visits/events.ts. The dashboard: app/admin/visitors.
const Count = (() => {
  const off = (() => {
    try {
      if (new URLSearchParams(location.search).getAll("present").includes("1")) return true;
      if (navigator.globalPrivacyControl === true || navigator.doNotTrack === "1" || window.doNotTrack === "1") return true;
      return !/^https:$/.test(location.protocol) && !window.__countAnywhere;
    } catch {
      return true;
    }
  })();
  const uuid = () => {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    const b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = b[6] & 15 | 64;
    b[8] = b[8] & 63 | 128;
    const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
    return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) + "-" + h.slice(16, 20) + "-" + h.slice(20);
  };
  const id = off ? "" : uuid();
  const t0 = performance.now();
  const q = [];
  let timer = 0, first = true, add = null, tool = "", place = "";
  // Only the names the server takes: lower case letters, digits and a few signs.
  const key = (s, n, re) => String(s || "").toLowerCase().replace(re, "_").slice(0, n);
  const src = (() => {
    try {
      const v = new URLSearchParams(location.search).get("src");
      return v && /^[a-z0-9-]{1,20}$/.test(v) ? v : null;
    } catch {
      return null;
    }
  })();
  const ref = (() => {
    try {
      const h = document.referrer ? new URL(document.referrer).hostname : "";
      return h && h !== location.hostname ? h : null;
    } catch {
      return null;
    }
  })();
  const send = (body, beacon) => {
    const json = JSON.stringify(body);
    try {
      if (beacon && navigator.sendBeacon && navigator.sendBeacon("/api/visits", new Blob([json], { type: "application/json" }))) return;
      fetch("/api/visits", { method: "POST", headers: { "content-type": "application/json" }, body: json, keepalive: true }).catch(() => {});
    } catch {
      // counting must never break the page
    }
  };
  const flush = (beacon) => {
    clearTimeout(timer);
    timer = 0;
    while (q.length) {
      const body = { id, kind: "quit", steps: q.splice(0, 60), addiction: add };
      if (first) {
        if (src) body.src = src;
        if (ref) body.ref = ref;
        first = false;
      }
      send(body, beacon);
    }
  };
  const push = (kind, what) => {
    if (off) return;
    if (q.length >= 200) return;
    q.push([Math.round(performance.now() - t0), kind, tool, place, key(what, 40, /[^a-z0-9_:-]/g)]);
    if (q.length >= 20) flush(false);
    else if (!timer) timer = setTimeout(() => flush(false), 4000);
  };
  if (!off) {
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        push("h");
        flush(true);
      } else push("v");
    });
    addEventListener("pagehide", () => flush(true));
    // A grey Next does nothing when tapped; the tap still says the visitor wanted to go on.
    document.addEventListener("pointerdown", (e) => {
      const b = e.target && e.target.closest && e.target.closest('[data-testid="next"]');
      if (b && b.disabled) push("x");
    }, true);
  }
  // Counting must never break the page: every way in is wrapped.
  const safe = (fn) => (...a) => {
    try {
      fn(...a);
    } catch {
      // the step is lost, the page goes on
    }
  };
  return {
    /** A screen is shown: its key ("ans:calm"), the tool it belongs to, the habit picked. */
    screen: safe((k, toolId, addiction) => {
      if (off) return;
      add = addiction && /^[a-z]{1,20}$/.test(addiction) ? addiction : add;
      tool = key(toolId, 20, /[^a-z0-9]/g);
      place = key(k, 80, /[^a-z0-9/_:.-]/g);
      push("s");
      // Taller than the phone: the visitor has to scroll on a screen meant to fit (his rule: one phone screen).
      requestAnimationFrame(safe(() => {
        if (document.documentElement.scrollHeight > innerHeight + 8) push("o");
      }));
    }),
    back: safe(() => push("b")),
    /** Something done on a screen: "sos:breathe", "save:phone", "coach:sent". */
    act: safe((what) => push("a", what)),
  };
})();
window.QCount = Count;
