/* eslint-disable */
window.MZV.v5 = (() => {
  const f = (n) => Math.round(n * 10) / 10;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeBack = (t) => {
    const k = 1.25;
    return 1 + (k + 1) * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2);
  };
  const span = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
  const rng = (seed) => () => {
    seed = seed * 16807 % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const el = (tag, cls, txt) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  let uid = 0;
  function smooth(pts, closed) {
    const n = pts.length;
    const g = (i) => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
    let d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
      d += "C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " + f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
    }
    return d + (closed ? "Z" : "");
  }
  const whiten = (s) => s.replace(/ class="[^"]*"/g, "").replace(/ style="[^"]*"/g, "").replace(/fill="(?!none")[^"]*"/g, 'fill="#fff"').replace(/stroke="(?!none")[^"]*"/g, 'stroke="#fff"');
  const shadow = (x, y, rx, ry, o) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="#05070a" opacity="${o || 0.5}"/>`;
  function pine(x, y, k, w, side) {
    const h = 58 * k, wd = 22 * k;
    let s = shadow(x - 5 * k * side, y + 1, wd * 0.9, 4 * k, 0.5);
    s += `<rect x="${f(x - 2 * k)}" y="${f(y - 9 * k)}" width="${f(4 * k)}" height="${f(10 * k)}" rx="1" fill="#2a1d14"/>`;
    for (let i = 0; i < 3; i++) {
      const top = y - h + i * h * 0.26, bot = y - 7 * k - (2 - i) * h * 0.17, hw = wd * (0.55 + i * 0.25);
      s += `<path d="M${f(x)} ${f(top)}L${f(x + hw)} ${f(bot)}Q${f(x)} ${f(bot + 4 * k)} ${f(x - hw)} ${f(bot)}Z" fill="#17261f"/>`;
      s += `<path d="M${f(x)} ${f(top)}L${f(x - hw * side)} ${f(bot)}Q${f(x - hw * 0.5 * side)} ${f(bot + 2 * k)} ${f(x - hw * 0.2 * side)} ${f(bot + 1.4 * k)}Z" fill="#0f1a15"/>`;
      if (w > 0) s += `<path d="M${f(x)} ${f(top)}L${f(x + hw * side)} ${f(bot)}" stroke="#ff9a50" stroke-width="${f(1.3 * k)}" fill="none" opacity="${f(w * 0.9)}" stroke-linecap="round"/>`;
    }
    return s;
  }
  function roundTree(x, y, k, w, side) {
    let s = shadow(x - 4 * k * side, y + 1, 15 * k, 4.5 * k, 0.5);
    s += `<path d="M${f(x - 2 * k)} ${f(y)}L${f(x - 1.5 * k)} ${f(y - 16 * k)}L${f(x + 1.5 * k)} ${f(y - 16 * k)}L${f(x + 2.5 * k)} ${f(y)}Z" fill="#2a1d14"/>`;
    s += `<circle cx="${f(x)}" cy="${f(y - 26 * k)}" r="${f(15 * k)}" fill="#1a2b20"/><circle cx="${f(x - 9 * k)}" cy="${f(y - 19 * k)}" r="${f(9 * k)}" fill="#15241b"/><circle cx="${f(x + 9 * k)}" cy="${f(y - 20 * k)}" r="${f(10 * k)}" fill="#172720"/>`;
    if (w > 0) s += `<path d="M${f(x + 13 * k * side)} ${f(y - 33 * k)}a15 15 0 0 ${side > 0 ? 1 : 0} ${f(2 * k * side)} ${f(13 * k)}" stroke="#ff9a50" stroke-width="${f(1.6 * k)}" fill="none" opacity="${f(w * 0.85)}" stroke-linecap="round"/>`;
    return s;
  }
  function tent(x, y, k) {
    let s = shadow(x - 10 * k, y + 3, 36 * k, 6 * k, 0.55);
    s += `<path d="M${f(x - 30 * k)} ${f(y)}L${f(x)} ${f(y - 38 * k)}L${f(x + 32 * k)} ${f(y)}z" fill="#3b2617"/>`;
    s += `<path d="M${f(x - 30 * k)} ${f(y)}L${f(x)} ${f(y - 38 * k)}L${f(x - 3 * k)} ${f(y + 4 * k)}L${f(x - 33 * k)} ${f(y + 3 * k)}z" fill="#5c3a22"/>`;
    s += `<path d="M${f(x - 3 * k)} ${f(y + 4 * k)}L${f(x)} ${f(y - 38 * k)}L${f(x + 32 * k)} ${f(y)}z" fill="url(#mz5-tent)"/>`;
    s += `<path d="M${f(x + 3 * k)} ${f(y + 3 * k)}L${f(x + 1 * k)} ${f(y - 20 * k)}L${f(x + 11 * k)} ${f(y + 2 * k)}z" fill="#140c07"/>`;
    s += `<path d="M${f(x)} ${f(y - 38 * k)}L${f(x + 32 * k)} ${f(y)}" stroke="#ffc58a" stroke-width="${f(1.2 * k)}" opacity=".8"/>`;
    s += `<path d="M${f(x)} ${f(y - 38 * k)}v${f(-6 * k)}M${f(x - 30 * k)} ${f(y)}l${f(-9 * k)} ${f(5 * k)}M${f(x + 32 * k)} ${f(y)}l${f(9 * k)} ${f(4 * k)}" stroke="#a68a62" stroke-width=".8" opacity=".7"/>`;
    s += `<path d="M${f(x)} ${f(y - 44 * k)}l${f(11 * k)} ${f(3 * k)}l${f(-11 * k)} ${f(3.5 * k)}z" fill="#ff6b35"/>`;
    return s;
  }
  function fireBase(x, y, k) {
    let s = `<ellipse cx="${f(x)}" cy="${f(y + 1)}" rx="${f(17 * k)}" ry="${f(7.5 * k)}" fill="#120c08"/>`;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2, sx = x + Math.cos(a) * 14 * k, sy = y + Math.sin(a) * 6.4 * k;
      s += `<ellipse cx="${f(sx)}" cy="${f(sy)}" rx="${f(3.6 * k)}" ry="${f(2.6 * k)}" fill="#4a4540"/><path d="M${f(sx - 2.4 * k)} ${f(sy - 1.2 * k)}q${f(2.4 * k)} ${f(-1.8 * k)} ${f(4.8 * k)} 0" stroke="#ffb27a" stroke-width=".8" fill="none" opacity="${Math.sin(a) < 0.2 ? 0.95 : 0.35}"/>`;
    }
    s += `<path d="M${f(x - 9 * k)} ${f(y + 2 * k)}l${f(18 * k)} ${f(-5 * k)}M${f(x - 8 * k)} ${f(y - 3 * k)}l${f(17 * k)} ${f(6 * k)}" stroke="#4a2c18" stroke-width="${f(3.4 * k)}" stroke-linecap="round"/>`;
    s += `<rect x="${f(x - 46 * k)}" y="${f(y + 9 * k)}" width="${f(24 * k)}" height="${f(7 * k)}" rx="${f(3.5 * k)}" fill="#5a3a22" transform="rotate(-10 ${f(x - 34 * k)} ${f(y + 12 * k)})"/><ellipse cx="${f(x - 23 * k)}" cy="${f(y + 10 * k)}" rx="${f(2 * k)}" ry="${f(3.6 * k)}" fill="#c9965e" transform="rotate(-10 ${f(x - 34 * k)} ${f(y + 12 * k)})"/>`;
    s += `<rect x="${f(x + 20 * k)}" y="${f(y + 12 * k)}" width="${f(24 * k)}" height="${f(7 * k)}" rx="${f(3.5 * k)}" fill="#5a3a22" transform="rotate(8 ${f(x + 32 * k)} ${f(y + 15 * k)})"/><ellipse cx="${f(x + 21 * k)}" cy="${f(y + 15 * k)}" rx="${f(2 * k)}" ry="${f(3.6 * k)}" fill="#c9965e" transform="rotate(8 ${f(x + 32 * k)} ${f(y + 15 * k)})"/>`;
    return s;
  }
  const flame = (x, y, s, cls) => `<g class="mz5-fl ${cls || ""}"><path d="M${f(x)} ${f(y)}c${f(-7 * s)} ${f(-3 * s)} ${f(-8 * s)} ${f(-12 * s)} ${f(-2 * s)} ${f(-20 * s)}c0 ${f(5 * s)} ${f(3 * s)} ${f(6 * s)} ${f(4 * s)} ${f(3 * s)}c${f(2 * s)} ${f(5 * s)} ${f(6 * s)} ${f(10 * s)} ${f(-2 * s)} ${f(17 * s)}z" fill="#ff6b35"/><path d="M${f(x)} ${f(y - 1 * s)}c${f(-4 * s)} ${f(-2 * s)} ${f(-4.5 * s)} ${f(-8 * s)} ${f(-0.5 * s)} ${f(-13 * s)}c${f(1 * s)} ${f(4 * s)} ${f(4 * s)} ${f(6 * s)} ${f(0.5 * s)} ${f(13 * s)}z" fill="#ffb347"/><path d="M${f(x)} ${f(y - 1.5 * s)}c${f(-2 * s)} ${f(-1.5 * s)} ${f(-2 * s)} ${f(-4 * s)} 0 ${f(-7 * s)}c${f(1.5 * s)} ${f(3 * s)} ${f(1.5 * s)} ${f(5 * s)} 0 ${f(7 * s)}z" fill="#fff1b8"/></g>`;
  function fireTop(x, y, k, R) {
    let s = `<circle class="mz5-bloom" cx="${f(x)}" cy="${f(y - 8 * k)}" r="${f(40 * k)}" fill="url(#mz5-bloom)"/>`;
    s += `<ellipse class="mz5-ember" cx="${f(x)}" cy="${f(y)}" rx="${f(9 * k)}" ry="${f(3.6 * k)}" fill="#ff7a2e" opacity=".9"/>`;
    s += flame(x - 4 * k, y + 0.5 * k, 0.62 * k, "mz5-f1") + flame(x + 4 * k, y + 1 * k, 0.55 * k, "mz5-f2") + flame(x, y + 1.5 * k, 0.85 * k, "mz5-f3");
    for (let i = 0; i < 9; i++) s += `<circle class="mz5-sp" cx="${f(x - 5 * k + R() * 10 * k)}" cy="${f(y - 9 * k)}" r="${f(0.6 + R() * 0.7)}" fill="${R() < 0.5 ? "#ffd27a" : "#ff8a3d"}" style="animation-delay:${f(-R() * 2.6)}s;animation-duration:${f(1.6 + R() * 1.4)}s;--dx:${f(-9 + R() * 18)}px"/>`;
    return s;
  }
  function lanternPost(x, y, side, k) {
    const lx = x + side * 9 * k;
    return shadow(x - side * 3, y + 1, 5 * k, 1.8 * k, 0.6) + `<rect x="${f(x - 1.4 * k)}" y="${f(y - 30 * k)}" width="${f(2.8 * k)}" height="${f(30 * k)}" rx="1" fill="#3a2718"/><path d="M${f(x)} ${f(y - 29 * k)}h${f(side * 11 * k)}" stroke="#3a2718" stroke-width="${f(2 * k)}" stroke-linecap="round"/><path d="M${f(lx)} ${f(y - 29 * k)}v${f(3 * k)}" stroke="#1d1510" stroke-width=".8"/><path d="M${f(lx - 3.4 * k)} ${f(y - 26 * k)}h${f(6.8 * k)}l${f(-1 * k)} ${f(8.6 * k)}h${f(-4.8 * k)}z" fill="#211913" stroke="#4d3a26" stroke-width=".8"/><rect x="${f(lx - 2.1 * k)}" y="${f(y - 24.4 * k)}" width="${f(4.2 * k)}" height="${f(5.6 * k)}" rx=".6" fill="#2c241c"/>`;
  }
  const lanternLit = (lx, ly, k, cls) => `<g class="${cls || ""}"><circle cx="${f(lx)}" cy="${f(ly)}" r="${f(15 * k)}" fill="url(#mz5-bloom)"/><rect x="${f(lx - 2.1 * k)}" y="${f(ly - 2.8 * k)}" width="${f(4.2 * k)}" height="${f(5.6 * k)}" rx=".6" fill="#ffd27a"/></g>`;
  const basket = (x, y, k) => shadow(x + 2, y + 1, 8 * k, 2.4 * k, 0.6) + `<path d="M${f(x - 6 * k)} ${f(y)}l${f(2.4 * k)} ${f(-15 * k)}h${f(7.2 * k)}l${f(2.4 * k)} ${f(15 * k)}z" fill="#3a3530"/><path d="M${f(x - 8 * k)} ${f(y - 15 * k)}h${f(16 * k)}l${f(-2 * k)} ${f(4.5 * k)}h${f(-12 * k)}z" fill="#2a2622" stroke="#5c5248" stroke-width=".8"/>`;
  function torchPost(x, y, k) {
    return shadow(x + 2, y + 1, 4 * k, 1.5 * k, 0.6) + `<path d="M${f(x)} ${f(y)}l${f(-1.3 * k)} ${f(-24 * k)}h${f(2.6 * k)}z" fill="#3a2718"/><path d="M${f(x - 3.2 * k)} ${f(y - 24 * k)}h${f(6.4 * k)}l${f(-1.3 * k)} ${f(-5 * k)}h${f(-3.8 * k)}z" fill="#2a1f17" stroke="#5a4330" stroke-width=".7"/>`;
  }
  const rock = (x, y, k, r) => `<path d="M${f(x - 6 * k)} ${f(y)}L${f(x - 4 * k)} ${f(y - 5 * k * r)}L${f(x + 2 * k)} ${f(y - 7 * k * r)}L${f(x + 7 * k)} ${f(y - 2 * k)}L${f(x + 6 * k)} ${f(y + 1)}Z" fill="#3b3833"/><path d="M${f(x - 4 * k)} ${f(y - 5 * k * r)}L${f(x + 2 * k)} ${f(y - 7 * k * r)}" stroke="#ffb070" stroke-width=".9" opacity=".55" stroke-linecap="round"/>`;
  function plinth(x, y, k, glow) {
    let s = glow ? `<ellipse class="mz5-pglow" cx="${f(x)}" cy="${f(y)}" rx="${f(26 * k)}" ry="${f(10 * k)}" fill="url(#mz5-pglow)"/>` : "";
    s += `<ellipse cx="${f(x)}" cy="${f(y + 2.5 * k)}" rx="${f(15 * k)}" ry="${f(5.6 * k)}" fill="#1f1c1a"/><ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(15 * k)}" ry="${f(5.6 * k)}" fill="#4a4540"/><ellipse cx="${f(x - 1)}" cy="${f(y - 0.6)}" rx="${f(11 * k)}" ry="${f(3.6 * k)}" fill="#5a544c"/>`;
    return s;
  }
  function posts(x, y, k) {
    let s = "";
    for (const dx of [-7, 7]) s += `<path d="M${f(x + dx * k)} ${f(y + Math.abs(dx) * 0.2)}v${f(-14 * k)}" stroke="#3a2718" stroke-width="${f(2.4 * k)}" stroke-linecap="round"/>`;
    return s;
  }
  const tuft = (x, y) => `<path d="M${f(x)} ${f(y)}l-1.2 -3.2M${f(x)} ${f(y)}l1 -3.6M${f(x)} ${f(y)}l2.4 -2.4" stroke="#3f4a2a" stroke-width=".8" stroke-linecap="round"/>`;
  function island(id, cx, cy, w, seed, props, o) {
    const R = rng(seed), rx = w / 2, ry = w * 0.2, depth = w * 0.66, lip = w * 0.055, far = !!o.far;
    const top = [];
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2, n = 1 + (R() - 0.5) * 0.08;
      top.push([cx + Math.cos(a) * rx * n, cy + Math.sin(a) * ry * n]);
    }
    const L = [cx - rx * 0.99, cy + 2], Rr = [cx + rx * 0.99, cy + 2];
    const under = [Rr];
    for (let i = 1; i < 12; i++) {
      const t = i / 12, x = lerp(Rr[0], L[0], t) + (R() - 0.5) * w * 0.05, shape = Math.pow(Math.sin(Math.PI * clamp(t * 1.05 - 0.02, 0, 1)), 0.9);
      under.push([x, cy + lip + (depth - lip) * shape * (0.86 + R() * 0.2) + (i % 2 ? w * 0.03 : -w * 0.015)]);
    }
    under.push(L);
    const front = [];
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI - i / 10 * Math.PI;
      front.push([cx + Math.cos(a) * rx, cy + lip + Math.sin(a) * ry]);
    }
    let body = "M" + f(L[0]) + " " + f(L[1]);
    for (const p of front.slice(1)) body += "L" + f(p[0]) + " " + f(p[1]);
    body += "L" + under.map((p) => f(p[0]) + " " + f(p[1])).join("L") + "Z";
    const cid = "mz5-c" + o.u + id;
    let s = `<g class="mz5-isl" data-isl="${id}">`;
    s += `<clipPath id="${cid}"><path d="${body}"/></clipPath>`;
    s += `<path d="${body}" fill="url(#mz5-rock${far ? "f" : ""})"/>`;
    s += `<g clip-path="url(#${cid})">`;
    for (let i = 0; i < 14; i++) {
      const x = cx - rx + R() * w, y = cy + lip + R() * depth * 0.8, sz = w * (0.04 + R() * 0.07);
      s += `<path d="M${f(x)} ${f(y)}l${f(sz)} ${f(sz * 0.5)}l${f(-sz * 0.3)} ${f(sz * 1.1)}l${f(-sz * 0.9)} ${f(-sz * 0.4)}z" fill="${R() > 0.5 ? "#000" : "#ffb070"}" opacity="${far ? 0.04 : 0.08}"/>`;
    }
    for (let i = 1; i < 5; i++) {
      const y = cy + lip + i * depth * 0.14;
      s += `<path d="M${f(cx - rx)} ${f(y)}Q${f(cx - rx * 0.3)} ${f(y + w * 0.03)} ${f(cx)} ${f(y - w * 0.01)}T${f(cx + rx)} ${f(y + w * 0.02)}" stroke="#05040a" stroke-width="${f(w * 8e-3)}" fill="none" opacity=".45"/>`;
    }
    s += `</g>`;
    if (!far) for (let i = 0; i < 9; i++) {
      const t = 0.12 + R() * 0.76, x = lerp(L[0], Rr[0], t), base = cy + lip + ry * 0.6 + R() * depth * 0.25, len = w * (0.08 + R() * 0.16), sw = R() > 0.5 ? 1 : -1;
      s += `<path d="M${f(x)} ${f(base)}c${f(sw * 4)} ${f(len * 0.4)} ${f(-sw * 5)} ${f(len * 0.6)} ${f(sw * 2)} ${f(len)}" stroke="#2a1d14" stroke-width="${f(0.6 + R() * 0.9)}" fill="none" opacity=".85" stroke-linecap="round"/>`;
    }
    let lipd = "M" + f(front[0][0]) + " " + f(front[0][1] - lip);
    for (const p of front) lipd += "L" + f(p[0]) + " " + f(p[1] - lip);
    for (const p of front.slice().reverse()) lipd += "L" + f(p[0]) + " " + f(p[1] + 1);
    lipd += "Z";
    const topd = smooth(top, true);
    let fringe = "M" + f(front[0][0]) + " " + f(front[0][1] - lip);
    for (let i = 0; i < 26; i++) {
      const a = Math.PI - i / 25 * Math.PI, x = cx + Math.cos(a) * rx * 0.995, y = cy + Math.sin(a) * ry;
      fringe += "L" + f(x) + " " + f(y + (i % 2 ? lip * (0.6 + R() * 0.7) : -0.5));
    }
    s += `<path d="${lipd}" fill="url(#mz5-dirt)"/><path d="${topd}" fill="url(#mz5-grass${far ? "f" : ""})"/><path d="${fringe}" fill="${far ? "#14161c" : "#28331e"}"/>`;
    if (!far) for (let i = 0; i < 40; i++) {
      const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 0.88, x = cx + Math.cos(a) * rx * rr, y = cy + Math.sin(a) * ry * rr;
      s += i % 4 ? tuft(x, y) : `<path d="M${f(x - 2)} ${f(y)}h4" stroke="#7a6a52" stroke-width="1.4" opacity=".5" stroke-linecap="round"/>`;
    }
    props.sort((a, b) => a[1] - b[1]);
    for (const p of props) s += p[2];
    if (!far) {
      const sil = `<path d="${body}" fill="#fff"/><path d="${lipd}" fill="#fff"/><path d="${topd}" fill="#fff"/>` + props.map((p) => whiten(p[2])).join("");
      const bx = cx - rx - 30, by = cy - ry - 90, bw = w + 60, bh = depth + ry + 120;
      const box = `x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}"`;
      const holes = (o.lights || []).map((q) => `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${f(q[2])}" fill="url(#mz5-hole)"/>`).join("");
      s += `<mask id="mz5-m${o.u}${id}" maskUnits="userSpaceOnUse" ${box}>${sil}${holes}</mask>`;
      s += `<rect class="mz5-dark" ${box} fill="#03050a" opacity="${o.dark || 0.94}" mask="url(#mz5-m${o.u}${id})"/>`;
      if (o.unlit) {
        s += `<mask id="mz5-n${o.u}${id}" maskUnits="userSpaceOnUse" ${box}>${sil}</mask><rect class="mz5-unlit" ${box} fill="#03050a" opacity="${o.dark || 0.94}" mask="url(#mz5-n${o.u}${id})"/>`;
      }
      s += `<g class="mz5-warmg">` + (o.lights || []).map((q) => `<circle class="${q[3] || ""}" cx="${f(q[0])}" cy="${f(q[1])}" r="${f(q[2] * 0.95)}" fill="url(#mz5-warm)"/>`).join("") + `</g>`;
    }
    s += o.emit || "";
    return s + "</g>";
  }
  function cloudBand(W, y, h, seed, tone, count) {
    const R = rng(seed);
    let s = "";
    for (let rep = 0; rep < 2; rep++) for (let i = 0; i < count; i++) {
      const x = rep * W + i / count * W + R() * (W / count), r = h * (0.35 + R() * 0.45);
      s += `<ellipse cx="${f(x)}" cy="${f(y + R() * h * 0.5)}" rx="${f(r * 1.5)}" ry="${f(r * 0.6)}" fill="url(#mz5-puff${tone})"/>`;
    }
    return s;
  }
  const DEFS = `<defs>
    <linearGradient id="mz5-rock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a2c24"/><stop offset=".35" stop-color="#231b22"/><stop offset="1" stop-color="#0a0910"/></linearGradient>
    <linearGradient id="mz5-rockf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1a26"/><stop offset="1" stop-color="#0c0c14"/></linearGradient>
    <linearGradient id="mz5-dirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a26"/><stop offset="1" stop-color="#2a1c14"/></linearGradient>
    <radialGradient id="mz5-grass" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#4f5a32"/><stop offset=".6" stop-color="#36402a"/><stop offset="1" stop-color="#232b1d"/></radialGradient>
    <radialGradient id="mz5-grassf" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#1d2226"/><stop offset="1" stop-color="#121519"/></radialGradient>
    <linearGradient id="mz5-tent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e08a46"/><stop offset="1" stop-color="#7a4a28"/></linearGradient>
    <radialGradient id="mz5-hole"><stop offset="0" stop-color="#000"/><stop offset=".3" stop-color="#000" stop-opacity=".92"/><stop offset=".7" stop-color="#000" stop-opacity=".38"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="mz5-warm"><stop offset="0" stop-color="#ff9a4a" stop-opacity=".5"/><stop offset=".5" stop-color="#ff6b35" stop-opacity=".16"/><stop offset="1" stop-color="#ff6b35" stop-opacity="0"/></radialGradient>
    <radialGradient id="mz5-bloom"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".75"/><stop offset=".4" stop-color="#ff8a3d" stop-opacity=".25"/><stop offset="1" stop-color="#ff6b35" stop-opacity="0"/></radialGradient>
    <radialGradient id="mz5-pglow"><stop offset="0" stop-color="#ff6b35" stop-opacity=".75"/><stop offset="1" stop-color="#ff6b35" stop-opacity="0"/></radialGradient>
    <radialGradient id="mz5-puffa" cx=".5" cy=".35" r=".6"><stop offset="0" stop-color="#1c1b31" stop-opacity=".95"/><stop offset=".6" stop-color="#14142a" stop-opacity=".75"/><stop offset="1" stop-color="#0d0e1c" stop-opacity="0"/></radialGradient>
    <radialGradient id="mz5-puffb" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#1a1a31" stop-opacity=".8"/><stop offset=".6" stop-color="#121228" stop-opacity=".5"/><stop offset="1" stop-color="#0d0e1c" stop-opacity="0"/></radialGradient>
    <radialGradient id="mz5-puffc" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="#3a2a3e" stop-opacity=".55"/><stop offset="1" stop-color="#1a1428" stop-opacity="0"/></radialGradient>
    <radialGradient id="mz5-mist" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5e5a86" stop-opacity=".32"/><stop offset="1" stop-color="#5e5a86" stop-opacity="0"/></radialGradient>
  </defs>`;
  const AC = "var(--accent,#ff6b35)";
  const ICON = { beliefs: '<path d="M11 25a8 8 0 0 1 2-15 10 10 0 0 1 18 2 7 7 0 0 1 0 13z"/><circle cx="14" cy="31" r="2.2"/><circle cx="9" cy="36" r="1.4"/><path d="M19 15c0-4 6-4 6 0 0 3-3 3-3 5M22 23v.5" stroke="' + AC + '"/>', past: '<path d="M11 5h18M11 35h18"/><path d="M13 5c0 9 14 10 14 15s-14 6-14 15M27 5c0 9-14 10-14 15s14 6 14 15"/><path d="M16 31.5h8L20 27z" fill="' + AC + '" stroke="' + AC + '"/><path d="M20 21v3" stroke="' + AC + '"/>', how: '<circle cx="15" cy="13" r="5"/><path d="M6 33c0-7 4-11 9-11s9 4 9 11"/><circle cx="28" cy="15" r="4" stroke="' + AC + '"/><path d="M26 22c5 0 8 4 8 10" stroke="' + AC + '"/>' };
  const FLAG = '<path d="M12 35V5"/><path d="M12 7h17l-4 5 4 5H12" stroke="' + AC + '"/>';
  const icon = (id) => '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[id] || FLAG) + "</svg>";
  function render(host, c) {
    host.innerHTML = "";
    const u = ++uid;
    const W = host.clientWidth || 358, H = host.clientHeight || 520;
    const root = el("div", "mz5" + (c.RM ? " mz5-rm" : ""));
    host.append(root);
    const Fw = 480, Fh = clamp(Fw * (H / W), 470, 860);
    const A2 = { x: Fw * 0.34, y: Fh - 200, w: 250 };
    const B = { x: Fw * 0.72, y: Fh - 200 - clamp(Fh * 0.36, 172, 290), w: 184 };
    const short2 = Fh < 560;
    const C = short2 ? { x: Fw * 0.82, y: Fh - 122, w: 104 } : { x: Fw * 0.21, y: Math.max(92, Fh * 0.16), w: 120 };
    const ng = c.next ? c.groups.findIndex((g) => g.tools.includes(c.next)) : -1;
    const farName = ng >= 0 ? (c.groups[ng + 1] || {}).name || "" : c.nextPlace;
    const bName = ng > 0 ? c.groups[ng].name : "";
    const showB = c.stage === 2;
    const nextOnB = showB && c.next && !c.start.includes(c.next);
    const rev = c.stage === 2 && c.reveal && !c.RM;
    const aStops = [[A2.x - 64, A2.y + 22], [A2.x + 46, A2.y - 8]];
    const bStop = [B.x + 14, B.y + 2];
    const bridgeA = [A2.x + 104, A2.y - 10], bridgeB = [B.x - 58, B.y + 22];
    const FIRE = [A2.x - 2, A2.y + 4];
    const warmA = (x, y) => clamp(1 - Math.hypot(x - FIRE[0], (y - FIRE[1]) * 1.6) / 150, 0, 1);
    const sideA = (x) => x < FIRE[0] ? 1 : -1;
    const R = rng(7);
    let sky = `<svg class="mz5-sky" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs>
      <linearGradient id="mz5-skyg${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070f"/><stop offset=".55" stop-color="#0f1330"/><stop offset=".82" stop-color="#22193a"/><stop offset="1" stop-color="#4a2232"/></linearGradient>
      <radialGradient id="mz5-dawn${u}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#b8553a" stop-opacity=".35"/><stop offset="1" stop-color="#b8553a" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#mz5-skyg${u})"/>
      <ellipse cx="${f(W * 0.75)}" cy="${f(H * 1.02)}" rx="${f(W * 0.8)}" ry="${f(H * 0.3)}" fill="url(#mz5-dawn${u})"/>`;
    for (let i = 0; i < 60; i++) {
      const y = R() * H * 0.62, r = 0.4 + R() * 1.1;
      sky += `<circle class="mz5-tw" cx="${f(R() * W)}" cy="${f(y)}" r="${f(r)}" fill="#cfd8ff" opacity="${f(0.25 + R() * 0.6)}" style="animation-delay:${f(R() * 4)}s;animation-duration:${f(2.5 + R() * 3)}s"/>`;
    }
    sky += "</svg>";
    root.insertAdjacentHTML("beforeend", sky);
    const far = el("div", "mz5-clouds mz5-cfar");
    far.innerHTML = `<svg viewBox="0 0 ${W * 2} ${H}" style="width:${W * 2}px;height:${H}px" aria-hidden="true">${DEFS}${cloudBand(W, H * 0.66, H * 0.16, 11, "c", 9)}${cloudBand(W, H * 0.78, H * 0.2, 12, "b", 8)}</svg>`;
    root.append(far);
    const bob = el("div", "mz5-bob");
    root.append(bob);
    const world = el("div", "mz5-world");
    world.style.width = Fw + "px";
    world.style.height = Fh + "px";
    bob.append(world);
    let ws = `<svg viewBox="0 0 ${Fw} ${Fh}" width="${Fw}" height="${Fh}" aria-hidden="true">${DEFS}`;
    if (showB) {
      const tw = [C.x + 6, C.y - 6];
      ws += `<g class="mz5-far">` + island("c", C.x, C.y, C.w, 31, [[C.y - 4, C.y - 4, `<path d="M${f(C.x - 40)} ${f(C.y - 2)}l8 -16l7 10l6 -14l8 16l7 -9l6 13z" fill="#101219"/>`], [tw[1], tw[1], `<path d="M${f(tw[0] - 9)} ${f(tw[1])}v-22h4v4h3v-4h4v4h3v-4h4v22z" fill="#0d0f16"/><path d="M${f(tw[0] - 3)} ${f(tw[1] - 22)}v-12h6v12z" fill="#0d0f16"/><path d="M${f(tw[0])} ${f(tw[1] - 34)}v-7l7 2l-7 2" fill="#0d0f16"/><rect x="${f(tw[0] - 1.2)}" y="${f(tw[1] - 14)}" width="2.4" height="3.4" fill="#ffb066" opacity=".75"/>`]], { u, far: true }) + `<ellipse class="mz5-mistm" cx="${f(C.x)}" cy="${f(C.y + 12)}" rx="${f(C.w * 0.8)}" ry="${f(C.w * 0.22)}" fill="url(#mz5-mist)"/></g>`;
    }
    const BASK = [bStop[0] - 30, bStop[1] - 10];
    if (showB) {
      const wB = (x, y) => clamp(1 - Math.hypot(x - BASK[0], (y - BASK[1]) * 1.6) / 120, 0, 1), sB = (x) => x < BASK[0] ? 1 : -1;
      const bp = [[B.y - 12, B.y - 12, pine(B.x - 40, B.y - 12, 0.8, wB(B.x - 40, B.y - 12), sB(B.x - 40))], [B.y - 6, B.y - 6, pine(B.x + 46, B.y - 6, 0.65, wB(B.x + 46, B.y - 6), sB(B.x + 46))], [B.y - 18, B.y - 18, roundTree(B.x + 30, B.y - 18, 0.7, wB(B.x + 30, B.y - 18), sB(B.x + 30))], [B.y + 8, B.y + 8, rock(B.x - 54, B.y + 8, 0.9, 1)], [bStop[1], bStop[1], plinth(bStop[0], bStop[1], 1, nextOnB)], [B.y + 14, B.y + 14, rock(B.x + 36, B.y + 14, 0.7, 0.8)], [bridgeB[1], bridgeB[1] + 0.1, posts(bridgeB[0], bridgeB[1], 1) + torchPost(bridgeB[0] + 12, bridgeB[1] - 2, 1)]];
      if (nextOnB) bp.push([BASK[1], BASK[1], basket(BASK[0], BASK[1], 1)]);
      const bLights = nextOnB ? [[BASK[0], BASK[1] - 16, 118, "mz5-lb"]] : [];
      bLights.push([bridgeB[0] + 12, bridgeB[1] - 28, 52, "mz5-lb mz5-t4"]);
      const emit = (nextOnB ? `<g class="mz5-lit mz5-lb">${`<circle cx="${f(BASK[0])}" cy="${f(BASK[1] - 18)}" r="30" fill="url(#mz5-bloom)"/>`}${flame(BASK[0], BASK[1] - 13, 0.8, "mz5-f2")}</g>` : "") + `<g class="mz5-lit mz5-t4"><circle cx="${f(bridgeB[0] + 12)}" cy="${f(bridgeB[1] - 30)}" r="18" fill="url(#mz5-bloom)"/>${flame(bridgeB[0] + 12, bridgeB[1] - 26, 0.42, "mz5-f1")}</g>`;
      ws += `<g class="mz5-b">` + island("b", B.x, B.y, B.w, 23, bp, { u, lights: bLights, unlit: rev, emit }) + `</g>`;
      ws += `<g class="mz5-burst">` + [[-50, 60, 26], [0, 78, 34], [52, 58, 24], [-20, 92, 22], [34, 96, 20]].map((q, i) => `<circle cx="${f(B.x + q[0])}" cy="${f(B.y + q[1])}" r="${q[2]}" fill="url(#mz5-puffa)" style="--d:${i * 60}ms"/>`).join("") + `</g>`;
    }
    const bez = (t) => {
      const m = [(bridgeA[0] + bridgeB[0]) / 2 + 30, (bridgeA[1] + bridgeB[1]) / 2 + 18];
      return [(1 - t) * (1 - t) * bridgeA[0] + 2 * (1 - t) * t * m[0] + t * t * bridgeB[0], (1 - t) * (1 - t) * bridgeA[1] + 2 * (1 - t) * t * m[1] + t * t * bridgeB[1]];
    };
    const bridgePts = [];
    for (let i = 0; i <= 20; i++) bridgePts.push(bez(i / 20));
    if (showB) {
      const nrm = (t) => {
        const p = bez(Math.max(0, t - 0.01)), q = bez(Math.min(1, t + 0.01)), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
        return [-dy / L, dx / L];
      };
      const hw = (t) => lerp(13, 7, t), rh = (t) => lerp(19, 10, t);
      const edge = (t, side, up) => {
        const p = bez(t), n2 = nrm(t);
        return [p[0] + n2[0] * hw(t) * side, p[1] + n2[1] * hw(t) * side - (up ? rh(t) : 0)];
      };
      const rail = (side) => smooth(bridgePts.map((_, i) => edge(i / 20, side, true)), false);
      const n = 22;
      let planks = "";
      for (let i = 0; i < n; i++) {
        const t0 = (i + 0.12) / n, t1 = (i + 0.82) / n, q = [edge(t0, -1), edge(t0, 1), edge(t1, 1), edge(t1, -1)];
        planks += `<g class="mz5-plank" style="--i:${i}"><path d="M${q.map((p) => f(p[0]) + " " + f(p[1])).join("L")}Z" fill="${i % 3 ? "#4a3220" : "#3d2a1b"}" stroke="#1a110b" stroke-width=".7" stroke-linejoin="round"/>` + (i % 2 === 0 ? [-1, 1].map((sd) => {
          const lo = edge(t0, sd), hi = edge(t0, sd, true);
          return `<path d="M${f(lo[0])} ${f(lo[1])}L${f(hi[0])} ${f(hi[1])}" stroke="#6b5440" stroke-width=".8" opacity=".8"/>`;
        }).join("") : "") + `</g>`;
      }
      const shadowPath = smooth(bridgePts.map((p) => [p[0] + 3, p[1] + 9]), false);
      const lan = [0.25, 0.5, 0.75].map((t, i) => {
        const p = edge(t, 1, true);
        return { p, i: i + 1 };
      });
      const lanArt = lan.map((L) => `<path d="M${f(L.p[0])} ${f(L.p[1])}v4" stroke="#1d1510" stroke-width=".7"/><path d="M${f(L.p[0] - 2.6)} ${f(L.p[1] + 4)}h5.2l-.8 6.4h-3.6z" fill="#211913" stroke="#4d3a26" stroke-width=".6"/>`).join("");
      const lanLit = lan.map((L) => `<g class="mz5-lit mz5-t${L.i}"><circle cx="${f(L.p[0])}" cy="${f(L.p[1] + 9)}" r="46" fill="url(#mz5-warm)"/>${lanternLit(L.p[0], L.p[1] + 7.2, 0.62)}</g>`).join("");
      ws += `<g class="mz5-bridge"><path class="mz5-bshadow" d="${shadowPath}" stroke="#000" stroke-width="12" fill="none" opacity=".35" stroke-linecap="round"/><path class="mz5-rope" d="${rail(-1)}" stroke="#5c4632" stroke-width="1.7" fill="none" pathLength="1"/>${planks}<path class="mz5-rope" d="${rail(1)}" stroke="#8a6a4a" stroke-width="1.9" fill="none" pathLength="1"/><g class="mz5-lans">${lanArt}</g>${lanLit}</g>`;
    }
    const tr = (fn, x, y, k) => [y, y, fn(x, y, k, warmA(x, y - 20 * k), sideA(x))];
    const aProps = [tr(pine, A2.x - 96, A2.y - 20, 1.05), tr(pine, A2.x - 18, A2.y - 40, 1.25), tr(pine, A2.x + 8, A2.y - 44, 0.9), tr(roundTree, A2.x + 72, A2.y - 36, 0.9), [A2.y - 16, A2.y - 16, tent(A2.x - 52, A2.y - 14, 1)], [FIRE[1], FIRE[1], fireBase(FIRE[0], FIRE[1], 1)], [A2.y + 30, A2.y + 30, rock(A2.x + 20, A2.y + 30, 1, 0.9)], [A2.y + 8, A2.y + 8, rock(A2.x - 110, A2.y + 8, 0.8, 1.2)], [bridgeA[1], bridgeA[1] + 0.1, posts(bridgeA[0], bridgeA[1], 1) + (showB ? torchPost(bridgeA[0] - 12, bridgeA[1] + 2, 1) : "")]];
    const stage1Main = c.stage === 1 ? c.start.find((t) => t.live && !t.done) : null;
    const aLan = c.start.map((t, i) => {
      const p = aStops[i] || aStops[0], side = i ? 1 : -1;
      return { t, x: p[0] + side * 20, y: p[1] - 6, side };
    });
    c.start.forEach((t, i) => {
      const p = aStops[i] || aStops[0];
      aProps.push([p[1], p[1], plinth(p[0], p[1], 1.1, t === stage1Main)]);
    });
    aLan.forEach((L) => aProps.push([L.y, L.y, lanternPost(L.x, L.y, L.side, 1)]));
    if (!showB) {
      aProps.push([bridgeA[1], bridgeA[1] + 0.2, `<path class="mz5-loose" d="M${f(bridgeA[0] - 7)} ${f(bridgeA[1] - 13)}c10 -6 18 -2 26 -14s10 -20 22 -26" stroke="#8a6a4a" stroke-width="1.3" fill="none" stroke-dasharray="3 3" opacity=".8"/><path d="M${f(bridgeA[0] + 7)} ${f(bridgeA[1] - 13)}c8 -3 14 -10 18 -20" stroke="#8a6a4a" stroke-width="1.2" fill="none" opacity=".7"/>`]);
    }
    const lanXY = (L) => [L.x + L.side * 9, L.y - 21.6];
    const aLights = [[FIRE[0], FIRE[1] - 8, 118, ""]].concat(aLan.filter((L) => L.t.done).map((L) => {
      const q = lanXY(L);
      return [q[0], q[1], 56, ""];
    }));
    if (showB) aLights.push([bridgeA[0] - 12, bridgeA[1] - 24, 52, "mz5-la mz5-t0"]);
    const aEmit = fireTop(FIRE[0], FIRE[1], 1, rng(3)) + aLan.filter((L) => L.t.done).map((L) => {
      const q = lanXY(L);
      return lanternLit(q[0], q[1], 1);
    }).join("") + (showB ? `<g class="mz5-lit mz5-t0"><circle cx="${f(bridgeA[0] - 12)}" cy="${f(bridgeA[1] - 26)}" r="18" fill="url(#mz5-bloom)"/>${flame(bridgeA[0] - 12, bridgeA[1] - 22, 0.42, "mz5-f2")}</g>` : "") + `<g class="mz5-flies">` + Array.from({ length: 10 }, (_, i) => {
      const r2 = rng(50 + i);
      return `<circle class="mz5-ff" cx="${f(A2.x - 100 + r2() * 200)}" cy="${f(A2.y - 60 + r2() * 80)}" r="1.3" fill="#d9ff9e" style="animation-delay:${f(-r2() * 6)}s;animation-duration:${f(4 + r2() * 4)}s"/>`;
    }).join("") + `</g>`;
    ws += island("a", A2.x, A2.y, A2.w, 5, aProps, { u, lights: showB && rev ? aLights.filter((q) => !q[3]) : aLights, emit: aEmit });
    const bits = [[A2.x - 120, A2.y + 120, 9], [A2.x + 116, A2.y + 90, 6], [A2.x + 40, A2.y + 196, 5]].concat(showB ? [[B.x + 92, B.y + 70, 6], [B.x - 70, B.y + 92, 4]] : []);
    bits.forEach((b, i) => {
      ws += `<g class="mz5-bit" style="animation-delay:${i * 0.7}s"><path d="M${f(b[0] - b[2])} ${f(b[1])}l${f(b[2] * 0.6)} ${f(-b[2] * 0.7)}h${f(b[2])}l${f(b[2] * 0.5)} ${f(b[2] * 0.7)}l${f(-b[2])} ${f(b[2] * 1.4)}z" fill="#141019"/><path d="M${f(b[0] - b[2] * 0.4)} ${f(b[1] - b[2] * 0.7)}h${f(b[2])}l${f(b[2] * 0.5)} ${f(b[2] * 0.7)}h${f(-b[2] * 1.6)}z" fill="#1c2418"/></g>`;
    });
    if (!showB) {
      const st = [[bridgeA[0] + 34, bridgeA[1] - 52, 7, 0.9], [bridgeA[0] + 58, bridgeA[1] - 98, 5.5, 0.6], [bridgeA[0] + 70, bridgeA[1] - 140, 4.2, 0.35]];
      ws += `<ellipse class="mz5-hintmist" cx="${f(bridgeA[0] + 74)}" cy="${f(bridgeA[1] - 176)}" rx="70" ry="34" fill="url(#mz5-mist)"/>`;
      st.forEach((b, i) => {
        ws += `<g class="mz5-bit" style="animation-delay:${i * 0.9}s;opacity:${b[3]}"><path d="M${f(b[0] - b[2] * 1.4)} ${f(b[1])}q${f(b[2] * 1.4)} ${f(-b[2] * 0.6)} ${f(b[2] * 2.8)} 0l${f(-b[2] * 0.6)} ${f(b[2] * 1.3)}h${f(-b[2] * 1.6)}z" fill="#1a1520"/><ellipse cx="${f(b[0])}" cy="${f(b[1] - 0.6)}" rx="${f(b[2] * 1.4)}" ry="${f(b[2] * 0.45)}" fill="#2c3522"/></g>`;
      });
    }
    ws += "</svg>";
    world.innerHTML = ws;
    const near = el("div", "mz5-clouds mz5-cnear");
    near.innerHTML = `<svg viewBox="0 0 ${W * 2} ${H}" style="width:${W * 2}px;height:${H}px" aria-hidden="true">${DEFS}${cloudBand(W, H * 0.92, H * 0.15, 19, "a", 10)}</svg>`;
    root.append(near);
    const ov = el("div", "mz5-ov");
    root.append(ov);
    const title = el("div", "mz5-title");
    const fl = el("span", "mz5-tfire", "🔥");
    fl.setAttribute("aria-hidden", "true");
    title.append(fl, el("b", "", c.groups[0].name));
    root.append(title);
    const stops = [];
    const mainT = c.stage === 1 ? c.start.find((t) => t.live && !t.done) : c.next;
    const anyDone = c.tools.some((t) => t.done);
    const addStop = (t, wp, where) => {
      const main = t === mainT, b = el("button", "mz5-stop" + (main ? " mz5-main" : "") + (t.done ? " mz5-done" : "") + (t.live ? "" : " mz5-soon"));
      b.type = "button";
      b.dataset.tool = t.id;
      b.dataset.testid = "mz-stop";
      const badge = el("span", "mz5-badge");
      badge.innerHTML = icon(t.id);
      if (t.done) badge.append(el("i", "mz5-tick", "✓"));
      const pill = el("span", "mz5-pill");
      const tag = main ? c.stage === 2 || anyDone ? "Next" : "Start here" : "";
      if (tag) pill.append(el("em", "", tag));
      pill.append(el("b", "", t.name));
      pill.append(el("small", "", !t.live ? "Soon" : t.done ? "✓ Done" : "+40 XP"));
      b.append(badge, pill);
      b.setAttribute("aria-label", (tag ? tag + ": " : "") + t.name + (t.done ? ", done" : ""));
      if (t.live) b.onclick = () => go3(s, () => c.open(t));
      else b.disabled = true;
      const s = { t, wp, where, b, badge, pill, side: "below" };
      ov.append(b);
      stops.push(s);
      return s;
    };
    c.start.forEach((t, i) => addStop(t, aStops[i] || aStops[0], "a"));
    const bS = nextOnB ? addStop(c.next, bStop, "b") : null;
    if (c.stage === 2) stops.filter((s) => s.where === "a").forEach((s) => s.b.classList.add("mz5-small"));
    const aName = el("div", "mz5-place", c.groups[0].name);
    if (showB) ov.append(aName);
    const cName = el("div", "mz5-place mz5-farname");
    if (showB && farName) {
      cName.append(el("b", "", farName), el("small", "", "Further on"));
      ov.append(cName);
    }
    const bNameEl = el("div", "mz5-place", bName);
    if (showB && bName) ov.append(bNameEl);
    const hero = el("div", "mz5-hero");
    // The hero is a copy of the small hero kept hidden in the menu, with the same colour names (ids). His colours would
    // then come from that hidden copy, which some browsers do not paint: a dark outline only (his note, 21 Dec: "why is
    // the hero blacked out"). The copy gets names of its own.
    const own = "-mz" + u;
    hero.innerHTML = c.hero.replace(/ id="([^"]+)"/g, ` id="$1${own}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${own})`);
    ov.append(hero);
    c.setHero(hero);
    const startStop = (c.stage === 1 ? stops.find((s) => s.t === mainT) : null) || stops.find((s) => s.where === "a" && s.t === c.start[c.start.length - 1]) || stops[0];
    // The hero's place is the next step: on the far island once it is there, else on the camp.
    const home = bS || startStop;
    // Where he comes back from: the step just finished. A done step on the far island has no stop of its own any more,
    // but it stood where the next one stands now.
    const fromA = c.from ? stops.find((s) => s.t.id === c.from && s.where === "a") : null;
    const fromStop = fromA || (c.from && bS && !c.start.some((t) => t.id === c.from) ? bS : null);
    const at0 = rev ? fromA || startStop : fromStop || home;
    let heroAt = { wx: at0 ? at0.wp[0] : A2.x, wy: at0 ? at0.wp[1] : A2.y, ox: 36, oy: 4 }, face = false;
    const sz = (s) => Math.round(s * 1e3) / 1e3;
    const s1 = Math.min(W / 300, H / 300) * 1, s2 = Math.min(W / Fw, H / Fh);
    const cam1 = { s: s1, x: A2.x + 4, y: A2.y - (H * 0.6 - H / 2) / s1 };
    const cam2 = { s: s2, x: Fw / 2, y: Fh / 2 };
    let cam = c.stage === 1 || rev ? cam1 : cam2;
    let bRise = 0;
    const P = (wx, wy, k) => [W / 2 + (wx - k.x) * k.s, H / 2 + (wy - k.y) * k.s];
    const rectsOverlap = (a, b) => a.x + 3 < b.x + b.w && b.x + 3 < a.x + a.w && a.y + 3 < b.y + b.h && b.y + 3 < a.y + a.h;
    const nameSpots = () => [[aName, A2.x - 12, A2.y + A2.w * 0.45, true], [cName, C.x, C.y - C.w * 0.3, false], [bNameEl, B.x, B.y + B.w * 0.6 + bRise, true]];
    function placeLabels(k) {
      const taken = [];
      const rb = root.getBoundingClientRect();
      const fixed = [c.stage === 1 ? title : null, host.parentNode && host.parentNode.querySelector(".mz-allbtn")].filter(Boolean).map((e) => e.getBoundingClientRect()).filter((q) => q.width);
      fixed.forEach((q) => taken.push({ x: q.left - rb.left, y: q.top - rb.top, w: q.width, h: q.height }));
      const hp = P(heroAt.wx, heroAt.wy, k);
      taken.push({ x: hp[0] + heroAt.ox - 18, y: hp[1] + heroAt.oy - 44, w: 36, h: 44 });
      stops.forEach((s) => {
        const p = P(s.wp[0], s.wp[1], k);
        taken.push({ x: p[0] - 22, y: p[1] - 42, w: 44, h: 44 });
      });
      nameSpots(k).forEach((q) => {
        if (!q[0].isConnected) return;
        const w = q[0].offsetWidth, h = q[0].offsetHeight, p = P(q[1], q[2], k);
        taken.push({ x: clamp(p[0] - w / 2, 4, W - w - 4), y: clamp(q[3] ? p[1] : p[1] - h, 4, H - h - 4), w, h });
      });
      stops.forEach((s) => {
        const p = P(s.wp[0], s.wp[1], k), pw = s.pill.offsetWidth || 120, ph = s.pill.offsetHeight || 40;
        const cand = { below: [p[0] - pw / 2, p[1] + 6], above: [p[0] - pw / 2, p[1] - 48 - ph], right: [p[0] + 26, p[1] - 20 - ph / 2], left: [p[0] - 26 - pw, p[1] - 20 - ph / 2] };
        const order = s.where === "b" ? ["above", "left", "below", "right"] : ["below", "above", "left", "right"];
        let pick = order[0], best = 1e9;
        for (const side of order) {
          const r2 = { x: clamp(cand[side][0], 4, W - pw - 4), y: cand[side][1], w: pw, h: ph };
          const out = Math.max(0, 4 - r2.y) + Math.max(0, r2.y + r2.h - H + 4);
          const hits = taken.reduce((n, t) => n + (rectsOverlap(r2, t) ? 1 : 0), 0);
          const score = hits * 1e3 + out * 10 + order.indexOf(side);
          if (score < best) {
            best = score;
            pick = side;
          }
        }
        s.side = pick;
        const r = { x: clamp(cand[pick][0], 4, W - pw - 4), y: cand[pick][1], w: pw, h: ph };
        taken.push(r);
      });
    }
    function layout() {
      const k = cam;
      world.style.transform = `translate(${f(W / 2 - k.x * k.s)}px,${f(H / 2 - k.y * k.s)}px) scale(${sz(k.s)})`;
      const bg = world.querySelector(".mz5-b");
      if (bg) bg.style.transform = `translateY(${f(bRise)}px)`;
      stops.forEach((s) => {
        const lift = s.where === "b" ? bRise : 0, p = P(s.wp[0], s.wp[1] + lift, k);
        s.badge.style.left = f(p[0] - 22) + "px";
        s.badge.style.top = f(p[1] - 44) + "px";
        const pw = s.pill.offsetWidth || 120, ph = s.pill.offsetHeight || 40;
        const cand = { below: [p[0] - pw / 2, p[1] + 6], above: [p[0] - pw / 2, p[1] - 48 - ph], right: [p[0] + 26, p[1] - 20 - ph / 2], left: [p[0] - 26 - pw, p[1] - 20 - ph / 2] }[s.side];
        s.pill.style.left = f(clamp(cand[0], 4, W - pw - 4)) + "px";
        s.pill.style.top = f(clamp(cand[1], 4, H - ph - 4)) + "px";
      });
      const hp = P(heroAt.wx, heroAt.wy, k), hs = clamp(k.s, 0.78, 1.15);
      hero.style.left = f(hp[0] + heroAt.ox) + "px";
      hero.style.top = f(hp[1] + heroAt.oy) + "px";
      hero.style.setProperty("--hs", hs);
      const lab = (node, wx, wy, up) => {
        if (!node.isConnected) return;
        const p = P(wx, wy, k), w = node.offsetWidth, h = node.offsetHeight;
        node.style.left = f(clamp(p[0] - w / 2, 4, W - w - 4)) + "px";
        node.style.top = f(clamp(up ? p[1] : p[1] - h, 4, H - h - 4)) + "px";
      };
      nameSpots(k).forEach((q) => lab(q[0], q[1], q[2], q[3]));
      const nearShift = c.stage === 2 ? lerp(0, H * 0.05, clamp((cam1.s - cam.s) / Math.max(1e-3, cam1.s - cam2.s), 0, 1)) : 0;
      near.style.transform = `translateY(${f(nearShift)}px)`;
    }
    let busy = false, queued = null;
    function walkPath(pts, endOff, done) {
      if (c.RM) {
        const e = pts[pts.length - 1];
        heroAt = { wx: e[0], wy: e[1], ox: endOff[0], oy: endOff[1] };
        layout();
        done();
        return;
      }
      hero.classList.add("mz5-go");
      const segs = [];
      let prev = [heroAt.wx, heroAt.wy], total = 0;
      for (const p of pts) {
        const d = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
        segs.push({ a: prev, b: p, d });
        total += d;
        prev = p;
      }
      const ms = Math.max(380, total * cam.s / 120 * 1e3), o0 = [heroAt.ox, heroAt.oy], t0 = performance.now();
      const step3 = (now) => {
        if (!hero.isConnected) return;
        const t = clamp((now - t0) / ms, 0, 1);
        let dist = t * total, sg = segs[segs.length - 1], u2 = 1;
        for (const s of segs) {
          if (dist <= s.d || s === segs[segs.length - 1]) {
            sg = s;
            u2 = s.d ? clamp(dist / s.d, 0, 1) : 1;
            break;
          }
          dist -= s.d;
        }
        const nx = lerp(sg.a[0], sg.b[0], u2);
        if (Math.abs(nx - heroAt.wx) > 0.05) face = nx < heroAt.wx;
        hero.classList.toggle("mz5-left", face);
        // He stands beside a stop but walks on the path itself (over the bridge planks): he steps onto it at the start
        // and off it beside the next stop at the end. On a short walk he just slides from one side spot to the other.
        const STEP = 24, gone = t * total;
        const ox = total < 2 * STEP ? lerp(o0[0], endOff[0], t) : o0[0] * (1 - clamp(gone / STEP, 0, 1)) + endOff[0] * (1 - clamp((total - gone) / STEP, 0, 1));
        heroAt = { wx: nx, wy: lerp(sg.a[1], sg.b[1], u2), ox, oy: lerp(o0[1], endOff[1], t) };
        layout();
        if (t < 1) requestAnimationFrame(step3);
        else {
          hero.classList.remove("mz5-go");
          done();
        }
      };
      requestAnimationFrame(step3);
    }
    // The way to a stop, over the bridge when it is on the other island.
    function route(s) {
      const pts = [];
      const onB = heroAt.wy < bridgeA[1] - 20;
      if (s.where === "b" && !onB) {
        pts.push(bridgeA);
        bridgePts.forEach((p) => pts.push(p));
        pts.push(bridgeB);
      }
      if (s.where === "a" && onB) {
        pts.push(bridgeB);
        bridgePts.slice().reverse().forEach((p) => pts.push(p));
        pts.push(bridgeA);
      }
      pts.push(s.wp);
      return pts;
    }
    // A tap while he is still walking waits, then he walks on to it.
    function free() {
      busy = false;
      const q = queued;
      queued = null;
      if (q && root.isConnected) go3(q[0], q[1]);
    }
    function go3(s, then) {
      if (busy) {
        queued = [s, then];
        return;
      }
      busy = true;
      walkPath(route(s), [36, 4], () => {
        busy = false;
        then();
      });
    }
    root.__mzGo = (id) => {
      const s = stops.find((x) => x.t.id === id && x.t.live);
      if (!s) return false;
      go3(s, () => c.open(s.t));
      return true;
    };
    root.classList.add(c.stage === 1 ? "mz5-s1" : "mz5-s2");
    placeLabels(c.stage === 1 ? cam1 : cam2);
    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
      if (!root.isConnected) return;
      placeLabels(c.stage === 1 ? cam1 : cam2);
      layout();
    });
    // The map's own motion waits until the XP has counted up and any level-up scene has closed, so it is seen.
    // If that word never comes, it starts anyway after a while.
    const whenCalm = (fn) => {
      let once = false;
      const go = () => {
        if (once || !root.isConnected) return;
        once = true;
        fn();
      };
      if (c.calm) {
        c.calm(go);
        c.later(go, 9e3);
      } else go();
    };
    if (fromStop && fromStop !== home && !rev) {
      busy = true;
      whenCalm(() => c.later(() => {
        if (!root.isConnected) return;
        walkPath(route(home), [36, 4], free);
      }, c.RM ? 0 : 300));
    }
    if (rev) {
      busy = true;
      root.classList.add("mz5-rev", "mz5-hold");
      const RISE = Fh + 60 - B.y;
      bRise = RISE;
      layout();
      const bg0 = world.querySelector(".mz5-b");
      if (bg0) bg0.style.opacity = "0";
      const T = 4200;
      let t0 = 0;
      const tick = (now) => {
        if (!root.isConnected) return;
        const t = now - t0;
        const pc = ease(span(t, 300, 1600));
        cam = { s: Math.exp(lerp(Math.log(cam1.s), Math.log(cam2.s), pc)), x: lerp(cam1.x, cam2.x, pc), y: lerp(cam1.y, cam2.y, pc) };
        bRise = RISE * (1 - easeBack(span(t, 1e3, 2300)));
        const bg = world.querySelector(".mz5-b");
        if (bg) bg.style.opacity = f(span(t, 1e3, 1500));
        layout();
        if (t < T) requestAnimationFrame(tick);
        else {
          cam = cam2;
          bRise = 0;
          layout();
          root.classList.add("mz5-settled");
          // The bridge is built and lit: he crosses it to the next step.
          if (home !== at0) walkPath(route(home), [36, 4], free);
          else free();
        }
      };
      whenCalm(() => {
        root.classList.remove("mz5-hold");
        t0 = performance.now();
        requestAnimationFrame(tick);
      });
    } else root.classList.add("mz5-settled");
    if (window.ResizeObserver) {
      let first = true;
      const ro2 = new ResizeObserver(() => {
        if (first) {
          first = false;
          return;
        }
        if (!host.isConnected) {
          ro2.disconnect();
          return;
        }
        if (!host.clientWidth) return;
        if (Math.abs(host.clientWidth - W) > 2 || Math.abs(host.clientHeight - H) > 2) {
          ro2.disconnect();
          render(host, Object.assign({}, c, { reveal: false, from: null }));
        }
      });
      ro2.observe(host);
    }
  }
  return { render };
})();
{
  let mzRun2 = function(ctx, E, api) {
    const m = E && E.map;
    const V = window.MZV && window.MZV.v5;
    if (!m || !m.isConnected || !V) return;
    const secs = [...ctx.body.querySelectorAll(".w-list .mgrp")];
    const groups = secs.map((s) => ({ name: s.querySelector("h3").textContent.replace(" (optional)", ""), tools: [...s.querySelectorAll(".mrow")].map((row) => ({ row, id: row.dataset.tool || "", name: row.querySelector("b").textContent, line: (row.querySelector(".mline") || {}).textContent || "", live: !row.classList.contains("soon"), done: row.classList.contains("tdone") })) }));
    if (!groups.length) return;
    const all = groups.reduce((a, g) => a.concat(g.tools), []);
    const start = groups[0].tools.filter((t) => t.live).slice(0, 2);
    if (!start.length) return;
    const stage = start.every((t) => t.done) ? 2 : 1;
    const reveal = stage === 2 && !api.st.mzRev;
    if (reveal) {
      api.st.mzRev = true;
      api.keep();
    }
    const from = mzFrom;
    mzFrom = null;
    const next = all.find((t) => t.live && !t.done) || null;
    const mini3 = E.mini;
    m.classList.add("mz", "mz-v5");
    m.querySelectorAll(".mz-host").forEach((x) => x.remove());
    ctx.body.querySelectorAll(".mz-allbtn").forEach((x) => x.remove());
    const host = document.createElement("div");
    host.className = "mz-host";
    m.append(host);
    const RM = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
    let ours = null;
    const c = { groups, tools: all, start, stage, reveal, from, next, nextPlace: (groups[1] || {}).name || "", hero: (mini3 && mini3.querySelector("svg") || {}).outerHTML || "", lvl: api.lvl(), RM, calm: api.calm, open: (t) => {
      mzFrom = t.id;
      t.row.click();
    }, later: (fn, ms) => api.later(fn, ms), setHero: (el) => {
      ours = el;
      E.hero = el;
      E.mini = el;
    } };
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mz-allbtn swlink";
    btn.dataset.testid = "map-all";
    const paint = () => {
      const on = m.classList.contains("mz-all");
      btn.textContent = on ? "Your camp" : "All places";
      btn.setAttribute("aria-pressed", String(on));
      E.hero = on ? mini3 : ours;
      E.mini = E.hero;
    };
    btn.onclick = () => {
      m.classList.toggle("mz-all");
      if (!m.classList.contains("mz-all")) {
        m.querySelectorAll(".w-region").forEach((x) => x.remove());
        m.classList.remove("w-zoom");
        const z = m.querySelector(".w-mapz");
        if (z) {
          z.inert = false;
          z.style.transform = "";
        }
      }
      paint();
    };
    paint();
    const sw = ctx.body.querySelector("h2.mhead .swlink:not(.mz-allbtn)");
    if (sw) sw.before(btn);
    else m.append(btn);
    V.render(host, c);
  };
  var mzRun = mzRun2;
  let mzFrom = null;
  window.__qfGoPlace = (toolId) => {
    mzFrom = toolId;
  };
  const am = Anim2.map;
  Anim2.map = function(ctx, E, api) {
    const r = am.apply(this, arguments);
    try {
      mzRun2(ctx, E, api);
    } catch (err) {
      console.error("map zoom", err);
    }
    return r;
  };
}
Object.keys(ADD).forEach((a) => {
  R8_CUT[a] = (R8_CUT[a] || []).filter((re) => !/rewards spread/.test(re.source)).concat([/^And notice how the rewards spread\./]);
});
const R9_GOOD_PORN = /^Some of the good moments are real: the desire, the pleasure, the release\. Those stay\. What goes is the need, and with it the feeling that you['’]re missing out\./;
{
  const r8 = r7Text2;
  r7Text2 = function(t) {
    const porn = addKey() === "porn";
    const fix = (L) => L.map((p) => porn && typeof p === "string" ? p.replace(R9_GOOD_PORN, "Desire stays, so does sex. What goes is the need for porn, and with it the feeling that you’re missing out.") : p);
    const a = r8(t);
    if (Array.isArray(a)) return fix(a);
    if (typeof a === "string") return fix(a.split(/\n{2,}/)).join("\n\n");
    return a;
  };
}
const R9_MERGE = { notbad: ["safer", "onlywhen"], awful: ["withdrawal", "willpower"] };
const r9Old = (id) => asParas(addKey() === "nicotine" && B7.texts[id] || (window.Decide && Decide.ans(id) || (ob(id) || {}).core || []));
const r9Has = (L, re) => L.find((p) => re.test(p)) || null;
const R9_NEW = { notbadNic0: "You said it is not that bad, and you don’t do it that much. Such a belief makes quitting feel like it can wait.", notbad0: "You said it’s not that bad, and you don’t do it that much. There’s almost always a reason it doesn’t count: a lighter kind, a smaller amount, someone who has it worse.", notbad4: "Sometimes it really is less harmful. But less harmful and less hooked are two different things. If it really is that small, a month without it should be easy. Would it be, or would you start bargaining?", awfulNic0: "You said quitting will feel awful, and you don’t have the willpower. Such a belief turns quitting into a fight you have to win every day.", awful0: "You said quitting will feel awful, and you don’t have the willpower. Both halves are smaller than they look.", awfulWill: "And willpower? You only need it to not do something you still want to do. Nobody needs willpower to skip a food they don’t like.", awfulEnd: "So the job isn’t to grow more willpower or grit your teeth through a bad week. It’s to stop seeing it as a loss. Then there’s nothing left to fight, just a few odd, empty days that peak early and then fade. Annoying, not hell." };
(() => {
  const all = Object.keys(ADD);
  ["safer", "onlywhen", "withdrawal", "willpower"].forEach((id) => {
    const o = OB.find((x) => x.id === id);
    if (o) o.hide = all.slice();
  });
  const mk = (id, says, extra) => {
    if (OB.some((x) => x.id === id)) return;
    const o = Object.assign({ id, says, hide: [], lines: {}, fact: null }, extra);
    Object.defineProperty(o, "core", { get: () => r9Merged2(id), configurable: true, enumerable: true });
    OB.push(o);
  };
  mk("notbad", "It is not that bad. I don’t do it that much.", { test: "Go one month without it. Each time you notice you want it, make a mark. Count the marks at the end.", punch: "Nobody counts things that don’t pull at them." });
  mk("awful", "Quitting will feel awful, and I don’t have the willpower.", { test: "Next time an urge hits today, set a timer and watch it without acting. Write down how long until it eases.", punch: "Willpower is for things you still want." });
  V3.no.notbad = "You don't believe that it's not that bad, or that a little doesn't count, and you're absolutely right.\n\nNobody keeps count of things that don't pull at them.";
  V3.no.awful = "You don't believe that quitting will feel awful, or that it takes more willpower than you have, and you're absolutely right.\n\nThe physical side is mild, and with no wish to use it, there is nothing to fight.";
  W8.personality = "I have an addictive personality.";
  const p = OB.find((x) => x.id === "personality");
  if (p) p.says = W8.personality;
  V3.ogroups = V3.ogroups.map((g) => Object.assign({}, g, { ids: g.ids.reduce((L, id) => {
    const m = Object.keys(R9_MERGE).find((k) => R9_MERGE[k].includes(id));
    if (!m) L.push(id);
    else if (!L.includes(m)) L.push(m);
    return L;
  }, []) }));
  [S, SAVED].forEach((o) => {
    if (!o || !o.orate) return;
    Object.keys(R9_MERGE).forEach((m) => {
      if (o.orate[m]) return;
      const n = Math.max(0, ...R9_MERGE[m].map((id) => o.orate[id] || 0));
      if (n) o.orate[m] = n;
    });
  });
  syncRates2();
})();
(() => {
  const only = (a) => Object.keys(ADD).filter((k) => k !== a);
  const add = (c) => {
    if (!CARDS.some((x) => x.id === c.id)) CARDS.push(Object.assign({ group: "body", core: [], test: null, punch: "", fact: {}, lines: {}, punchHidden: "" }, c));
  };
  add({ id: "quiet", y: "quiet my head", rword: "quiet my head", hide: only("gaming"), coreBy: { gaming: ["When your head is buzzing, a game gives it one clear thing to do. The noise drops, and for a while that feels like rest. That part is real.", "But the quiet only lasts while you play. The thoughts you were avoiding are still waiting when you log off, often louder, and now it’s late.", "Studies of gamers find the same thing: playing to get away from your own head is one of the clearest signs that gaming has become a problem. The relief is real. So is the trap.", "A game doesn’t quiet your head. It drowns it out. And a head that only goes quiet when it’s drowned out never learns to settle by itself.", "Other things settle it too: a walk, a shower, a workout, writing down what’s spinning. The first weeks without games can feel louder. That passes, and a head that gets to settle on its own gets better at it."] } });
  add({ id: "brainoff", y: "switch my brain off after a long day", rword: "switch my brain off", hide: only("phone"), coreBy: { phone: ["After a long day, you want your brain off. That need is real, and scrolling seems made for it: no choices, no effort, one more video.", "But scrolling doesn’t switch your brain off. It keeps feeding it: a new face, a new headline, a new jolt every few seconds. It’s busy, just not with your own thoughts.", "That’s why an hour of it rarely leaves you rested. You put the phone down tired, a bit wired, and later than you planned.", "Real off-time is quieter than you think: the sofa with music, a walk without headphones, a shower, cooking. The first evenings feel empty. That’s your brain winding down, which is the rest you were after.", "You’ve earned a moment to yourself after a long day. Make it one that leaves you lighter, not one that eats the evening."] } });
  LABEL7.quiet = { gaming: "Gaming quiets my head" };
  LABEL7.brainoff = { phone: "Scrolling turns my brain off after a long day" };
})();
{
  let r9Tight2 = function() {
    const bt = document.querySelector("#app .r9-next");
    if (!bt) return;
    bt.classList.remove("r9-tight");
    const se = document.scrollingElement, over = se.scrollHeight - innerHeight;
    if (over > 0 && over < bt.offsetHeight) bt.classList.add("r9-tight");
  };
  var r9Tight = r9Tight2;
  const am = Anim2.map;
  Anim2.map = function(ctx, E) {
    const r = am.apply(this, arguments);
    try {
      const m = E && E.map;
      if (!m || !m.isConnected) return r;
      const host = m.parentNode;
      host.querySelectorAll(".r9-next").forEach((e) => e.remove());
      const rows = [...host.querySelectorAll(".w-list .mrow")];
      const t = rows.find((x) => !x.classList.contains("soon") && !x.classList.contains("tdone"));
      if (!t) return r;
      const anyDone = rows.some((x) => x.classList.contains("tdone"));
      const name = (t.querySelector("b") || {}).textContent || "", line = ((t.querySelector(".mline") || {}).textContent || "").trim();
      const bt = $("button", "r9-next");
      bt.type = "button";
      bt.setAttribute("data-testid", "next-step");
      const tx = $("span", "r9-ntx");
      tx.append($("small", "r9-nk", anyDone ? "Your next step" : "Start here"), $("b", "", name), $("span", "r9-nl", (line ? line + " · " : "") + "+40 XP"));
      bt.append(tx, $("span", "r9-go", "Go"));
      bt.setAttribute("aria-label", (anyDone ? "Your next step: " : "Start here: ") + name);
      // The hero walks to the step on the map first, then it opens; the plain list ("All places") opens it at once.
      bt.onclick = () => {
        const isl = m.classList.contains("mz-all") ? null : m.querySelector(".mz5");
        if (!(isl && isl.__mzGo && isl.__mzGo(t.dataset.tool || ""))) t.click();
      };
      m.after(bt);
      r9Tight2();
    } catch (err) {
      console.error("r9 next step", err);
    }
    return r;
  };
  addEventListener("resize", r9Tight2);
}
const T11 = [{ id: "no", n: "0", w: "not yet", f: 0 }, { id: "once", n: "1", w: "time", f: 1 }, { id: "2-5", n: "2–5", w: "times", f: 2 }, { id: "5-10", n: "5–10", w: "times", f: 3 }, { id: "10+", n: "10+", w: "times", f: 4 }];
SCR.tried.render = function(b) {
  b.append(lookBack2());
  b.append($("p", "kick", "Your timeline"), $("h2", "", "Have you tried to stop before?"), $("p", "lead", "No right answer. If you have not tried yet, we skip the timeline and the tries."));
  const w = $("div", "t11");
  T11.forEach((o) => {
    const btn = $("button");
    btn.type = "button";
    btn.setAttribute("aria-label", (R5_TRIED.find((r) => r.id === o.id) || {}).label || o.n);
    btn.setAttribute("aria-pressed", String(S.tried === o.id));
    btn.innerHTML = t11Flags2(o.f);
    btn.append($("b", "", o.n), $("small", "", o.w));
    btn.addEventListener("click", () => {
      S.tried = o.id;
      save2();
      draw2();
    });
    w.append(btn);
  });
  b.append(w);
};
(() => {
  const app2 = document.getElementById("app");
  if (!app2) return;
  const STEPS = ["fit1", "fit2", "fit3", "fit4", "fit5", "fit6"];
  const over = (scr) => {
    const end = scr.querySelector(":scope > .foot") || scr;
    return end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight;
  };
  let busy = false;
  const fit = () => {
    if (busy) return;
    busy = true;
    try {
      app2.classList.remove(...STEPS);
      const list = app2.querySelector(".scr > .rlist");
      if (!list || innerWidth >= 720 || Math.abs(app2.getBoundingClientRect().width - document.documentElement.clientWidth) > 2) return;
      for (const s of STEPS) {
        if (over(list.parentElement) <= 0) break;
        app2.classList.add(s);
      }
    } finally {
      busy = false;
    }
  };
  new MutationObserver(fit).observe(app2, { childList: true, subtree: true });
  addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
