/* eslint-disable */
/* ---------- Craving now? (21 Dec 2026): the eight tools work ----------
   Before this, each tile only showed a line describing its tool. Now a tile opens the tool itself, in place of the
   tiles, with the clock still running at the top; "All tools" goes back. Everything fits one phone screen.
   Built on Claude's draft of 18 Dec (quit audit, sos12.js), with three changes:
   - what he enters here (people, message, photo, riskiest hours) is kept under "qfsos", so it is saved
     with his other answers (his data rule: never only in the browser);
   - the falling-blocks game stays an original path puzzle (a falling-blocks game copies one famous game);
   - "Ride the wave" can read its steps aloud with the phone's own voice; a recorded voice is not made yet.
   SCR.sos (20-screens.js) calls SosTools.render; SCR.sosmore calls SosTools.moreExtras. */
const SosTools = (() => {
  const KEY = "qfsos";
  const BLANK = { people: [], msg: "", photo: null, hours: [], thoughts: [] };
  const get = () => {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || "null");
      return Object.assign({}, BLANK, v && typeof v === "object" ? v : {});
    } catch (e) {
      return Object.assign({}, BLANK);
    }
  };
  const put = (patch) => {
    const v = Object.assign(get(), patch);
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch (e) {
      /* storage full or blocked: the tool still works this visit */
    }
    return v;
  };

  /* The clock counts UP from the moment he opens this screen (his pick, 22 Dec, research note sos-craving-clock.md):
     a countdown ends in a moment that reads as "now you may", and people who expect to be allowed to use feel a
     stronger urge. So there is no end time; the lead line says most cravings pass within 15 minutes (NHS wording). */
  const FRESH = 3600; /* a visit more than an hour after the last one starts a new clock, in seconds */
  let t0 = null; /* when this visit's clock started */
  let view = "shelf"; /* "shelf", "setup" or a tile id */
  const used = new Set();
  let suggest = null;
  let raf = 0;
  const timers = [];
  const stopAll = () => {
    timers.splice(0).forEach((t) => {
      clearTimeout(t);
      clearInterval(t);
    });
    cancelAnimationFrame(raf);
    try {
      window.speechSynthesis && speechSynthesis.cancel();
    } catch (e) {
      /* no speech */
    }
  };
  const vib = (ms) => {
    try {
      navigator.vibrate && navigator.vibrate(ms);
    } catch (e) {
      /* no vibration */
    }
  };
  const btn = (cls, text, fn) => {
    const b = $("button", cls, text);
    b.type = "button";
    if (fn) b.onclick = fn;
    return b;
  };
  const NS = "http://www.w3.org/2000/svg";
  const sEl = (t, attrs) => {
    const e = document.createElementNS(NS, t);
    Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };
  const mmss = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
  const since = () => Math.max(0, Math.floor((Date.now() - t0) / 1000));
  const tileById = (id) => D.sos.tiles.find((t) => t.id === id);

  /* ---------- the tiles' little pictures ---------- */
  const ICON = {
    breathe: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/>',
    wave: '<path d="M2 15c3 0 4-8 7-8s4 10 7 10 4-5 6-5"/>',
    people: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 10h8"/>',
    move: '<circle cx="14" cy="4.5" r="2"/><path d="M10 21l2.5-6-3-2 2-5 4 3h3M12.5 15l3 2v4M6 11l3.5-3"/>',
    puzzle: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 12h6v-6h6v12h6"/>',
    bubbles: '<circle cx="7" cy="8" r="3.5"/><circle cx="17" cy="8" r="3.5"/><circle cx="12" cy="17" r="3.5"/>',
    telling: '<path d="M4 11a7 6 0 1 1 4 5.5L4 19l1-3.8A6 6 0 0 1 4 11z"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5M12 15.5v.2"/>',
    reasons: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  };
  const icon = (id) => {
    const s = sEl("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" });
    s.innerHTML = ICON[id] || "";
    return s;
  };

  /* ---------- Breathe: two minutes, then "how is the craving now?" ----------
     His note (21 Dec): the circle grew faster than his breaths, and few people sit ten minutes. So: two minutes, ten
     slow breaths (5 s in, 7 s out; the real quit programs ask for 10 breaths: Smokefree.gov, the US cancer institute),
     the circle leads. "Set my own pace" hands the circle to his finger: it grows for up to 12 s of holding and shrinks
     over 14 s, so a long breath is never cut short by the circle. When the two minutes end he says how the craving is. */
  function breathe(box) {
    const MIN = 0.5, IN = 5, OUT = 7, LEN = 120, GROW = 12, SHRINK = 14;
    let mode = "guide", s = MIN, holding = false, started = null, ended = false, last = 0;
    const line = $("p", "small s2-line");
    const st = $("div", "s2-breathe");
    const c = $("div", "s2-orb");
    const say = $("b", "s2-say", "Ready");
    const cnt = $("p", "small s2-c", mmss(LEN));
    const row = $("div", "s2-row");
    const check = $("div", "s2-check");
    check.hidden = true;
    st.append(c, say);
    const lineFor = () => (mode === "guide" ? "Breathe in while the circle grows, out while it shrinks. Two minutes, then check the craving." : "Hold the circle while you breathe in. Let go to breathe out. Your pace.");
    line.textContent = lineFor();
    const go = btn("btn", "Start", () => {
      if (started != null) return;
      started = performance.now();
      go.hidden = true;
      pace.hidden = true;
      vib(10);
    });
    const pace = btn("ghost", "Set my own pace", () => {
      mode = mode === "guide" ? "mine" : "guide";
      pace.textContent = mode === "guide" ? "Set my own pace" : "Follow the circle";
      pace.setAttribute("aria-pressed", String(mode === "mine"));
      line.textContent = lineFor();
    });
    pace.setAttribute("aria-pressed", "false");
    row.append(go, pace);
    box.append(line, st, cnt, row, check);
    const down = (e) => {
      e.preventDefault();
      if (mode !== "mine" || started == null || ended) return;
      holding = true;
      c.classList.add("on");
      vib(10);
    };
    const up = () => {
      if (!holding) return;
      holding = false;
      c.classList.remove("on");
    };
    c.addEventListener("pointerdown", down);
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => c.addEventListener(ev, up));
    c.tabIndex = 0;
    c.setAttribute("role", "button");
    c.setAttribute("aria-label", "Hold to breathe in, let go to breathe out (only when you set your own pace)");
    c.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") down(e);
    });
    c.addEventListener("keyup", up);
    const ease = (u) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2;
    const finish = () => {
      ended = true;
      holding = false;
      c.classList.remove("on");
      say.textContent = "Done";
      cnt.textContent = "Two minutes done.";
      vib([20, 60, 20]);
      asking();
    };
    const asking = () => {
      check.hidden = false;
      check.replaceChildren($("p", "s2-cap", "How is the craving now?"));
      const r = $("div", "s2-row");
      const less = btn("btn", "Weaker or gone", () => {
        check.replaceChildren($("p", "s2-cap", "Good. You rode it, and it did not win."), again(false));
      });
      const same = btn("ghost", "Still there", () => {
        check.replaceChildren($("p", "s2-cap", "That's normal. Waves come back. Breathe two more, or pick another tool."), again(true));
      });
      r.append(less, same);
      check.append(r);
    };
    const again = (both) => {
      const r = $("div", "s2-row");
      r.append(btn(both ? "btn" : "ghost", "Breathe two more minutes", () => openView("breathe")));
      if (both) r.append(btn("ghost", "Another tool", () => openView("shelf")));
      return r;
    };
    const step = (t) => {
      if (!box.isConnected) return;
      const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
      last = t;
      if (started != null && !ended) {
        const el = (t - started) / 1000;
        if (el >= LEN) return finish();
        cnt.textContent = mmss(LEN - el);
        if (mode === "guide") {
          const k = el % (IN + OUT);
          const inn = k < IN;
          s = MIN + (1 - MIN) * (inn ? ease(k / IN) : 1 - ease((k - IN) / OUT));
          say.textContent = inn ? "Breathe in" : "Breathe out";
        } else {
          if (holding) s = Math.min(1, s + (dt * (1 - MIN)) / GROW);
          else s = Math.max(MIN, s - (dt * (1 - MIN)) / SHRINK);
          say.textContent = holding ? (s >= 0.97 ? "Let go" : "Breathe in") : s > MIN + 0.01 ? "Breathe out" : "Hold to breathe in";
        }
      }
      c.style.transform = "scale(" + s.toFixed(3) + ")";
      if (!ended) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }

  /* ---------- Ride the wave: four minutes, a dot rides a wave that rises, peaks and falls ---------- */
  const WAVE = [
    [0, "It's rising. Notice where you feel it: chest, hands, mouth, head."],
    [30, "Don't fight it, and don't feed it. Breathe out slowly."],
    [75, "Name it, quietly: \"This is a craving. It will pass.\""],
    [110, "This is the top. It can't stay here."],
    [150, "Feel it soften. You're still here, and you didn't give in."],
    [200, "It's going down. Let your shoulders drop."],
    [235, "Nearly done."],
  ];
  function wave(box) {
    const T = 240;
    let t0w = null, done = false, aloud = false;
    const W = 320, H = 110;
    const y = (x) => {
      const u = x / W, peak = 0.45;
      const v = u < peak ? Math.sin(((u / peak) * Math.PI) / 2) : Math.cos((((u - peak) / (1 - peak)) * Math.PI) / 2);
      return H - 12 - v * (H - 30);
    };
    const svg = sEl("svg", { viewBox: "0 0 " + W + " " + H, class: "s2-wave", "aria-hidden": "true" });
    let d = "M0 " + H;
    for (let x = 0; x <= W; x += 4) d += " L" + x + " " + y(x).toFixed(1);
    d += " L" + W + " " + H + " Z";
    let line = "M0 " + y(0).toFixed(1);
    for (let x = 4; x <= W; x += 4) line += " L" + x + " " + y(x).toFixed(1);
    const doneLine = sEl("path", { d: line, fill: "none", stroke: "var(--accent)", "stroke-width": "3", "stroke-linecap": "round", pathLength: "1000", "stroke-dasharray": "1000", "stroke-dashoffset": "1000" });
    const dot = sEl("circle", { r: "8", fill: "var(--accent)", cx: "0", cy: y(0).toFixed(1), class: "s2-dot" });
    svg.append(sEl("path", { d, fill: "rgba(255,107,53,.10)", stroke: "none" }), sEl("path", { d: line, fill: "none", stroke: "#3a4250", "stroke-width": "3", "stroke-linecap": "round" }), doneLine, dot);
    const cap = $("p", "s2-cap", "Press start. Four minutes, one step at a time.");
    cap.setAttribute("aria-live", "polite");
    const tm = $("p", "small s2-c", "4:00");
    const say = (text) => {
      if (!aloud || !window.speechSynthesis) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 0.9;
        speechSynthesis.speak(u);
      } catch (e) {
        /* no speech */
      }
    };
    const row = $("div", "s2-row");
    const go = btn("btn", "Start", () => {
      if (t0w != null) return;
      t0w = performance.now();
      go.hidden = true;
      raf = requestAnimationFrame(step);
    });
    row.append(go);
    if (window.speechSynthesis) {
      const v = btn("ghost s2-voice", "Read aloud: off", () => {
        aloud = !aloud;
        v.textContent = "Read aloud: " + (aloud ? "on" : "off");
        v.setAttribute("aria-pressed", String(aloud));
        if (aloud && t0w != null) say(cap.textContent);
        if (!aloud) {
          try {
            speechSynthesis.cancel();
          } catch (e) {
            /* no speech */
          }
        }
      });
      v.setAttribute("aria-pressed", "false");
      row.append(v);
    }
    box.append(svg, cap, tm, row);
    const step = (now) => {
      if (!box.isConnected || done) return;
      const s = Math.min(T, (now - t0w) / 1000);
      const x = (s / T) * W;
      dot.setAttribute("cx", x.toFixed(1));
      dot.setAttribute("cy", y(x).toFixed(1));
      doneLine.setAttribute("stroke-dashoffset", String(1000 - (s / T) * 1000));
      const w = WAVE.filter((p) => p[0] <= s).pop();
      if (w && cap.textContent !== w[1]) {
        cap.textContent = w[1];
        cap.classList.remove("in");
        void cap.offsetWidth;
        cap.classList.add("in");
        say(w[1]);
      }
      tm.textContent = mmss(T - s);
      if (s >= T) {
        done = true;
        cap.textContent = "You rode it out. That's one wave that didn't win.";
        say(cap.textContent);
        tm.textContent = "0:00";
        vib([20, 60, 20]);
        return;
      }
      raf = requestAnimationFrame(step);
    };
  }

  /* ---------- Text your people: 1 to 3 people; one tap opens a text with ready words ---------- */
  const DEF_MSG = "Craving hit. Can you talk for 5 minutes?";
  const smsHref = (num, body) => "sms:" + num.replace(/[^\d+]/g, "") + "?&body=" + encodeURIComponent(body);
  function people(box, adding) {
    box.querySelectorAll(".s2-ppl").forEach((e) => e.remove());
    const w = $("div", "s2-ppl");
    const v = get();
    const draw1 = (add) => people(box, add);
    if (adding || !v.people.length) {
      const f = $("div", "s2-add");
      const n = $("input");
      n.type = "text";
      n.placeholder = "Name";
      n.autocomplete = "off";
      n.setAttribute("aria-label", "Name");
      const m = $("input");
      m.type = "tel";
      m.placeholder = "Phone number";
      m.setAttribute("aria-label", "Phone number");
      const err = $("p", "small s2-err");
      const save = btn("btn", "Save this person", () => {
        if (!n.value.trim()) {
          err.textContent = "Add a name.";
          n.focus();
          return;
        }
        if (!/\d{5,}/.test(m.value.replace(/\D/g, ""))) {
          err.textContent = "Add a phone number.";
          m.focus();
          return;
        }
        put({ people: get().people.concat([{ name: n.value.trim().slice(0, 40), num: m.value.trim().slice(0, 30) }]).slice(0, 3) });
        draw1(false);
      });
      f.append($("p", "small", v.people.length ? "Add someone else who'd pick up." : "Who would you text when it hits?"), n, m, err, save);
      if (v.people.length) f.append(btn("ghost", "Cancel", () => draw1(false)));
      w.append(f);
    } else {
      const ta = $("textarea");
      ta.rows = 2;
      ta.value = v.msg || DEF_MSG;
      ta.maxLength = 300;
      ta.setAttribute("aria-label", "Your message");
      ta.addEventListener("input", () => {
        put({ msg: ta.value });
        w.querySelectorAll("a.s2-send").forEach((a) => {
          a.href = smsHref(a.dataset.n, ta.value);
        });
      });
      w.append($("p", "small", "Your words (change them if you like):"), ta);
      v.people.forEach((p, i) => {
        const r = $("div", "s2-person");
        const a = $("a", "btn s2-send", "Text " + p.name);
        a.dataset.n = p.num;
        a.href = smsHref(p.num, ta.value);
        const x = btn("ghost s2-x", "Remove", () => {
          const L = get().people;
          L.splice(i, 1);
          put({ people: L });
          draw1(false);
        });
        x.setAttribute("aria-label", "Remove " + p.name);
        r.append(a, x);
        w.append(r);
      });
      if (v.people.length < 3) w.append(btn("ghost", "Add another person", () => draw1(true)));
    }
    w.append($("p", "small", "Kept with your answers. Nobody gets a message until you press Text."));
    box.append(w);
  }

  /* ---------- Move: five minutes, a new move each minute ---------- */
  const MOVES = ["Walk: out the door and round the block", "Stairs: up and down, or step on and off one step", "Ten squats, slow", "Ten push-ups (against a wall counts)", "Shake out your arms and legs, then a fast walk"];
  function move(box) {
    const T = 300;
    let rest = T, iv = null;
    const rg = $("div", "ring s2-ring");
    const inn = $("div");
    const tb = $("b", "", "5:00");
    inn.append(tb);
    rg.append(inn);
    const now = $("p", "s2-cap", MOVES[0]);
    const go = btn("btn", "Start", () => {
      if (iv) {
        clearInterval(iv);
        iv = null;
        go.textContent = "Go on";
        return;
      }
      go.textContent = "Pause";
      iv = setInterval(tick, 1000);
      timers.push(iv);
    });
    const tick = () => {
      if (!box.isConnected) {
        clearInterval(iv);
        return;
      }
      rest = Math.max(0, rest - 1);
      paint();
      if (!rest) {
        clearInterval(iv);
        iv = null;
        go.hidden = true;
        now.textContent = "Five minutes done. How is the craving now?";
        vib([20, 60, 20]);
      }
    };
    const paint = () => {
      tb.textContent = mmss(rest);
      rg.style.setProperty("--p", (rest / T) * 100 + "%");
      const m = MOVES[Math.min(4, Math.floor((T - rest) / 60))];
      if (rest && now.textContent !== m) {
        now.textContent = m;
        now.classList.remove("in");
        void now.offsetWidth;
        now.classList.add("in");
        vib(15);
      }
    };
    paint();
    box.append(rg, now, go);
    if (S.add === "nicotine" && D.sos.moveStudy) box.append($("p", "small s2-c s2-line", D.sos.moveStudy));
  }

  /* ---------- Path puzzle (original): turn the tiles until the path runs from you to the flag ---------- */
  /* a tile is a set of open sides, as bits: 1 up, 2 right, 4 down, 8 left; a quarter turn moves each bit one side round */
  const rot = (m) => ((m << 1) | (m >> 3)) & 15;
  const DIR = [[1, -1, 0, 4], [2, 0, 1, 8], [4, 1, 0, 1], [8, 0, -1, 2]]; /* bit, dRow, dCol, the side it meets */
  /* The boards are fixed (data/sos.json, "puzzles"); every one is checked solvable by tests/unit/quit/pathPuzzle.test.ts.
     They come in random order, every board once before any comes again. */
  let bag = [];
  function makePuzzle() {
    if (!bag.length) {
      bag = D.sos.puzzles.map((_, i) => i);
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
    }
    const q = D.sos.puzzles[bag.pop()];
    return { N: q.n, r0: q.from, rEnd: q.to, g: q.g.map((row) => [...row].map((ch) => parseInt(ch, 16))) };
  }
  /* which tiles join the walker on the left; solved when the path leaves on the right at the flag's row */
  function lit(P) {
    const on = new Set();
    const q = [];
    if (P.g[P.r0][0] & 8) {
      on.add(P.r0 + ",0");
      q.push([P.r0, 0]);
    }
    while (q.length) {
      const [r, c] = q.shift();
      DIR.forEach(([bit, dr, dc, back]) => {
        const a = r + dr, b = c + dc;
        if (!(P.g[r][c] & bit) || a < 0 || a >= P.N || b < 0 || b >= P.N || on.has(a + "," + b) || !(P.g[a][b] & back)) return;
        on.add(a + "," + b);
        q.push([a, b]);
      });
    }
    return { on, solved: on.has(P.rEnd + "," + (P.N - 1)) && !!(P.g[P.rEnd][P.N - 1] & 2) };
  }
  function tileSvg(m, onPath) {
    const s = sEl("svg", { viewBox: "0 0 60 60", "aria-hidden": "true" });
    const col = onPath ? "var(--accent)" : "#4a5361";
    s.append(sEl("rect", { x: 1, y: 1, width: 58, height: 58, rx: 9, fill: onPath ? "rgba(255,107,53,.12)" : "#1d222b", stroke: "#2c333d" }));
    const ends = { 1: [30, 0], 2: [60, 30], 4: [30, 60], 8: [0, 30] };
    Object.entries(ends).forEach(([bit, [x, y]]) => {
      if (m & +bit) s.append(sEl("line", { x1: 30, y1: 30, x2: x, y2: y, stroke: col, "stroke-width": 11, "stroke-linecap": "butt" }));
    });
    s.append(sEl("circle", { cx: 30, cy: 30, r: 5.5, fill: col }));
    return s;
  }
  function puzzle(box) {
    let P = makePuzzle(), moves = 0;
    const wrap = $("div", "s2-pz");
    const grid = $("div", "s2-grid");
    const lw = $("div", "s2-end");
    const rw = $("div", "s2-end s2-flag");
    lw.innerHTML = '<svg viewBox="0 0 30 40" aria-hidden="true"><circle cx="15" cy="9" r="6" fill="#e8e8e8"/><path d="M15 16 L15 29 M15 29 L8 39 M15 29 L22 39 M5 20 L25 20" stroke="#e8e8e8" stroke-width="3.5" stroke-linecap="round"/></svg>';
    rw.innerHTML = '<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M7 39 L7 3" stroke="#e8e8e8" stroke-width="3" stroke-linecap="round"/><path d="M8 4 L26 10 L8 17 Z" fill="var(--accent)"/></svg>';
    const msg = $("p", "small s2-c", "Tap tiles to turn them. Join you to the flag.");
    msg.setAttribute("aria-live", "polite");
    const again = btn("ghost", "New puzzle", () => {
      P = makePuzzle();
      moves = 0;
      again.hidden = true;
      msg.textContent = "Tap a tile to turn it.";
      paint();
    });
    again.hidden = true;
    const side = (el) => {
      const col = $("div", "s2-side");
      col.style.gridTemplateRows = "repeat(" + P.N + ",1fr)";
      col.append(el);
      return col;
    };
    const paint = () => {
      const L = lit(P);
      grid.replaceChildren();
      grid.style.gridTemplateColumns = "repeat(" + P.N + ",1fr)";
      grid.dataset.solved = String(L.solved);
      grid.dataset.from = String(P.r0);
      grid.dataset.to = String(P.rEnd);
      for (let r = 0; r < P.N; r++)
        for (let c = 0; c < P.N; c++) {
          const b = btn("s2-t");
          b.setAttribute("aria-label", "Tile " + (r + 1) + "-" + (c + 1));
          b.dataset.sides = String(P.g[r][c]);
          b.append(tileSvg(P.g[r][c], L.on.has(r + "," + c)));
          b.onclick = () => {
            if (lit(P).solved) return;
            P.g[r][c] = rot(P.g[r][c]);
            moves++;
            vib(6);
            paint();
          };
          grid.append(b);
        }
      lw.style.gridRow = String(P.r0 + 1);
      rw.style.gridRow = String(P.rEnd + 1);
      wrap.classList.toggle("won", L.solved);
      if (L.solved) {
        msg.textContent = "Path clear in " + moves + " turns.";
        again.hidden = false;
        vib([15, 40, 15]);
      }
    };
    wrap.append(side(lw), grid, side(rw));
    box.append(wrap, msg, again);
    paint();
  }

  /* ---------- Bubble wrap: tap or drag a finger across to pop ----------
     His note (21 Dec): "either it is delayed, or my pc is lagging ... a nice touchy feeling". A bubble now pops on the
     finger going down (never on the click that follows), with no transition in front of it: the bubble squashes and a
     ring bursts the same frame, the phone buzzes where it can. The pop sound is off until he turns it on (it was on
     for everyone before), and its sound is made once, ahead, so the first pop is never late. */
  let actx = null;
  let popBuf = null;
  const soundReady = () => {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === "suspended") actx.resume();
      if (!popBuf) {
        const n = Math.floor(actx.sampleRate * 0.05);
        popBuf = actx.createBuffer(1, n, actx.sampleRate);
        const d = popBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
      }
      return true;
    } catch (e) {
      return false;
    }
  };
  const pop = () => {
    if (!actx || !popBuf) return;
    try {
      const src = actx.createBufferSource();
      src.buffer = popBuf;
      const f = actx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 1600 + Math.random() * 900;
      const g = actx.createGain();
      g.gain.value = 0.7;
      src.connect(f).connect(g).connect(actx.destination);
      src.start();
    } catch (e) {
      /* no sound */
    }
  };
  function bubbles(box) {
    const N = 36;
    let popped = 0, down = false, sound = false;
    const sheet = $("div", "s2-wrap");
    const cnt = $("p", "small s2-c", "0 popped");
    const again = btn("ghost", "New sheet", () => {
      fill();
      again.hidden = true;
      cnt.textContent = popped + " popped";
    });
    again.hidden = true;
    const snd = btn("ghost s2-snd", "Sound: off", () => {
      sound = !sound && soundReady();
      snd.textContent = "Sound: " + (sound ? "on" : "off");
      snd.setAttribute("aria-pressed", String(sound));
    });
    snd.setAttribute("aria-pressed", "false");
    if (!window.AudioContext && !window.webkitAudioContext) snd.hidden = true;
    const hit = (b) => {
      if (!b || b.classList.contains("p")) return;
      b.classList.add("p");
      popped++;
      vib(12);
      if (sound) pop();
      cnt.textContent = popped + " popped";
      if (!sheet.querySelector(".s2-b:not(.p)")) {
        cnt.textContent = "All popped";
        again.hidden = false;
        vib([20, 50, 20]);
      }
    };
    const fill = () => {
      sheet.replaceChildren();
      for (let i = 0; i < N; i++) sheet.append($("span", "s2-b"));
    };
    const at = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      return el && el.closest(".s2-b");
    };
    sheet.addEventListener("pointerdown", (e) => {
      down = true;
      if (sheet.releasePointerCapture) sheet.releasePointerCapture(e.pointerId);
      hit(e.target.closest ? e.target.closest(".s2-b") : null);
    });
    sheet.addEventListener("pointermove", (e) => {
      if (down) hit(at(e));
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => sheet.addEventListener(ev, () => {
      down = false;
    }));
    fill();
    const row = $("div", "s2-row s2-brow");
    row.append(cnt, snd, again);
    box.append(sheet, row);
  }

  /* ---------- What is it telling you?: his own words first, then the page's answers to the common beliefs ----------
     His note (21 Dec): "at the top, let them input their own". What he types is answered with a way of looking at any
     thought (a thought is not an order: "I'm having the thought that ..."), and is kept with his other answers. */
  function telling(box) {
    const own = $("form", "s2-own");
    own.noValidate = true;
    const inp = $("input");
    inp.type = "text";
    inp.maxLength = 140;
    inp.autocomplete = "off";
    inp.placeholder = "Type what it's telling you";
    inp.setAttribute("aria-label", "What the craving is telling you, in your words");
    const ask = btn("btn", "Answer it");
    ask.type = "submit";
    own.append(inp, ask);
    box.append(own);
    const recent = get().thoughts.slice(0, 2);
    let mine = null;
    if (recent.length) {
      mine = chips(recent.map((t) => ({ id: t, label: "“" + t + "”" })), null, (t) => {
        inp.value = t;
        answerOwn(t);
      });
      mine.classList.add("s2-mine");
      box.append(mine);
    }
    tellingInfo(box);
    const out = box.querySelector(".tellans");
    function answerOwn(text) {
      out.replaceChildren();
      out.append($("p", "punch", "“" + text + "”"), $("p", "", "Say it this way instead: “I'm having the thought that " + text.replace(/[.!?]+$/, "") + ".”"), $("p", "", "It's a thought, not an order. Is it true right now? And what happens in twenty minutes if you do what it says?"));
    }
    own.addEventListener("submit", (e) => {
      e.preventDefault();
      const text = inp.value.trim();
      if (!text) {
        inp.focus();
        return;
      }
      put({ thoughts: [text].concat(get().thoughts.filter((t) => t !== text)).slice(0, 6) });
      answerOwn(text);
    });
  }

  /* ---------- Your reasons: his reasons from the start, his photo, what he has kept ---------- */
  function shrink(file, done) {
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const k = Math.min(1, 480 / Math.max(im.width, im.height));
        const cv = document.createElement("canvas");
        cv.width = Math.round(im.width * k);
        cv.height = Math.round(im.height * k);
        cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
        done(cv.toDataURL("image/jpeg", 0.72));
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }
  function reasons(box) {
    const rb = reasonsBox("Why you're quitting");
    if (rb) box.append(rb);
    else box.append($("p", "small", "Your reasons from the start show here. You haven't picked any yet."));
    const dn = dayNo();
    const a = A();
    if (dn > 1) {
      const kept = $("div", "s2-kept");
      const days = dn - 1;
      const inDays = days + (days === 1 ? " day" : " days");
      if (a.kind === "money" || a.kind === "stake") {
        const pd = perDay();
        if (pd) kept.append($("span", "big", usd(Math.round(pd * days))), $("p", "small", "kept in " + inDays + " without it"));
      } else kept.append($("span", "big", Math.round(hoursDay() * days) + " h"), $("p", "small", "back in " + inDays));
      if (kept.childNodes.length) box.append(kept);
    }
    const ph = get().photo;
    const pw = $("div", "s2-photo");
    if (ph) {
      const im = $("img");
      im.src = ph;
      im.alt = "Your photo from a good day";
      pw.append(im);
    }
    const lab = $("label", "ghost s2-file", ph ? "Change the photo" : "Add a photo from a good day");
    const inp = $("input");
    inp.type = "file";
    inp.accept = "image/*";
    inp.hidden = true;
    lab.append(inp);
    inp.addEventListener("change", () => {
      const f = inp.files && inp.files[0];
      if (!f) return;
      shrink(f, (url) => {
        put({ photo: url });
        paintView();
      });
    });
    pw.append(lab);
    if (!ph) pw.append($("p", "small", "You on a good day, or someone you're doing this for. Kept with your answers."));
    box.append(pw);
  }

  const TOOLS = { breathe, wave, people, move, puzzle, bubbles, telling, reasons };

  /* ---------- Set up for later: each line opens what it sets up; done ones get a tick ---------- */
  const HOURS = ["Morning", "Lunch", "Afternoon", "After work", "Evening", "Late night"];
  const setupItems = () => D.sos.setup.items.filter((x) => fitLine(x));
  const isDone = (x, v) => (/people/i.test(x) ? v.people.length > 0 : /photo/i.test(x) ? !!v.photo : /hours/i.test(x) ? v.hours.length > 0 : false);
  function setup(box) {
    const v = get();
    const items = setupItems();
    const list = $("div", "s2-setup");
    items.forEach((x) => {
      const done = isDone(x, v);
      const r = btn("s2-su" + (done ? " done" : ""), "");
      r.append($("i", "", done ? "✓" : ""), $("span", "", x));
      r.setAttribute("aria-pressed", String(done));
      r.onclick = () => {
        if (/people/i.test(x)) return openView("people");
        if (/photo/i.test(x)) return openView("reasons");
        if (/hours/i.test(x)) {
          const open = list.querySelector(".s2-hours");
          if (open) return open.remove();
          const hb = $("div", "s2-hours");
          hb.append($("p", "small", "When does it hit hardest? Tap all that fit."), chips(HOURS.map((t) => ({ id: t, label: t })), get().hours, (h) => {
            const L = get().hours;
            const k = L.indexOf(h);
            if (k >= 0) L.splice(k, 1);
            else L.push(h);
            put({ hours: L });
            paintView({ hoursOpen: true });
          }, true));
          r.after(hb);
          return;
        }
      };
      list.append(r);
    });
    box.append(list);
    if (v.hours.length) box.append($("p", "small", "Your riskiest times: " + v.hours.join(", ").toLowerCase() + ". Open this tool before they come."));
  }

  /* ---------- the screen ---------- */
  let root = null;
  let clockEls = [];
  function tickClock() {
    if (!root || !root.isConnected) return stopClock();
    const s = since();
    clockEls.forEach(([tb, rg]) => {
      tb.textContent = mmss(s);
      if (rg) rg.style.setProperty("--p", "100%");
    });
  }
  let clockIv = 0;
  const stopClock = () => clearInterval(clockIv);

  /* The top arrow and the Back button at the bottom come here first: inside a tool they go to the tools (his note, 21 Dec:
     "send them back to the menu of craving tools"); on the tools they leave to the map. */
  function back(dir) {
    if (dir >= 0 || view === "shelf") return false;
    stopAll();
    view = "shelf";
    return true; /* the page draws this screen again, on the tools */
  }
  const backLabel = () => (view === "shelf" ? "Back to map" : "Back to tools");

  function openView(v) {
    stopAll();
    if (v !== "shelf" && v !== "setup") used.add(v);
    Count.act("sos:" + v);
    view = v;
    paintView();
  }

  function paintView(opts) {
    if (!root) return;
    stopAll();
    root.replaceChildren();
    clockEls = [];
    if (view === "shelf") paintShelf();
    else paintPanel(opts || {});
    tickClock();
    const gb = root.closest(".scr") && root.closest(".scr").querySelector(":scope > .foot [data-testid=back]");
    if (gb) gb.textContent = backLabel();
    requestAnimationFrame(fitPanel);
  }

  function paintShelf() {
    const top = $("div", "s2-top");
    const rg = $("div", "ring s2-clock");
    const inn = $("div");
    const tb = $("b", "", mmss(since()));
    tb.setAttribute("role", "timer");
    tb.setAttribute("aria-label", "Time since the craving began");
    inn.append(tb);
    rg.append(inn);
    clockEls.push([tb, rg]);
    const words = $("div");
    words.append($("h2", "", "Craving now?"), $("p", "lead", "Most cravings pass within 15 minutes. You don't have to act on this one. Pick a tool."));
    top.append(rg, words);
    root.append(top);
    const why = whyLabels();
    const own = (S.whyOwn || "").trim();
    if (own || why.length) {
      const w = btn("s2-why", "");
      w.append($("small", "", "Remember why"), $("span", "", (whyTop() && whyTop() !== "own" ? why[0] : own) || why[0]));
      w.onclick = () => openView("reasons");
      root.append(w);
    }
    const sh = $("div", "s2-shelf");
    D.sos.tiles.forEach((t) => {
      const b = btn("s2-tile" + (suggest === t.id ? " sug" : "") + (used.has(t.id) ? " used" : ""), "");
      b.dataset.id = t.id;
      b.append(icon(t.id), $("span", "", t.name));
      b.setAttribute("aria-label", t.name + ": " + t.line);
      b.onclick = () => openView(t.id);
      sh.append(b);
    });
    root.append(sh);
    const v = get();
    const items = setupItems();
    const n = items.filter((x) => isDone(x, v)).length;
    const su = btn("s2-later", "");
    su.append($("span", "", "Set up for later"), $("small", "", n + " of " + items.length + " done ›"));
    su.onclick = () => openView("setup");
    root.append(su);
    suggest = null;
  }

  function paintPanel(opts) {
    const bar = $("div", "s2-bar");
    const tb = $("b", "", mmss(since()));
    tb.setAttribute("role", "timer");
    tb.setAttribute("aria-label", "Time since the craving began");
    clockEls.push([tb, null]);
    const clk = $("span", "s2-mini");
    clk.append(tb, $("small", "", " so far"));
    bar.append(clk);
    const panel = $("section", "s2-panel");
    if (view === "setup") {
      panel.append($("h3", "", D.sos.setup.title));
      setup(panel);
      if (opts.hoursOpen) {
        const r = [...panel.querySelectorAll(".s2-su")].find((x) => /hours/i.test(x.textContent));
        if (r) r.click();
      }
    } else {
      const t = tileById(view);
      panel.append($("h3", "", t.name));
      if (!["breathe", "reasons", "puzzle", "bubbles"].includes(view)) panel.append($("p", "small s2-line", t.line));
      TOOLS[view](panel);
    }
    root.append(bar, panel);
  }

  /* The panel gets the room left above the buttons; on a phone a long panel scrolls inside itself, never the page.
     Only a panel with a height limit scrolls by itself (.cap): without one it would swallow the mouse wheel. */
  function fitPanel() {
    const panel = root && root.querySelector(".s2-panel");
    if (!panel) return;
    panel.style.maxHeight = "";
    panel.classList.remove("cap");
    if (innerWidth >= 720) return;
    const scr = panel.closest(".scr");
    const foot = scr && scr.querySelector(":scope > .foot");
    const below = foot ? foot.getBoundingClientRect().height + 18 : 16;
    const room = Math.floor(innerHeight - panel.getBoundingClientRect().top - below - 8);
    if (room > 200) {
      panel.classList.add("cap");
      panel.style.maxHeight = room + "px";
      panel.style.setProperty("--room", room + "px");
    }
  }

  function render(b) {
    stopAll();
    stopClock();
    const now = Date.now();
    /* a new visit gets a new clock: no clock yet, or the last one is over an hour old */
    if (t0 == null || now - t0 >= FRESH * 1000) {
      t0 = now;
      used.clear();
      if (!suggest) view = "shelf";
    }
    if (suggest) view = "shelf";
    root = $("div", "s2");
    b.append(root);
    paintView();
    clockIv = setInterval(tickClock, 1000);
  }

  /* On "How is it now?": "Try one you haven't tried" restarts the clock with an untried tool lit. */
  function moreExtras(b) {
    stopClock();
    t0 = null;
    const first = [...b.querySelectorAll(".ladder2 .lv")].find((r) => /Try one you haven/.test(r.textContent));
    if (!first) return;
    const next = D.sos.tiles.find((t) => !used.has(t.id) && t.id !== "telling");
    const g = btn("ghost s2-try", next ? "Start again with: " + next.name : "Start the clock again", () => {
      suggest = next ? next.id : null;
      jump("sos");
    });
    first.querySelector("p").append(g);
  }

  addEventListener("resize", () => requestAnimationFrame(fitPanel));
  return { render, moreExtras, used, get, back, backLabel };
})();
window.SosTools = SosTools;
