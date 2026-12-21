/* eslint-disable */
(function() {
  const RM = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const $2 = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, RM() ? Math.min(ms, 60) : ms));
  const anim = (el, kf, o) => RM() || !el || !el.animate ? Promise.resolve() : el.animate(kf, Object.assign({ fill: "forwards" }, o)).finished.catch(() => {
  });
  const rnd = (a, b) => a + Math.random() * (b - a);
  const XP = [0, 100, 220, 380, 660];
  const DAYS = [null, null, null, null, null, 3, 7, 30, 90, 365];
  const H = () => window.Hero2;
  const SHARD = [null, ["#c9b493", "#8f7a5e"], ["#d99a5c", "#9a5f2f"], ["#f4f7fb", "#b3bdca"], ["#ffc29b", "#e8652e"], ["#fff6d2", "#ffc94d"], ["#6a7080", "#ff6b35"], ["#6a7080", "#ff6b35"], ["#6a7080", "#ffc94d"], ["#6a7080", "#ffc94d"], ["#fff", "#ffc94d"]];
  function Player(root, opts) {
    opts = opts || {};
    let L = opts.start || 1, mode = opts.moment || "A", busy = false;
    const ph = $2("div", "hm-phone r2");
    root.append(ph);
    const hud = $2("div", "hm-hud");
    const lv = $2("b", "hm-lv");
    const nm = $2("span", "hm-nm");
    const bar = $2("div", "hm-bar");
    const fillEl = $2("i");
    bar.append(fillEl);
    const num = $2("span", "hm-num");
    const nxt = $2("span", "r2-next");
    nxt.title = "Next look";
    hud.append(lv, nm, bar, num, nxt);
    const sc = $2("div", "hm-scene r2-scene");
    const cam = $2("div", "r2-cam");
    const world = $2("div", "hm-world");
    cam.append(world);
    sc.append(cam);
    const hero = $2("div", "hm-hero r2-hero");
    cam.append(hero);
    const fx = $2("div", "hm-fx");
    sc.append(fx);
    ph.append(hud, sc);
    if (!opts.bare) {
      const below = $2("div", "hm-below");
      below.innerHTML = '<p class="hm-q">What do you spend on it?</p><div class="hm-sk"></div><div class="hm-sk s2"></div>';
      ph.append(below);
    }
    function paintHud(full) {
      lv.textContent = "Level " + L;
      nm.textContent = "";
      nm.hidden = true;
      nxt.innerHTML = L < 10 ? H().shadow(L + 1) : "";
      if (L >= 10) {
        fillEl.style.width = "100%";
        num.textContent = "Max level";
        return;
      }
      const t = opts.hud ? opts.hud(L, full) : null;
      fillEl.style.width = t ? t.pct + "%" : full ? "100%" : "0%";
      num.textContent = t ? t.num : L >= 5 ? (full ? "Day " + DAYS[L] : "Day 0") + " / " + DAYS[L] : (full ? XP[L] - XP[L - 1] : 0) + " / " + (XP[L] - XP[L - 1]) + " XP";
    }
    function draw3(newPiece) {
      hero.innerHTML = H().svg(L);
      world.innerHTML = window.World2 ? World2.svg(L, {}) : "";
      const n = world.querySelector(".w2-new");
      if (n && newPiece && !RM()) n.classList.add("r2-drop");
      else if (n) n.classList.remove("w2-new");
      if (newPiece && n && !RM()) setTimeout(() => dust(n), 520);
    }
    function reset() {
      [cam, world, hero, sc, ph].forEach((e) => {
        if (e.getAnimations) e.getAnimations().forEach((a) => a.cancel());
        e.style.transform = "";
        e.style.filter = "";
      });
      const s = hero.querySelector("svg");
      if (s && s.getAnimations) s.getAnimations().forEach((a) => a.cancel());
    }
    paintHud(false);
    draw3(false);
    const geo = () => {
      const s = sc.getBoundingClientRect(), h = hero.getBoundingClientRect();
      const k = s.width / 390;
      return { x: h.left - s.left + h.width * (57 / 140), y: h.top - s.top + h.height * (57 / 94), feet: h.top - s.top + h.height * (83 / 94), k, w: s.width, h: s.height };
    };
    function banner(to, cls, at) {
      fx.querySelectorAll(".hm-ban").forEach((e) => e.remove());
      const b = $2("div", "hm-ban r2-ban " + (cls || ""));
      b.setAttribute("role", "status");
      b.append($2("b", "", "LEVEL UP"), $2("em", "", "Level " + to));
      if (at) {
        b.style.left = at.x + "px";
        b.style.top = at.y + "px";
      }
      fx.append(b);
      setTimeout(() => b.remove(), 2900);
      return b;
    }
    function spray(n, from, o) {
      o = o || {};
      const g = o.g == null ? 900 : o.g;
      for (let i = 0; i < n; i++) {
        const p = $2("i", "r2-bit" + (o.cls ? " " + o.cls : ""));
        const sz = (o.size || 6) * rnd(0.6, 1.3) * from.k;
        p.style.left = from.x + "px";
        p.style.top = from.y + "px";
        p.style.width = sz + "px";
        p.style.height = (o.shard ? sz * rnd(0.5, 1.6) : sz) + "px";
        const cols = o.colors || ["#ffc94d"];
        p.style.background = cols[i % cols.length];
        fx.append(p);
        const a = o.up ? rnd(-Math.PI * 0.85, -Math.PI * 0.15) : rnd(0, Math.PI * 2), v = rnd(o.v0 || 160, o.v1 || 360) * from.k, T = (o.ms || 1100) / 1e3, sp = rnd(-720, 720);
        const kf = [];
        for (let s = 0; s <= 10; s++) {
          const t = T * s / 10;
          kf.push({ transform: "translate(-50%,-50%) translate(" + (Math.cos(a) * v * t).toFixed(1) + "px," + (Math.sin(a) * v * t + 0.5 * g * from.k * t * t).toFixed(1) + "px) rotate(" + (sp * t).toFixed(0) + "deg)", opacity: s < 7 ? 1 : 1 - (s - 6) / 4 });
        }
        anim(p, kf, { duration: o.ms || 1100, easing: "linear", delay: o.stagger ? i * o.stagger : 0 }).then(() => p.remove());
      }
    }
    function ring2(at, colour, sx, ms) {
      const r = $2("i", "hm-shock");
      r.style.left = at.x + "px";
      r.style.top = at.y + "px";
      r.style.borderColor = colour || "#ffc94d";
      fx.append(r);
      return anim(r, [{ transform: "translate(-50%,-50%) scale(.2,.06)", opacity: 1 }, { transform: "translate(-50%,-50%) scale(" + (sx || 3.6) + "," + (sx || 3.6) * 0.24 + ")", opacity: 0 }], { duration: ms || 700, easing: "ease-out" }).then(() => r.remove());
    }
    function flash(o, ms, col) {
      const f = $2("i", "hm-flash");
      if (col) f.style.background = col;
      fx.append(f);
      return anim(f, [{ opacity: 0 }, { opacity: o || 0.95, offset: 0.25 }, { opacity: 0 }], { duration: ms || 380 }).then(() => f.remove());
    }
    function dust(el) {
      const s = sc.getBoundingClientRect(), r = el.getBoundingClientRect();
      const k = s.width / 390;
      spray(10, { x: r.left - s.left + r.width / 2, y: r.bottom - s.top - 2, k }, { up: true, v0: 40, v1: 110, g: 160, size: 7, colors: ["#5a5f6b", "#7a808c"], ms: 800, cls: "r2-puff" });
    }
    const petHop = () => {
      const p = hero.querySelector(".h-pet");
      if (p) anim(p, [{ transform: "none" }, { transform: "translateY(-14px) scale(1.15)" }, { transform: "none" }, { transform: "translateY(-7px)" }, { transform: "none" }], { duration: 800, easing: "ease-out", fill: "none" });
    };
    const shake = (el, px, ms) => anim(el, Array.from({ length: 9 }, (_, i) => ({ transform: "translate(" + ((i % 2 ? -1 : 1) * px * (1 - i / 9)).toFixed(1) + "px," + ((i % 3 - 1) * px * 0.6 * (1 - i / 9)).toFixed(1) + "px)" })).concat([{ transform: "none" }]), { duration: ms || 420, fill: "none" });
    const svgEl2 = () => hero.querySelector("svg");
    function zoomTo(c, z, ms) {
      const t = "translate(" + (c.w / 2 - z * c.x) + "px," + (c.h * 0.55 - z * c.y) + "px) scale(" + z + ")";
      cam.style.transformOrigin = "0 0";
      return anim(cam, [{ transform: "none" }, { transform: t }], { duration: ms, easing: "cubic-bezier(.55,0,.2,1)", fill: "none" }).then(() => {
        cam.style.transform = t;
        return t;
      });
    }
    const zoomBack = (t, ms) => {
      cam.style.transform = "";
      return anim(cam, [{ transform: t }, { transform: "none" }], { duration: ms, easing: "cubic-bezier(.5,0,.25,1)", fill: "none" });
    };
    function dimIn(cls, ms) {
      const d = $2("i", "hm-dim " + (cls || ""));
      fx.append(d);
      anim(d, [{ opacity: 0 }, { opacity: 1 }], { duration: ms || 400 });
      return d;
    }
    const dimOut = (d, ms, delay) => anim(d, [{ opacity: 1 }, { opacity: 0 }], { duration: ms || 600, delay: delay || 0 }).then(() => d.remove());
    const M = { async A(to) {
      const c0 = geo();
      const dim = dimIn("r2-vig", 500);
      const zt = await zoomTo(c0, 2, 700);
      const c = geo();
      const s0 = svgEl2();
      for (let i = 0; i < 28; i++) {
        const e = $2("i", "r2-ember");
        fx.append(e);
        const a0 = rnd(0, 6.28), r0 = rnd(140, 220) * c.k;
        const kf = [];
        for (let s = 0; s <= 8; s++) {
          const t = s / 8, a = a0 + t * 2.4, r = r0 * (1 - t);
          kf.push({ transform: "translate(" + (c.x + Math.cos(a) * r).toFixed(1) + "px," + (c.y + Math.sin(a) * r * 0.7).toFixed(1) + "px) scale(" + (0.6 + t) + ")", opacity: s === 0 ? 0 : s === 8 ? 0 : 1 });
        }
        anim(e, kf, { duration: 1100, delay: i * 28, easing: "ease-in" }).then(() => e.remove());
      }
      const cr = $2("div", "r2-cracks");
      cr.innerHTML = '<svg viewBox="-30 -24 140 94"><path d="M27 6l-2 5 3 3-3 5 2 4-3 4 4 3-2 5 2 4M20 30l4 2-3 4M34 28l-4 3 3 4M24 46l2 6M31 46l-1 7M16 33l3 3-2 5M40 33l-3 2M27 10l4 1" pathLength="1"/></svg>';
      hero.append(cr);
      anim(cr.querySelector("path"), [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900, delay: 250, easing: "ease-in" });
      anim(s0, [{ filter: "brightness(1) drop-shadow(0 0 0 #ff6b35)" }, { filter: "brightness(1.5) drop-shadow(0 0 3px #ff6b35)", offset: 0.5 }, { filter: "brightness(2.6) drop-shadow(0 0 7px #ffc94d)" }], { duration: 1150, easing: "ease-in" });
      shake(hero, 0.8, 500);
      await wait(500);
      shake(hero, 1.8, 600);
      await wait(650);
      spray(26, c, { colors: SHARD[L], shard: true, size: 9, v0: 180, v1: 420, g: 1100, ms: 1200 });
      spray(18, c, { colors: ["#ffc94d", "#fff1bf", "#ff6b35"], size: 5, v0: 120, v1: 300, g: 500, ms: 1e3 });
      cr.remove();
      await flash(1, 420, "#fff8e0");
      L = to;
      draw3(false);
      anim(svgEl2(), [{ transform: "scale(1.3)", filter: "brightness(2.4) drop-shadow(0 0 10px #ffc94d)" }, { transform: "scale(.96)", filter: "brightness(1.3) drop-shadow(0 0 4px #ffc94d)", offset: 0.6 }, { transform: "none", filter: "brightness(1) drop-shadow(0 0 0 #ffc94d)" }], { duration: 800, easing: "ease-out", fill: "none" });
      const sweep = $2("i", "r2-sweep");
      hero.append(sweep);
      anim(sweep, [{ transform: "translateX(-120%) skewX(-18deg)" }, { transform: "translateX(220%) skewX(-18deg)" }], { duration: 700, delay: 250, easing: "ease-in-out" }).then(() => sweep.remove());
      ring2({ x: c.x, y: c.feet, k: c.k }, "#ffc94d", 4.2, 750);
      petHop();
      banner(to, "hm-slam");
      shake(ph, 7, 460);
      await wait(1300);
      dimOut(dim, 700);
      await zoomBack(zt, 650);
      reset();
      draw3(true);
      await wait(1100);
    } };
    async function levelUp(to) {
      to = Math.min(10, to || L + 1);
      if (busy || L >= 10 || to <= L) return;
      busy = true;
      try {
        fillEl.style.transition = RM() ? "none" : "width .6s ease-out";
        paintHud(true);
        await wait(750);
        fx.replaceChildren();
        ph.querySelectorAll(".hm-card").forEach((e) => e.remove());
        reset();
        await M[mode](to);
        fillEl.style.transition = "none";
        paintHud(false);
      } finally {
        reset();
        busy = false;
        if (opts.onChange) opts.onChange(L);
      }
    }
    function set(newL) {
      if (busy) return;
      L = Math.max(1, Math.min(10, newL));
      reset();
      paintHud(false);
      draw3(false);
      if (opts.onChange) opts.onChange(L);
    }
    return { levelUp, set, setMoment: (m) => {
      mode = m;
    }, get L() {
      return L;
    }, get busy() {
      return busy;
    }, el: ph };
  }
  window.HeroForge = { Player };
})();
