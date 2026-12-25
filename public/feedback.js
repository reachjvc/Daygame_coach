/*
 * THE FEEDBACK FLAG (his picks, 2026-12-25, on the "Feedback button" review page): an orange flag hanging from the top
 * bar, on every page of the site but the front page. Tapping it opens a short form; the note goes to /api/feedback
 * and he reads it at /admin/feedback. Each time a new tool opens, "Give feedback" shows beside the flag for a few
 * seconds, then goes.
 *
 * ONE FILE, EVERYWHERE, BY ITSELF (his ask: "inbuild a rule so that this automatically gets added to everything ...
 * so when i open more of the site, it still works every time"): the site's root layout (app/layout.tsx) and the quit
 * page (src/quit/page/shell.html) load this file, so a page added later has the flag without anyone adding it.
 * tests/unit/feedback/everywhere.test.ts fails if either stops loading it.
 *
 * WHERE IT HANGS (his note, 25 Dec: "looks a little too weird or big on some pages of the quit tool"). From the top
 * of the screen, small enough to sit inside the top bar, in the gap left of the bar's buttons on the right (the quit
 * page: left of Save). It first hung from the bar's bottom edge, into the screen, where it covered headings and took
 * a new spot on each screen. Along the top edge it takes the first spot from the right that covers no button, link or
 * field (and, when it can, no words), and moves when something slides under it.
 *
 * NOT SHOWN: on the front page ("/"), on his admin pages, on a page that carries `data-no-feedback`, while a dialog is
 * open, while its own form is open, and in automated browsers (tests) unless the test sets `__feedbackAnywhere`.
 *
 * WHAT "A NEW TOOL" IS. On the quit page: the tool the page reports (src/quit/page/js/09-count.js sets
 * `window.__feedbackTool` and calls `Feedback.tool`); back on the map and into a tool again counts as new. On the rest
 * of the site: the first word of the address (/time, /settings), so moving inside one tool does not show it again.
 *
 * WHAT IS SENT: the kind tapped, the words typed, an email only if typed, the page's address (no query), the screen's
 * title, the tool, the screen size and whether it is the phone app. Never an answer from a tool.
 * What the server keeps: src/feedback/note.ts.
 */
(function () {
  if (window.Feedback) return;
  var ORANGE = "#ff6b35";
  var KINDS = [["broken", "Something's broken"], ["confusing", "Confusing"], ["idea", "Idea"], ["like", "I like it"]];
  var W = 22, H = 32;
  var INTERACTIVE = "a[href],button,input,select,textarea,summary,label,[role=button],[role=link],[role=tab],[role=checkbox],[contenteditable=true]";
  var reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { /* an old browser: motion stays on */ }

  var css = ""
    + ".fbk-flag{all:unset;box-sizing:border-box;position:fixed;z-index:45;width:" + W + "px;height:" + H + "px;cursor:pointer;-webkit-tap-highlight-color:transparent;transform-origin:50% 0}"
    // a bigger place to tap than the flag itself, for a thumb
    + ".fbk-flag::after{content:'';position:absolute;inset:-4px -8px -8px}"
    + ".fbk-flag svg{display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,.35))}"
    + ".fbk-flag:focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:2px}"
    + ".fbk-flag[hidden],.fbk-call[hidden]{display:none!important}"
    + ".fbk-swing{animation:fbkSwing 2.4s ease-in-out 2}"
    + "@keyframes fbkSwing{0%,100%{transform:rotate(0)}25%{transform:rotate(6deg)}75%{transform:rotate(-5deg)}}"
    + ".fbk-call{all:unset;box-sizing:border-box;position:fixed;z-index:45;cursor:pointer;white-space:nowrap;background:" + ORANGE + ";color:#111;"
    + "font:800 13px/1 Inter,system-ui,-apple-system,sans-serif;padding:8px 11px;border-radius:999px;box-shadow:0 3px 12px rgba(0,0,0,.4);"
    + "opacity:0;transform:translate(var(--fbk-dx,0px),var(--fbk-dy,-6px));transition:opacity .35s ease,transform .35s ease;pointer-events:none}"
    + ".fbk-call.on{opacity:1;transform:none;pointer-events:auto}"
    + ".fbk-dim{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:2147483001;opacity:0;transition:opacity .18s}"
    + ".fbk-dim.on{opacity:1}"
    + ".fbk-sheet{position:fixed;z-index:2147483002;left:0;right:0;bottom:0;margin:0 auto;max-width:440px;background:#1a1d23;color:#f2f2f3;"
    + "border-radius:18px 18px 0 0;padding:14px 16px calc(14px + env(safe-area-inset-bottom,0px));font:15px/1.35 Inter,system-ui,-apple-system,sans-serif;"
    + "transform:translateY(105%);transition:transform .22s ease-out;box-shadow:0 -8px 30px rgba(0,0,0,.4);max-height:92vh;max-height:92dvh;overflow:auto;box-sizing:border-box;text-align:left}"
    + ".fbk-sheet.on{transform:none}"
    + "@media (min-width:700px){.fbk-sheet{bottom:auto;top:50%;border-radius:18px;transform:translateY(-40%) scale(.97);opacity:0;transition:.18s}.fbk-sheet.on{transform:translateY(-50%);opacity:1}}"
    + ".fbk-sheet *{box-sizing:border-box}"
    + ".fbk-grab{width:38px;height:4px;border-radius:4px;background:#3a3f49;margin:0 auto 10px}"
    + "@media (min-width:700px){.fbk-grab{display:none}}"
    + ".fbk-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}"
    + ".fbk-h b{font-size:18px;font-weight:800;outline:none}"
    + ".fbk-x{all:unset;cursor:pointer;width:44px;height:44px;margin:-8px -10px -8px 0;display:grid;place-items:center;border-radius:99px;color:#a9adb5;font-size:22px}"
    + ".fbk-x:focus-visible,.fbk-chip:focus-visible,.fbk-send:focus-visible{outline:2px solid #fff;outline-offset:2px}"
    + ".fbk-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}"
    + ".fbk-chip{all:unset;cursor:pointer;padding:9px 12px;border-radius:999px;border:1.5px solid #3a3f49;font-size:14px;font-weight:600;color:#d6d8dc}"
    + ".fbk-chip[aria-pressed=true]{border-color:" + ORANGE + ";background:rgba(255,107,53,.14);color:#fff}"
    + ".fbk-sheet textarea,.fbk-sheet input{width:100%;background:#111317;border:1.5px solid #3a3f49;border-radius:12px;color:#f2f2f3;font:16px/1.35 Inter,system-ui,-apple-system,sans-serif;padding:10px 12px;outline:none;margin:0}"
    + ".fbk-sheet textarea{height:84px;resize:none;display:block}"
    + ".fbk-sheet textarea:focus,.fbk-sheet input:focus{border-color:" + ORANGE + "}"
    + ".fbk-sheet input{margin-top:8px}"
    + ".fbk-ctx{font-size:12px;color:#8d929b;margin:8px 2px 12px}"
    + ".fbk-err{font-size:14px;color:#fff;background:#b91c1c;border-radius:8px;padding:6px 10px;margin:0 0 10px}"
    + ".fbk-err:empty{display:none}"
    + ".fbk-send{all:unset;box-sizing:border-box;cursor:pointer;display:block;width:100%;text-align:center;padding:14px;border-radius:14px;background:" + ORANGE + ";color:#111;font-weight:800;font-size:16px}"
    + ".fbk-send[disabled]{opacity:.45;cursor:default}"
    + ".fbk-done{text-align:center;padding:18px 4px 8px}"
    + ".fbk-done b{display:block;font-size:20px;margin-bottom:6px;outline:none}"
    + ".fbk-done p{color:#a9adb5;margin:0 0 16px}"
    + "@media (max-height:600px){.fbk-sheet textarea{height:64px}.fbk-h{margin-bottom:6px}.fbk-chips{margin-bottom:8px}}"
    + "@media (prefers-reduced-motion:reduce){.fbk-swing{animation:none}.fbk-call,.fbk-sheet,.fbk-dim{transition:none}}";

  var flag, call, sheet, dim, lastFocus = null;
  var spot = null; // {x, y, side} where the flag hangs now
  var toolNow = null, callTimer = 0, callOutTimer = 0, pathNow = "";

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  function ours(e) { return !!(e && ((flag && flag.contains(e)) || (call && call.contains(e)) || (sheet && sheet.contains(e)) || (dim && dim === e))); }

  /* ---------- where it may show ---------- */
  function pageAllowed() {
    // Automated browsers (our tests, the Time Log's approved screen photos, the live checks) see the page as it was
    // approved, without the flag, unless a test asks for it: tests/e2e/feedback-flag.spec.ts. Like the visitor count.
    if (navigator.webdriver && !window.__feedbackAnywhere) return false;
    var p = location.pathname;
    if (p === "/" || p === "" || p === "/admin" || p.indexOf("/admin/") === 0) return false;
    if (document.querySelector("[data-no-feedback]")) return false;
    return true;
  }
  function dialogOpen() {
    var list = document.querySelectorAll("[aria-modal=true],dialog[open],[role=dialog],[role=alertdialog]");
    for (var i = 0; i < list.length; i++) {
      var d = list[i];
      if (ours(d)) continue;
      var r = d.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && getComputedStyle(d).visibility !== "hidden") return true;
    }
    return false;
  }

  /* ---------- finding a spot ---------- */
  function topOf(x, y) {
    var all = document.elementsFromPoint ? document.elementsFromPoint(x, y) : [document.elementFromPoint(x, y)];
    for (var i = 0; i < all.length; i++) if (all[i] && !ours(all[i])) return all[i];
    return null;
  }
  function textAt(e, x, y) {
    if (!e) return false;
    for (var n = e.firstChild; n; n = n.nextSibling) {
      if (n.nodeType !== 3 || !/\S/.test(n.nodeValue)) continue;
      var rg = document.createRange(); rg.selectNodeContents(n);
      var rs = rg.getClientRects();
      for (var j = 0; j < rs.length; j++) { var r = rs[j]; if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true; }
    }
    return false;
  }
  // 0: nothing under it; 1: words under it; 2: something to tap under it (never chosen while another spot is free).
  // The box is the flag's unless w and h are given.
  function cost(x, y, w, h) {
    w = w || W; h = h || H;
    var worst = 0, cols = Math.max(3, Math.ceil(w / 14)), rows = Math.max(2, Math.ceil(h / 12));
    for (var i = 0; i < cols; i++) for (var j = 0; j < rows; j++) {
      var px = x + 4 + i * (w - 8) / (cols - 1), py = y + 3 + j * (h - 10) / (rows - 1);
      if (px < 0 || py < 0 || px >= innerWidth || py >= innerHeight) continue;
      var t = topOf(px, py);
      if (!t) continue;
      if (t.closest && t.closest(INTERACTIVE)) return 2;
      if (textAt(t, px, py)) worst = 1;
    }
    return worst;
  }
  var safeTop = 0;
  function readSafeTop() {
    var p = el("div"); p.style.cssText = "position:fixed;top:0;left:0;height:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px)";
    document.body.appendChild(p); safeTop = p.getBoundingClientRect().height || 0; p.remove();
  }
  // The edge it hangs from: the top of the screen (below a phone's notch).
  function edge() {
    return { y: Math.round(safeTop), left: 0, right: innerWidth };
  }
  // From the right end, away from Back, in small steps so it lands close beside the bar's right-hand buttons.
  function xs(e) {
    var out = [], a = Math.round(e.left + 8), b = Math.round(e.right - W - 8);
    if (b < a) return [a];
    for (var x = b; x >= a; x -= 8) out.push(x);
    return out;
  }
  function choose(e) {
    var list = xs(e), best = null;
    for (var i = 0; i < list.length; i++) {
      var c = cost(list[i], e.y);
      if (c === 0) return list[i];
      if (c === 1 && best === null) best = list[i];
    }
    return best !== null ? best : list[0];
  }
  // The layer just above the bar it hangs in (the Time Log's header sits at 9,500), and never under 45: so it is never
  // drawn under its own bar, while the page's sheets and pop-ups, a layer higher, still cover it. Only a bar counts:
  // something pinned to the top that is less than 40% of the screen tall (a full-screen layer is a pop-up, and the
  // flag stays under it).
  function barLayer(bar) {
    var z = 45;
    for (var a = bar; a && a.nodeType === 1; a = a.parentElement) {
      var cs = getComputedStyle(a), n = parseInt(cs.zIndex, 10);
      if (!isNaN(n) && cs.position !== "static" && n + 1 > z) z = n + 1;
    }
    return z;
  }
  function layerAt(e, x) {
    for (var a = topOf(x, e.y + 4); a && a.nodeType === 1; a = a.parentElement) {
      var cs = getComputedStyle(a);
      if (cs.position === "fixed" || cs.position === "sticky") {
        var r = a.getBoundingClientRect();
        return r.top <= e.y + 2 && r.height < innerHeight * 0.4 ? barLayer(a) : 45;
      }
    }
    return 45;
  }
  function place(force) {
    if (!flag) return;
    var show = pageAllowed() && !sheet && !dialogOpen() && document.visibilityState !== "hidden";
    if (!show) { flag.hidden = true; hideCall(true); return; }
    var e = edge();
    // A spot that has words under it now (a screen drawn after it landed) is looked for again.
    var keep = !force && spot && spot.y === e.y && spot.x >= e.left && spot.x <= e.right - W && cost(spot.x, e.y) === 0;
    var x = keep ? spot.x : choose(e);
    spot = { x: x, y: e.y };
    flag.style.left = x + "px"; flag.style.top = e.y + "px";
    var z = String(layerAt(e, x + W / 2));
    flag.style.zIndex = z; call.style.zIndex = z;
    flag.hidden = false;
    if (call && call.classList.contains("on")) placeCall();
  }

  /* ---------- the "Give feedback" line ---------- */
  // Under the flag, its right end under the flag (beside it, it covered the bar's name); else beside it. The first
  // spot that covers nothing, else the first that covers no button, link or field.
  function placeCall() {
    if (!spot) return;
    var w = call.offsetWidth || 110, h = call.offsetHeight || 30, y = spot.y + 10, below = spot.y + H + 4;
    var sides = [
      { x: Math.min(spot.x + W + 4 - w, innerWidth - w - 6), y: below, dx: "0px", dy: "-6px" },
      { x: Math.min(Math.max(6, spot.x + W / 2 - w / 2), innerWidth - w - 6), y: below, dx: "0px", dy: "-6px" },
      { x: spot.x + W + 8, y: y, dx: "-6px", dy: "0px" },
      { x: spot.x - 8 - w, y: y, dx: "6px", dy: "0px" },
    ].filter(function (o) { return o.x >= 6 && o.x + w <= innerWidth - 6; });
    var pick = sides[sides.length - 1], ok = null;
    for (var i = 0; i < sides.length; i++) {
      var c = cost(sides[i].x, sides[i].y, w, h);
      if (c === 0) { pick = sides[i]; ok = null; break; }
      if (c === 1 && !ok) ok = sides[i];
    }
    if (ok) pick = ok;
    if (!pick) return;
    call.style.left = Math.round(pick.x) + "px";
    call.style.top = Math.round(pick.y) + "px";
    call.style.setProperty("--fbk-dx", pick.dx);
    call.style.setProperty("--fbk-dy", pick.dy);
  }
  function showCall() {
    clearTimeout(callTimer); clearTimeout(callOutTimer);
    callTimer = setTimeout(function () {
      if (!flag || flag.hidden || sheet) return;
      call.hidden = false; placeCall();
      requestAnimationFrame(function () { call.classList.add("on"); });
      if (!reduce) { flag.classList.remove("fbk-swing"); void flag.offsetWidth; flag.classList.add("fbk-swing"); }
      callOutTimer = setTimeout(function () { hideCall(false); }, 4000);
    }, 700);
  }
  function hideCall(now) {
    clearTimeout(callTimer); clearTimeout(callOutTimer);
    if (!call) return;
    call.classList.remove("on");
    if (now) call.hidden = true; else setTimeout(function () { if (!call.classList.contains("on")) call.hidden = true; }, 400);
  }
  function newTool(id) {
    if (id === toolNow) return;
    toolNow = id;
    if (id) showCall();
  }
  function siteTool() { return (location.pathname.split("/")[1] || "").toLowerCase(); }

  /* ---------- the form ---------- */
  function screenName() {
    var h = document.querySelector("#app h1, #app h2, main h1, h1");
    var t = (h && h.textContent) || document.title || "";
    return t.replace(/\s+/g, " ").trim().slice(0, 60);
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function open() {
    if (sheet) return;
    lastFocus = document.activeElement;
    hideCall(true);
    var where = screenName(), kind = "";
    dim = el("div", "fbk-dim");
    sheet = el("div", "fbk-sheet");
    sheet.setAttribute("role", "dialog"); sheet.setAttribute("aria-modal", "true"); sheet.setAttribute("aria-labelledby", "fbk-title");
    sheet.innerHTML = '<div class="fbk-grab"></div><div class="fbk-h"><b id="fbk-title" tabindex="-1">What\'s on your mind?</b><button type="button" class="fbk-x" aria-label="Close">×</button></div>'
      + '<div class="fbk-chips" role="group" aria-label="Kind">' + KINDS.map(function (k) { return '<button type="button" class="fbk-chip" data-kind="' + k[0] + '" aria-pressed="false">' + k[1] + "</button>"; }).join("") + "</div>"
      + '<textarea maxlength="2000" aria-label="Your note" placeholder="Tell us what happened, or what you\'d change"></textarea>'
      + '<input type="email" autocomplete="email" maxlength="254" aria-label="Email, if you want a reply" placeholder="Email for a reply (optional)">'
      + '<div class="fbk-ctx">We add which screen you were on' + (where ? " (“" + esc(where) + "”)" : "") + " and your screen size. Not your answers.</div>"
      + '<p class="fbk-err" role="alert"></p>'
      + '<button type="button" class="fbk-send" disabled>Send</button>';
    document.body.appendChild(dim); document.body.appendChild(sheet);
    flag.hidden = true;
    requestAnimationFrame(function () { dim.classList.add("on"); sheet.classList.add("on"); });
    sheet.querySelector("#fbk-title").focus({ preventScroll: true });
    var ta = sheet.querySelector("textarea"), mail = sheet.querySelector("input"), send = sheet.querySelector(".fbk-send"), err = sheet.querySelector(".fbk-err");
    var ok = function () { send.disabled = !(kind || ta.value.trim()); };
    Array.prototype.forEach.call(sheet.querySelectorAll(".fbk-chip"), function (c) {
      c.onclick = function () {
        var on = c.getAttribute("aria-pressed") !== "true";
        Array.prototype.forEach.call(sheet.querySelectorAll(".fbk-chip"), function (o) { o.setAttribute("aria-pressed", o === c && on ? "true" : "false"); });
        kind = on ? c.getAttribute("data-kind") : ""; ok();
      };
    });
    ta.oninput = ok;
    sheet.querySelector(".fbk-x").onclick = close; dim.onclick = close;
    send.onclick = function () {
      if (send.disabled) return;
      send.disabled = true; send.textContent = "Sending…"; err.textContent = "";
      var body = {
        kind: kind || null, body: ta.value.trim(), email: mail.value.trim() || null, path: location.pathname, screen: where,
        tool: toolNow, width: innerWidth, height: innerHeight, fromApp: navigator.userAgent.indexOf("10kDaysClubApp") > -1,
      };
      fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
        .then(function (res) {
          if (!sheet) return;
          if (!res.ok) throw new Error((res.j && res.j.error) || "Could not send. Try again.");
          sheet.innerHTML = '<div class="fbk-done"><b id="fbk-title" tabindex="-1">Thanks, got it.</b><p>We read every message.</p><button type="button" class="fbk-send">Back</button></div>';
          sheet.setAttribute("aria-label", "What's on your mind?"); sheet.removeAttribute("aria-labelledby");
          sheet.querySelector(".fbk-done b").focus({ preventScroll: true });
          sheet.querySelector(".fbk-send").onclick = close;
        })
        .catch(function (e) {
          if (!sheet) return;
          err.textContent = e && e.message && e.message !== "Failed to fetch" ? e.message : "Could not send. Check your connection and try again.";
          send.textContent = "Send"; ok();
        });
    };
  }
  function close() {
    if (!sheet) return;
    var s = sheet, d = dim; sheet = dim = null;
    s.classList.remove("on"); d.classList.remove("on");
    setTimeout(function () { s.remove(); d.remove(); }, reduce ? 0 : 220);
    place(true);
    if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
    else if (flag && !flag.hidden) flag.focus({ preventScroll: true });
  }

  /* ---------- start ---------- */
  function start() {
    // Automated browsers (our tests, the Time Log's approved photos) get no flag at all unless a test asks for it.
    if (navigator.webdriver && !window.__feedbackAnywhere) return;
    var st = el("style"); st.textContent = css; document.head.appendChild(st);
    flag = el("button", "fbk-flag", '<svg width="' + W + '" height="' + H + '" viewBox="0 0 30 46" aria-hidden="true"><path d="M0 0h30v46l-15-9L0 46z" fill="' + ORANGE + '"/>'
      + '<g transform="translate(6 7)" stroke="#111" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8.5a7 7 0 0 1-10.2 6.2L2 15.5l.9-4A7 7 0 1 1 17 8.5z"/></g></svg>');
    flag.type = "button"; flag.setAttribute("aria-label", "Give feedback"); flag.title = "Give feedback"; flag.hidden = true;
    flag.setAttribute("data-testid", "feedback-flag");
    call = el("button", "fbk-call", "Give feedback"); call.type = "button"; call.hidden = true; call.tabIndex = -1; call.setAttribute("aria-hidden", "true");
    flag.onclick = open; call.onclick = open;
    document.body.appendChild(flag); document.body.appendChild(call);
    readSafeTop();
    pathNow = location.pathname;
    place(true);
    // The quit page reports its tools; any other page is a tool by the first word of its address.
    newTool(window.__feedbackTool !== undefined ? (window.__feedbackTool || "start") : siteTool());
    var queued = 0;
    var soon = function () { if (!queued) queued = setTimeout(function () { queued = 0; place(false); }, 120); };
    addEventListener("resize", function () { readSafeTop(); spot = null; soon(); });
    addEventListener("scroll", soon, true);
    document.addEventListener("visibilitychange", soon);
    addEventListener("keydown", function (e) { if (e.key === "Escape" && sheet) close(); });
    // The page changes under it (a new screen, a sheet, a page of the site opened without a reload): look again.
    setInterval(function () {
      if (location.pathname !== pathNow) {
        pathNow = location.pathname; spot = null;
        if (window.__feedbackTool === undefined) newTool(siteTool());
      }
      place(false);
    }, 400);
  }

  window.Feedback = {
    /** The quit page: a tool opened (null or "" = the map). */
    tool: function (id) {
      window.__feedbackTool = id || null;
      if (!flag) return;
      place(false);
      if (id) newTool(id); else toolNow = null;
    },
    open: function () { if (flag) open(); },
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
