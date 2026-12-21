/* eslint-disable */
const Anim2 = (() => {
  const RM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const ic = (inner) => '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + inner.replace(/@/g, "var(--accent)") + "</svg>";
  const whyIcon = (id) => ic(WHY_IC[id === "plan" ? "time" : id] || '<path d="M20 5l4 11 11 4-11 4-4 11-4-11-11-4 11-4z" stroke="@"/>');
  let TIc = null;
  const TI = () => TIc || (TIc = { beliefs: s4('<path d="M11 25a8 8 0 0 1 2-15 10 10 0 0 1 18 2 7 7 0 0 1 0 13z"/><circle cx="14" cy="31" r="2.2"/><circle cx="9" cy="36" r="1.4"/><path d="M19 15c0-4 6-4 6 0 0 3-3 3-3 5M22 23v.5" stroke="' + O + '"/>'), past: IC.bored, cost: s4('<circle cx="20" cy="20" r="14"/><path d="M24 15c-1-2-8-3-8 1s8 3 8 7-7 3-8 1M20 11v18" stroke="' + O + '"/>'), how: IC.social, date: s4('<rect x="6" y="8" width="28" height="26" rx="3"/><path d="M6 15h28M13 5v6M27 5v6"/><circle cx="20" cy="24" r="3.4" fill="' + O + '" stroke="' + O + '"/>'), ifthen: s4('<path d="M6 20h10l8-10h10M16 20l8 10h10"/><path d="M30 6l4 4-4 4M30 26l4 4-4 4" stroke="' + O + '"/>'), clear: s4('<path d="M9 12h22l-2 22H11z"/><path d="M6 12h28M16 12V7h8v5"/><path d="M17 18v10M23 18v10" stroke="' + O + '"/>'), stake: s4('<ellipse cx="20" cy="12" rx="12" ry="5"/><path d="M8 12v8c0 3 5 5 12 5s12-2 12-5v-8M8 20v8c0 3 5 5 12 5s12-2 12-5v-8"/><path d="M15 12h10" stroke="' + O + '"/>'), tell: s4('<path d="M6 8h28v18H18l-8 7v-7H6z"/><path d="M13 15h14M13 20h9" stroke="' + O + '"/>'), sos: s4('<circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="6"/><path d="M10 10l6 6M30 10l-6 6M10 30l6-6M30 30l-6-6" stroke="' + O + '"/>'), symptoms: IC.normal, checkin: s4('<circle cx="20" cy="20" r="14"/><path d="M13 20l5 5 9-10" stroke="' + O + '"/>'), lesson: IC.info, record: IC.progress, slip: s4('<path d="M32 20a12 12 0 1 1-4-9"/><path d="M29 5v7h-7" stroke="' + O + '"/>'), identity: IC.lonely, besides: IC.hands, coach: IC.enjoy });
  const reasons = () => whyPicked().length + (S.whyOwn.trim() ? 1 : 0);
  function fire(E, base) {
    if (!E.prop) return;
    const cap = 1.9;
    const k = Math.min(cap, 0.78 + 0.19 * reasons());
    E.prop.style.transform = "scale(" + k + ")";
    const sun = E.scene.querySelector(".w-sun");
    if (sun) sun.style.opacity = String(Math.min(1, 0.4 + 0.1 * reasons()));
  }
  function fly(app2, from, to, html) {
    if (RM || !from.animate) return;
    const ar = app2.getBoundingClientRect(), f = from.getBoundingClientRect(), t = to.getBoundingClientRect();
    const e = $("div", "w-flyer");
    e.innerHTML = html;
    e.style.left = f.left - ar.left + 6 + "px";
    e.style.top = f.top - ar.top + 6 + "px";
    app2.append(e);
    const dx = t.left + t.width / 2 - f.left - 22, dy = t.top + t.height / 2 - f.top - 22;
    e.animate([{ transform: "none", opacity: 1 }, { transform: "translate(" + dx * 0.5 + "px," + (dy - 60) + "px) scale(1.3)", opacity: 1, offset: 0.55 }, { transform: "translate(" + dx + "px," + dy + "px) scale(.4)", opacity: 0.2 }], { duration: 520, easing: "ease-in" }).onfinish = () => e.remove();
  }
  function reason(bt, id, added) {
    const E = Warrior.el();
    if (!E.scene || !E.scene.isConnected) return;
    if (added) {
      fly(document.getElementById("app"), bt, E.prop, whyIcon(id));
      E.hero.classList.add("w-raise");
      setTimeout(() => E.hero.classList.remove("w-raise"), 450);
    }
    setTimeout(() => {
      if (E.scene.isConnected) fire(E, "why");
    }, added && !RM ? 430 : 0);
  }
  function Pile(sc, groundPx, R, glass) {
    const cv = $("canvas", "w-coins");
    sc.append(cv);
    const ctx = cv.getContext("2d");
    const BW = R * 2.1, STEP = R * (glass ? 1.5 : 0.62);
    const d = Math.min(2, window.devicePixelRatio || 1);
    const W = sc.clientWidth || 340, H = sc.clientHeight || 300;
    cv.width = W * d;
    cv.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    const bins = new Array(Math.ceil(W / BW) + 1).fill(0);
    let P2 = [], rest = [], t = 0, raf = 0;
    const floor = (b) => H - groundPx - bins[b] * STEP - R * (glass ? 0.9 : 0.4), bin = (x) => Math.max(0, Math.min(bins.length - 1, Math.floor(x / BW)));
    function one(x, y, flat, a) {
      if (glass) {
        ctx.save();
        ctx.translate(x, y);
        if (!flat) ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(-R * 0.7, -R);
        ctx.lineTo(R * 0.7, -R);
        ctx.lineTo(-R * 0.7, R);
        ctx.lineTo(R * 0.7, R);
        ctx.closePath();
        ctx.fillStyle = "#1d222b";
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "#ffc94d";
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-R * 0.45, R * 0.85);
        ctx.lineTo(R * 0.45, R * 0.85);
        ctx.lineTo(0, R * 0.25);
        ctx.closePath();
        ctx.fillStyle = "#ffc94d";
        ctx.fill();
        ctx.restore();
        return;
      }
      const rx = flat ? R : R * Math.max(0.28, Math.abs(Math.cos(a))), ry = flat ? R * 0.46 : R;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, 6.3);
      ctx.fillStyle = "#ffc94d";
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = "#b9831f";
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(x - rx * 0.25, y - ry * 0.3, rx * 0.4, ry * 0.22, 0, 0, 6.3);
      ctx.fillStyle = "#fff1bf";
      ctx.fill();
    }
    function step3(dt) {
      t += dt;
      P2 = P2.filter((c) => {
        if (t < c.t0) return true;
        c.vy += 1500 * dt;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.a += c.sp * dt;
        if (c.x < R) {
          c.x = R;
          c.vx = Math.abs(c.vx) * 0.5;
        }
        if (c.x > W - R) {
          c.x = W - R;
          c.vx = -Math.abs(c.vx) * 0.5;
        }
        let b = bin(c.x);
        if (c.vy > 0 && c.y >= floor(b)) {
          if (!c.b && c.vy > 260) {
            c.b = 1;
            c.y = floor(b);
            c.vy *= -0.32;
            c.vx *= 0.55;
            return true;
          }
          for (let k = 0; k < 6; k++) {
            const l = b > 0 ? bins[b - 1] : 99, r = b < bins.length - 1 ? bins[b + 1] : 99;
            if (Math.min(l, r) + 2 > bins[b]) break;
            b += l < r || l === r && c.vx < 0 ? -1 : 1;
          }
          rest.push({ x: (b + 0.5) * BW + (bins[b] % 2 ? 1.2 : -1.2), y: floor(b) });
          bins[b]++;
          return false;
        }
        return true;
      });
    }
    const draw3 = () => {
      ctx.clearRect(0, 0, W, H);
      rest.forEach((c) => one(c.x, c.y, true));
      P2.forEach((c) => {
        if (t >= c.t0) one(c.x, c.y, false, c.a);
      });
    };
    function loop() {
      raf = 0;
      if (!cv.isConnected) return;
      step3(1 / 60);
      draw3();
      if (P2.length) raf = requestAnimationFrame(loop);
    }
    const rnd = (a, b) => a + Math.random() * (b - a);
    return { burst(x, y, n, ms, now) {
      for (let i = 0; i < n; i++) {
        const s = Math.random() < 0.5 ? -1 : 1;
        P2.push({ x, y, vx: s * rnd(20, 190), vy: -rnd(330, 620), a: rnd(0, 6), sp: rnd(6, 14), t0: t + i / n * ms / 1e3 });
      }
      if (RM || now) {
        let k = 0;
        while (P2.length && k++ < 4e3) step3(1 / 60);
        draw3();
      } else if (!raf) raf = requestAnimationFrame(loop);
    } };
  }
  function count(el, to, ms, fmt, later) {
    if (RM) {
      el.textContent = fmt(to);
      return;
    }
    const n = Math.max(1, Math.round(ms / 40));
    for (let i = 1; i <= n; i++) later(() => {
      const k = i / n;
      el.textContent = fmt(to * (1 - Math.pow(1 - k, 3)));
    }, i * 40);
  }
  function cost(ctx, E, api) {
    const b = ctx.body, a = A(), sc = E.scene;
    const kick = b.querySelector(".kick"), big = b.querySelector(".big");
    if (!big) return;
    sc.classList.add("w-tall");
    void E.hero.offsetWidth;
    E.hero.classList.add("w-big");
    if (E.prop) {
      E.prop.style.transition = "left .5s ease, transform .5s";
      E.prop.style.left = "78%";
    }
    const time = a.kind === "time";
    const yr = time ? Math.round(hoursDay() * 365 / 24) : perDay2() * 365;
    const fmt = time ? (n2) => String(Math.round(n2)) : (n2) => usd(n2);
    const N = $("div", "w-bignum");
    const nb = $("b", "", fmt(0));
    const more = $("em", "", time ? tenYears2(hoursDay()) + " of your life in 10 years" : usd(yr * 10) + " in 10 years");
    N.append($("small", "", kick ? kick.textContent : ""), nb, $("span", "", time ? "days a year" : "a year"), more);
    sc.append(N);
    [kick, big].forEach((e) => {
      if (e) e.classList.add("w-off");
    });
    const rb = b.querySelector(".why-back");
    if (rb) rb.remove();
    if (b.querySelector(".ladder")) {
      const eq = b.querySelector(".eq");
      if (eq) eq.remove();
    } else {
      [...b.children].forEach((e) => {
        if (e !== kick && e !== big && !e.classList.contains("foot") && !e.matches("button.ghost")) e.remove();
      });
    }
    if (time) {
      const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const mw = $("div", "w-months");
      mw.setAttribute("aria-hidden", "true");
      const fills = MN.map((m) => {
        const c = $("i", "");
        const f = $("s", "");
        c.append(f, $("b", "", m));
        mw.append(c);
        return f;
      });
      N.append($("p", "w-mlbl", "Your year, month by month"), mw);
      const setDays = (dd) => {
        let left = dd;
        fills.forEach((f, i) => {
          const x = Math.max(0, Math.min(MD[i], left));
          f.style.width = 100 * x / MD[i] + "%";
          left -= MD[i];
        });
      };
      const fresh2 = !api.st.got.qcost;
      const seenKey2 = S.add + ":" + Math.round(yr);
      api.st.costSeen = api.st.costSeen || {};
      if (api.st.costSeen[seenKey2] || RM) {
        setDays(yr);
        nb.textContent = fmt(yr);
        N.classList.add("w-done");
        api.st.costSeen[seenKey2] = true;
        if (fresh2) api.grant("qcost", 5, nb);
        return;
      }
      const steps = 70;
      for (let i = 1; i <= steps; i++) api.later(() => {
        const k = 1 - Math.pow(1 - i / steps, 2);
        setDays(yr * k);
        nb.textContent = fmt(yr * k);
      }, 650 + i * 40);
      api.later(() => {
        setDays(yr);
        nb.textContent = fmt(yr);
        N.classList.add("w-done");
        api.st.costSeen[seenKey2] = true;
        api.keep();
        if (fresh2) api.grant("qcost", 5, nb);
      }, 650 + steps * 40 + 120);
      return;
    }
    const P2 = Pile(sc, 24, time ? 6.5 : 5.5, time);
    const w = sc.clientWidth || 340, h = sc.clientHeight || 300;
    const fresh = !api.st.got.qcost;
    const seenKey = S.add + ":" + Math.round(yr);
    api.st.costSeen = api.st.costSeen || {};
    const again = !!api.st.costSeen[seenKey];
    const n = time ? Math.max(3, Math.min(120, yr)) : 230;
    if (again) {
      P2.burst(w / 2 + 34, h - 120, n, 0, true);
      nb.textContent = fmt(yr);
      N.classList.add("w-done");
      if (fresh) api.grant("qcost", 5, nb);
      return;
    }
    api.later(() => E.hero.classList.add("w-raise"), 350);
    api.later(() => {
      P2.burst(w / 2 + 34, h - 120, n, 1700);
      count(nb, yr, 1900, fmt, api.later);
    }, 650);
    api.later(() => {
      E.hero.classList.remove("w-raise");
      nb.textContent = fmt(yr);
      N.classList.add("w-done");
      api.st.costSeen[seenKey] = true;
      api.keep();
      if (fresh) api.grant("qcost", 5, nb);
    }, RM ? 60 : 2750);
  }
  function scene(ctx, E, api, base) {
    if (base === "why" || base === "qamt") E.scene.classList.add("w-mid");
    if (base === "why" || base === "qamt" || base === "qcost") {
      E.prop.classList.add("w-grow");
      fire(E, base);
    }
    if (base === "qcost") cost(ctx, E, api);
  }
  const LM = [{ x: 82, y: 388, pic: '<path d="M13 36V14h14v22M10 14h20M12 14V9h4v5M18 14V9h4v5M24 14V9h4v5"/><path d="M18 36v-8a2 2 0 0 1 4 0v8" stroke="@"/>' }, { x: 262, y: 318, pic: '<path d="M4 34L20 9l16 25z"/><path d="M20 34l-5-10M20 34l5-10"/><path d="M20 9V3h7l-2 2.5 2 2.5h-7" stroke="@" fill="@"/>' }, { x: 108, y: 226, pic: '<path d="M2 34l11-20 7 11 5-8 13 17z"/><path d="M10.5 19l2.5-1.5 2.5 3" stroke="@"/>' }, { x: 268, y: 126, pic: '<path d="M6 36V16h6v-5h4v5h8v-5h4v5h6v20z"/><path d="M17 36v-9a3 3 0 0 1 6 0v9"/><path d="M20 11V3h7l-2 2.5 2 2.5h-7" stroke="@" fill="@"/>' }, { x: 84, y: 76, pic: '<path d="M20 36V6"/><path d="M20 9h12l4 4-4 4H20z" stroke="@"/><path d="M20 21H9l-4 4 4 4h11z"/>' }];
  const MAPSVG = '<svg viewBox="0 0 360 470" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 196C50 170 96 262 176 246s120-96 200-70" stroke="#1c2a3d" stroke-width="20" fill="none"/><path d="M-10 196C50 170 96 262 176 246s120-96 200-70" stroke="#2a3d57" stroke-width="1.5" stroke-dasharray="3 9" fill="none"/><path d="M40 444C52 420 62 404 82 388c60-40 120-40 180-70-50-40-110-60-154-92 50-50 110-70 160-100" stroke="#4a5361" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/><path d="M268 126C200 80 140 70 84 76" stroke="#4a5361" stroke-width="2" stroke-dasharray="1 8" stroke-linecap="round" fill="none"/>' + [[170, 400], [196, 410], [318, 250], [30, 300], [44, 312], [200, 150], [330, 60], [310, 74], [160, 30], [20, 140]].map((q) => '<path d="M' + q[0] + " " + q[1] + 'l7-12 7 12z" stroke="#39424f" stroke-width="2" fill="none" stroke-linejoin="round"/>').join("") + [[330, 380], [300, 396], [22, 30], [230, 440]].map((q) => '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="5" stroke="#39424f" stroke-width="2" fill="none"/><path d="M' + q[0] + " " + (q[1] + 5) + 'v6" stroke="#39424f" stroke-width="2"/>').join("") + '<g stroke="#4a5361" stroke-width="1.8" fill="none"><circle cx="318" cy="432" r="15"/><path d="M318 411v42M297 432h42"/><path d="M318 417l4 15-4 15-4-15z" fill="var(--accent)" stroke="var(--accent)"/></g><path d="M322 160l14 14M336 160l-14 14" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/></svg>';
  const TIX = () => ({ weight: ic('<circle cx="20" cy="9" r="3"/><path d="M20 12v21M13 19h14" stroke="@"/><path d="M9 26c1 6 6 8 11 8s10-2 11-8"/>'), day1: ic('<path d="M6 32h28M12 32a8 8 0 0 1 16 0"/><path d="M20 12v6M10 16l4 4M30 16l-4 4" stroke="@"/>'), besides: ic('<circle cx="20" cy="20" r="13"/><circle cx="20" cy="20" r="5" stroke="@"/><path d="M11 11l5 5M29 11l-5 5M11 29l5-5M29 29l-5-5"/>') });
  let lastPlace = -1;
  let openPlace = null, walkFrom = null;
  window.__qfGoPlace = (toolId) => {
    openPlace = toolId;
    walkFrom = toolId;
  };
  function map(ctx, E, api, arrive3) {
    const b = ctx.body;
    const secs = [...b.querySelectorAll(".mgrp")];
    if (secs.length !== LM.length) return;
    const groups = secs.map((s) => ({ name: s.querySelector("h3").textContent, tools: [...s.querySelectorAll(".mrow")].map((r) => ({ row: r, id: r.dataset.tool || "", name: r.querySelector("b").textContent, line: (r.querySelector(".mline") || {}).textContent || "", min: (r.querySelector(".mmin") || {}).textContent || "", live: !r.classList.contains("soon"), done: r.classList.contains("tdone") })) }));
    const anyDone = groups.some((g) => g.tools.some((t) => t.done));
    const nextT = groups.reduce((a, g) => a.concat(g.tools), []).find((t) => t.live && !t.done);
    const nextGi = nextT ? groups.findIndex((g) => g.tools.includes(nextT)) : -1;
    const nh = b.querySelector(".newhere");
    if (nh) nh.hidden = true;
    const m = $("div", "w-map"), z = $("div", "w-mapz");
    z.innerHTML = MAPSVG;
    m.append(z);
    E.map = m;
    const mini3 = $("div", "w-mini");
    mini3.innerHTML = heroSvg2(api.lvl(), "w-");
    E.hero = mini3;
    E.mini = mini3;
    z.append(mini3);
    const at = (gi, ms) => {
      const lm = LM[gi];
      mini3.style.transition = ms ? "left " + ms + "ms linear, top " + ms + "ms linear" : "none";
      mini3.style.left = "calc(" + lm.x / 360 * 100 + "% + 46px)";
      mini3.style.top = lm.y + 22 + "px";
    };
    let here = lastPlace >= 0 ? lastPlace : 0;
    at(here, 0);
    if (arrive3 && !RM && lastPlace < 0) mini3.classList.add("w-appear");
    const walk = (to, done) => {
      const W = z.clientWidth || 340, px = (gi) => [LM[gi].x / 360 * W, LM[gi].y];
      const hops = [];
      for (let k = here; k !== to; k += to > here ? 1 : -1) hops.push(k + (to > here ? 1 : -1));
      if (!hops.length || RM) {
        here = to;
        at(to, 0);
        done();
        return;
      }
      mini3.classList.add("w-go");
      const next = () => {
        if (!hops.length) {
          mini3.classList.remove("w-go");
          done();
          return;
        }
        const gi = hops.shift(), a = px(here), b2 = px(gi);
        const ms = Math.max(260, Math.hypot(b2[0] - a[0], b2[1] - a[1]) / 200 * 1e3);
        mini3.classList.toggle("w-face-l", b2[0] < a[0]);
        at(gi, ms);
        here = gi;
        api.later(next, ms);
      };
      next();
    };
    let busy = false;
    const open = (g, gi) => {
      const lm = LM[gi];
      m.classList.add("w-zoom");
      z.inert = true;
      z.style.transformOrigin = lm.x / 360 * 100 + "% " + lm.y / 470 * 100 + "%";
      z.style.transform = "scale(2.3)";
      const r = $("div", "w-region");
      const n = g.tools.length;
      const big = n > 5, H = big ? 194 + (n - 1) * 72 : 470;
      const stepY = big ? 72 : n > 1 ? Math.min(96, 280 / (n - 1)) : 0;
      const ys = g.tools.map((t, i) => (big ? H - 90 : 380) - i * stepY);
      const rs = big ? $("div", "w-rs") : null, rin = big ? $("div", "w-rin") : null, host = big ? rin : r;
      if (big) {
        rin.style.height = H + "px";
        rs.append(rin);
      }
      host.innerHTML = '<svg viewBox="0 0 360 ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="M180 ' + (H - 8) + "L" + ys.map((y, i) => (i % 2 ? 300 : 60) + " " + y).join("L") + '" stroke="#4a5361" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/></svg>';
      const rh = $("div", "w-rh");
      const back = $("button", "", "← Map");
      back.type = "button";
      back.onclick = () => {
        if (rbusy) return;
        r.remove();
        m.classList.remove("w-zoom");
        z.inert = false;
        z.style.transform = "";
        const p = z.querySelector('.w-lm[data-place="' + gi + '"]');
        if (p) p.focus({ preventScroll: true });
      };
      rh.append(back, $("b", "", g.name));
      r.append(rh);
      const rm = $("div", "w-mini w-rmini");
      rm.innerHTML = heroSvg2(api.lvl(), "w-");
      rm.style.left = "50%";
      rm.style.top = H - 8 + "px";
      host.append(rm);
      let rbusy = false;
      const goTo = (s, then) => {
        if (rbusy) return;
        if (RM) {
          then();
          return;
        }
        rbusy = true;
        const rr = host.getBoundingClientRect(), d = s.querySelector(".w-dot").getBoundingClientRect(), mr = rm.getBoundingClientRect();
        const tx = d.left + d.width / 2 - rr.left, ty = d.bottom - rr.top + 46, fx = mr.left + mr.width / 2 - rr.left, fy = mr.bottom - rr.top;
        const ms = Math.max(300, Math.hypot(tx - fx, ty - fy) / 220 * 1e3);
        rm.classList.toggle("w-face-l", tx < fx);
        rm.classList.add("w-go");
        rm.style.transition = "left " + ms + "ms linear, top " + ms + "ms linear";
        rm.style.left = tx + "px";
        rm.style.top = ty + "px";
        api.later(() => {
          rm.classList.remove("w-go");
          rbusy = false;
          then();
        }, ms + 120);
      };
      g.tools.forEach((t, i) => {
        const main = t === nextT;
        const s = $(t.live ? "button" : "div", "w-spot" + (i % 2 ? " w-r" : "") + (main ? " w-main" : "") + (t.live ? "" : " w-soon") + (t.done ? " w-done" : ""));
        if (t.live) {
          s.type = "button";
          s.dataset.tool = t.id;
          s.onclick = () => goTo(s, () => t.row.click());
        }
        s.style.top = big ? ys[i] + "px" : ys[i] / 470 * 100 + "%";
        s.style[i % 2 ? "right" : "left"] = "8%";
        s.style.setProperty("--i", i);
        const dot = $("span", "w-dot");
        dot.innerHTML = TI()[t.id] || TIX()[t.id] || whyIcon("");
        const lb = $("span", "w-lb");
        if (main) lb.append($("em", "", anyDone ? "Next" : "Start here"));
        lb.append(document.createTextNode(t.name), $("small", "", !t.live ? "Soon" : t.done ? "✓ Done" : "+40 XP"));
        s.append(dot, lb);
        host.append(s);
      });
      if (big) r.append(rs);
      m.append(r);
      const first = r.querySelector(".w-spot.w-main") || r.querySelector("button.w-spot:not(.w-done)") || r.querySelector(".w-spot");
      const spotXY = (fi) => {
        const rr = r.getBoundingClientRect(), W = rr.width;
        return [(fi % 2 ? W - W * 0.08 - 29 : W * 0.08 + 29) + "px", (big ? ys[fi] + 29 + 46 : ys[fi] / 470 * rr.height + 29 + 46) + "px"];
      };
      const spots = [...r.querySelectorAll(".w-spot")], fromId = walkFrom;
      walkFrom = null;
      const fromI = fromId ? spots.findIndex((s) => s.dataset.tool === fromId) : -1;
      if (first) {
        const fi = spots.indexOf(first);
        const [x, y] = spotXY(fromI >= 0 && fromI !== fi ? fromI : fi);
        rm.style.left = x;
        rm.style.top = y;
        if (big) rs.scrollTop = Math.max(0, Math.min(H - rs.clientHeight, ys[fi] - rs.clientHeight / 2));
        if (fromI >= 0 && fromI !== fi && !RM) api.later(() => {
          if (!rm.isConnected) return;
          const [tx, ty] = spotXY(fi);
          const ms = 1100;
          rm.classList.toggle("w-face-l", parseFloat(tx) < parseFloat(rm.style.left));
          rm.classList.add("w-go");
          rm.style.transition = "left " + ms + "ms linear, top " + ms + "ms linear";
          rm.style.left = tx;
          rm.style.top = ty;
          api.later(() => rm.classList.remove("w-go"), ms + 60);
        }, 700);
      }
      back.focus({ preventScroll: true });
    };
    groups.forEach((g, gi) => {
      const lm = LM[gi];
      const live = g.tools.filter((t) => t.live), done = live.filter((t) => t.done).length;
      const main = gi === nextGi;
      const p = $("button", "w-lm" + (main ? " w-main" : "") + (live.length && done === live.length ? " w-all" : ""));
      p.type = "button";
      p.dataset.place = String(gi);
      p.setAttribute("data-testid", "map-" + gi);
      p.style.left = lm.x / 360 * 100 + "%";
      p.style.top = lm.y / 470 * 100 + "%";
      const pic = $("span", "w-pic");
      pic.innerHTML = ic(lm.pic);
      const nm = $("span", "w-nm", g.name.replace(" (optional)", ""));
      nm.append($("small", "", main && !anyDone ? "Start here" : !live.length ? "Soon" : done ? done + " of " + live.length + " done" : main ? "Next stop" : g.tools.length + " tools"));
      p.append(pic, nm);
      if (!live.length) {
        p.classList.add("w-nolive");
        p.setAttribute("aria-disabled", "true");
      }
      p.onclick = () => {
        if (busy || !live.length) return;
        busy = true;
        lastPlace = gi;
        walk(gi, () => {
          busy = false;
          open(g, gi);
        });
      };
      z.append(p);
    });
    const sw = b.querySelector(".sw");
    b.insertBefore(m, sw ? sw.nextSibling : b.firstChild);
    if (openPlace) {
      const gi = groups.findIndex((g) => g.tools.some((t) => t.id === openPlace));
      openPlace = null;
      if (gi >= 0) {
        lastPlace = gi;
        here = gi;
        at(gi, 0);
        api.later(() => {
          if (m.isConnected) open(groups[gi], gi);
        }, 0);
      }
    }
    const list = $("div", "w-list");
    list.hidden = true;
    secs.forEach((s) => list.append(s));
    b.append(list);
  }
  function levelUp(E, to, app2) {
    const h = E.hero;
    const host = E.scene || E.map || app2;
    if (h && h.isConnected) {
      h.querySelector("svg").outerHTML = heroSvg2(to, "w-");
      if (!RM) {
        h.append($("div", "w-ring"));
        for (let i = 0; i < 10; i++) {
          const bt = $("div", "w-bit");
          bt.style.setProperty("--a", i * 36 + "deg");
          bt.style.setProperty("--d", 46 + i % 3 * 14 + "px");
          h.append(bt);
        }
        setTimeout(() => h.querySelectorAll(".w-ring,.w-bit").forEach((e) => e.remove()), 900);
        h.classList.remove("w-pop");
        void h.offsetWidth;
        h.classList.add("w-pop");
      }
    }
    host.querySelectorAll(".w-lvban").forEach((e) => e.remove());
    (app2 || document).querySelectorAll(".w-lvban.w-over").forEach((e) => e.remove());
    if (!E.scene && E.map && E.map.isConnected && app2) {
      const ban2 = $("div", "w-lvban w-over");
      ban2.setAttribute("role", "status");
      ban2.append($("b", "", "LEVEL " + to));
      ban2.style.top = Math.max(0, E.map.getBoundingClientRect().top - app2.getBoundingClientRect().top - 74) + "px";
      app2.append(ban2);
      setTimeout(() => ban2.remove(), RM ? 2500 : 2700);
      return;
    }
    const ban = $("div", "w-lvban" + (host.querySelector && host.querySelector(".w-bignum") ? " w-low" : ""));
    ban.setAttribute("role", "status");
    ban.append($("b", "", "LEVEL " + to));
    host.append(ban);
    setTimeout(() => ban.remove(), RM ? 2500 : 2700);
  }
  const add = (key, name, rows, opts) => {
    const R = D.review[key] = D.review[key] || {};
    if (name && !R.name) R.name = name;
    R.changed = (R.changed || []).concat(rows);
    if (opts) R.opts = (R.opts || []).concat(opts);
  };
  const P = "2 Dec, Warrior Loot, Armor, Map page";
  add("menu", null, [{ you: "You can go ahead and build all of this. You can grey out things that are not currently there", where: "4 Dec, in chat (after the map-order round)", did: `` }]);
  add("why", null, [{ you: 'this is one of the things that i wanted to have a different look. It could easily be "part" of the animation', where: "2 Dec, in chat", did: "The reasons are banners with a drawing now. Each one you tap flies into the campfire and the fire grows. Finishing the step gives 10 XP." }, { you: "this one is fine ... the fire is just easier", where: P, did: "Built the fire. Your shield idea (reasons as badges on a shield on the main dashboard) is saved in the plan for later, not built." }]);
  add("qamt", null, [{ you: "The next steps, which currently do not have XP, need to have XP on them", where: "2 Dec, in chat", did: "Finishing this step gives 10 XP, the same for everyone. The fire keeps the size your reasons gave it." }]);
  add("qcost", null, [{ you: "make a cooler looking screen than some numbers being multiplied ... like a bunch of coins popping from the animated warrior", where: "2 Dec, in chat; you 👍 the coin burst", did: "" }, { you: "I dunno if it makes sense for porn ... i would imagine it has more to do with attraction and functionability, rather than explicitly time", where: P, did: "" }]);
  add("menu", "The map of tools", [{ you: "this map does not make sense ... now it starts from the top again. Make sure it always starts from the bottom. Also, some of these we already have answered, like what it costs you", where: "4 Dec, in chat (screenshot of Understand it)", did: `` }, { you: "make it like a treasure map that i choose from", where: "2 Dec, in chat; you 👍 the treasure map", did: `` }, { you: "should beleifs be at the top, or at the bottom? also users can start whereever they want, we just want to nudge them", where: P, did: "" }], [["Mine:", 'XP and levels (you: "you choose all of this"): 50 for choosing, 25 by the campfire, 10 + 10 + 5 for why, how much and the price, 40 per finished tool. Levels at 100, 220, 380 and 540 XP, so the 11 open tools end exactly on level 5.'], ["Not built:", "Your idea of another upgrade for a second addiction (quit weed after nicotine). It is in the plan."]]);
  return { whyIcon, reason, scene, map, levelUp, parts: { LM, MAPSVG, ic, TI } };
})();
window.Anim = Anim2;
window.heroSvg = heroSvg2;
