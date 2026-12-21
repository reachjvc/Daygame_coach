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
      if (o.fog) {
        s += `<mask id="mz5-s${o.u}${id}" maskUnits="userSpaceOnUse" ${box}>${sil}</mask><rect class="mz5-fog" ${box} fill="#3c4472" opacity="0" mask="url(#mz5-s${o.u}${id})"/>`;
      }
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
  // every step of every island has its own sign (his note, 21 Dec: "On each island, i also need to see each spot")
  Object.assign(ICON, {
    ifthen: '<path d="M20 35V21M20 21L10 9M20 21l10-12"/><path d="M6 11l4-3 2 5M34 11l-4-3-2 5" stroke="' + AC + '"/>',
    weight: '<path d="M20 6v26M11 33h18M8 13h24"/><path d="M8 13l-4 9h8zM32 13l-4 9h8z" stroke="' + AC + '"/>',
    symptoms: '<path d="M4 22h7l3-8 5 16 4-12 3 4h10" stroke="' + AC + '"/>',
    date: '<rect x="7" y="9" width="26" height="24" rx="3"/><path d="M7 16h26M14 5v7M26 5v7"/><circle cx="20" cy="25" r="3" stroke="' + AC + '"/>',
    day1: '<path d="M5 30h30"/><path d="M12 30a8 8 0 0 1 16 0" stroke="' + AC + '"/><path d="M20 9v5M10 14l3 3M30 14l-3 3"/>',
    sos: '<path d="M23 4L10 22h9l-2 14 13-19h-9z" stroke="' + AC + '"/>',
    lesson: '<path d="M6 9c5-2 10-2 14 1 4-3 9-3 14-1v23c-5-2-10-2-14 1-4-3-9-3-14-1z"/><path d="M20 10v23" stroke="' + AC + '"/>',
    checkin: '<circle cx="20" cy="20" r="14"/><path d="M13 20l5 5 9-10" stroke="' + AC + '"/>',
    record: '<path d="M6 33h28"/><path d="M10 33V24M17 33V18M24 33V13M31 33V7" stroke="' + AC + '"/>',
    slip: '<path d="M30 13a11 11 0 1 0 3 9"/><path d="M31 5v8h-8" stroke="' + AC + '"/>',
  });
  const FLAG = '<path d="M12 35V5"/><path d="M12 7h17l-4 5 4 5H12" stroke="' + AC + '"/>';
  const icon = (id) => '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[id] || FLAG) + "</svg>";
  // ---- One island per place (his note, 21 Dec: "we could make a cool animation where now the first island goes in the
  // background, and he moves onto the next one, with the same 'plan it further on' being a visible tease. On each island,
  // i also need to see each spot").
  // Island 0 is the start camp (the first two steps). Every place's other steps then get an island of their own, with a
  // stone for each step. The island he is on stands big in front, the one before it small and misty behind, the one
  // after it far off ("Further on"). When the last step of his island is done, a bridge builds to the next one, he
  // crosses it, the old island sinks into the background and the new one comes forward.
  // The names on the islands are short (his note, 21 Dec: the world was too small for the full names); the tool keeps its full
  // name inside. Steps that are not built yet have no id, so they go by their name.
  const SHORT = { beliefs: "Beliefs", past: "Your story", how: "How people quit", ifthen: "If-then plan", weight: "Decision weight", symptoms: "What you'll feel", date: "Decide & date", day1: "Start day 1", sos: "Craving now", lesson: "Lesson", checkin: "Check-in", record: "Your record", slip: "Had a slip?", besides: "Other help", "Talk to a coach": "Coach" };
  const isleName = (t) => SHORT[t.id] || SHORT[t.name] || t.name;
  const IW = 250; // every island is drawn this wide around (0,0), then moved and scaled into its place
  const OUT = [104, -10], IN = [-104, -4]; // where a bridge leaves an island (right rim) and where one arrives (left rim)
  // two rows: a step nearer the front (y > 0) has its name below it, one further back (y < 0) above it
  const SPOTS = { 1: [[8, 0]], 2: [[-52, 12], [48, -10]], 3: [[-72, 14], [0, -20], [70, 12]], 4: [[-92, 16], [-34, -20], [30, 18], [90, -14]], 5: [[-100, 14], [-52, -20], [0, 18], [52, -18], [100, 12]] };
  const CAMP_SPOTS = [[-64, 22], [46, -8]];
  function islesOf(c) {
    const list = [{ name: c.groups[0].name, tools: c.start, camp: true }];
    c.groups.forEach((g) => {
      const rest = g.tools.filter((t) => !c.start.includes(t));
      if (rest.length) list.push({ name: g.name, tools: rest.slice(0, 5) });
    });
    return list;
  }
  const spotsOf = (I) => (I.camp ? CAMP_SPOTS : SPOTS[I.tools.length] || SPOTS[5]);
  const looseRope = (x, y) => `<path class="mz5-loose" d="M${f(x - 7)} ${f(y - 13)}c10 -6 18 -2 26 -14s10 -20 22 -26" stroke="#8a6a4a" stroke-width="1.3" fill="none" stroke-dasharray="3 3" opacity=".8"/><path d="M${f(x + 7)} ${f(y - 13)}c8 -3 14 -10 18 -20" stroke="#8a6a4a" stroke-width="1.2" fill="none" opacity=".7"/>`;
  // The start camp: tent, fire, a lantern by each step that lights when the step is done.
  function campArt(u, c, out) {
    const FIRE = [-2, 4];
    const warmA = (x, y) => clamp(1 - Math.hypot(x - FIRE[0], (y - FIRE[1]) * 1.6) / 150, 0, 1);
    const sideA = (x) => x < FIRE[0] ? 1 : -1;
    const tr = (fn, x, y, k) => [y, y, fn(x, y, k, warmA(x, y - 20 * k), sideA(x))];
    const props = [tr(pine, -96, -20, 1.05), tr(pine, -18, -40, 1.25), tr(pine, 8, -44, 0.9), tr(roundTree, 72, -36, 0.9), [-16, -16, tent(-52, -14, 1)], [FIRE[1], FIRE[1], fireBase(FIRE[0], FIRE[1], 1)], [30, 30, rock(20, 30, 1, 0.9)], [8, 8, rock(-110, 8, 0.8, 1.2)], [OUT[1], OUT[1] + 0.1, posts(OUT[0], OUT[1], 1)]];
    const main1 = c.stage === 1 ? c.start.find((t) => t.live && !t.done) : null;
    const lans = c.start.map((t, i) => {
      const p = CAMP_SPOTS[i] || CAMP_SPOTS[0], side = i ? 1 : -1;
      props.push([p[1], p[1], plinth(p[0], p[1], 1.1, t === main1)]);
      return { t, x: p[0] + side * 20, y: p[1] - 6, side };
    });
    lans.forEach((L) => props.push([L.y, L.y, lanternPost(L.x, L.y, L.side, 1)]));
    if (!out) props.push([OUT[1], OUT[1] + 0.2, looseRope(OUT[0], OUT[1])]);
    const lit = lans.filter((L) => L.t.done).map((L) => [L.x + L.side * 9, L.y - 21.6]);
    const lights = [[FIRE[0], FIRE[1] - 8, 118, ""]].concat(lit.map((q) => [q[0], q[1], 56, ""]));
    const emit = fireTop(FIRE[0], FIRE[1], 1, rng(3)) + lit.map((q) => lanternLit(q[0], q[1], 1)).join("") + `<g class="mz5-flies">` + Array.from({ length: 10 }, (_, i) => {
      const r2 = rng(50 + i);
      return `<circle class="mz5-ff" cx="${f(-100 + r2() * 200)}" cy="${f(-60 + r2() * 80)}" r="1.3" fill="#d9ff9e" style="animation-delay:${f(-r2() * 6)}s;animation-duration:${f(4 + r2() * 4)}s"/>`;
    }).join("") + `</g>`;
    return island("i0", 0, 0, IW, 5, props, { u, lights, emit, fog: true });
  }
  // Any other island: trees on the back rim, a stone and a lantern for each step, a fire basket by the next step.
  function isleArt(u, I, idx, next, out) {
    const R = rng(40 + idx * 13), spots = spotsOf(I);
    const props = [];
    [[-96, -22], [-52, -40], [-4, -46], [42, -42], [94, -24]].filter((q) => spots.every((s) => Math.hypot(s[0] - q[0], (s[1] - q[1]) * 2) > 52)).forEach((q, i) => {
      const k = 0.72 + R() * 0.34, side = q[0] < 0 ? 1 : -1;
      props.push([q[1], q[1], (i + idx) % 3 === 1 ? roundTree(q[0], q[1], k, 0, side) : pine(q[0], q[1], k, 0, side)]);
    });
    props.push([16, 16, rock(-100 + R() * 8, 16, 0.9, 1)], [22, 22, rock(90 - R() * 8, 22, 0.7, 0.8)]);
    props.push([IN[1], IN[1] + 0.1, posts(IN[0], IN[1], 1)]);
    props.push([OUT[1], OUT[1] + 0.1, posts(OUT[0], OUT[1], 1)]);
    if (!out) props.push([OUT[1], OUT[1] + 0.2, looseRope(OUT[0], OUT[1])]);
    const lights = [];
    let emit = "";
    I.tools.forEach((t, i) => {
      const p = spots[i], side = p[0] < 0 ? -1 : 1, L = { x: p[0] + side * 20, y: p[1] - 6 };
      props.push([p[1], p[1], plinth(p[0], p[1], 1.1, t === next)]);
      props.push([L.y, L.y, lanternPost(L.x, L.y, side, 1)]);
      if (t.done) {
        const q = [L.x + side * 9, L.y - 21.6];
        lights.push([q[0], q[1], 56, ""]);
        emit += lanternLit(q[0], q[1], 1);
      }
    });
    const ni = I.tools.indexOf(next);
    if (ni >= 0) {
      const p = spots[ni], b = [p[0] + (p[0] < 0 ? 26 : -26), p[1] - 10];
      props.push([b[1], b[1], basket(b[0], b[1], 1)]);
      lights.push([b[0], b[1] - 16, 118, ""]);
      emit += `<g><circle cx="${f(b[0])}" cy="${f(b[1] - 18)}" r="30" fill="url(#mz5-bloom)"/>${flame(b[0], b[1] - 13, 0.8, "mz5-f2")}</g>`;
    }
    return island("i" + idx, 0, 0, IW, 23 + idx * 7, props, { u, lights, emit, fog: true });
  }
  // A rope bridge from a to b (screen-world points), narrowing with the islands' sizes sa and sb. Returns its drawing and
  // the points he walks on.
  function bridgeArt(a, b, sa, sb) {
    const sm = (sa + sb) / 2, m = [(a[0] + b[0]) / 2 + 30 * sm, (a[1] + b[1]) / 2 + 18 * sm];
    const bez = (t) => [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * m[0] + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * m[1] + t * t * b[1]];
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const p = bez(i / 20);
      pts.push([p[0], p[1], lerp(sa, sb, i / 20)]);
    }
    const nrm = (t) => {
      const p = bez(Math.max(0, t - 0.01)), q = bez(Math.min(1, t + 0.01)), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1;
      return [-dy / L, dx / L];
    };
    const hw = (t) => 13 * lerp(sa, sb, t), rh = (t) => 19 * lerp(sa, sb, t);
    const edge = (t, side, up) => {
      const p = bez(t), n2 = nrm(t);
      return [p[0] + n2[0] * hw(t) * side, p[1] + n2[1] * hw(t) * side - (up ? rh(t) : 0)];
    };
    const rail = (side) => smooth(pts.map((_, i) => edge(i / 20, side, true)), false);
    let planks = "";
    for (let i = 0, n = 22; i < n; i++) {
      const t0 = (i + 0.12) / n, t1 = (i + 0.82) / n, q = [edge(t0, -1), edge(t0, 1), edge(t1, 1), edge(t1, -1)];
      planks += `<g class="mz5-plank" style="--i:${i}"><path d="M${q.map((p) => f(p[0]) + " " + f(p[1])).join("L")}Z" fill="${i % 3 ? "#4a3220" : "#3d2a1b"}" stroke="#1a110b" stroke-width=".7" stroke-linejoin="round"/>` + (i % 2 === 0 ? [-1, 1].map((sd) => {
        const lo = edge(t0, sd), hi = edge(t0, sd, true);
        return `<path d="M${f(lo[0])} ${f(lo[1])}L${f(hi[0])} ${f(hi[1])}" stroke="#6b5440" stroke-width=".8" opacity=".8"/>`;
      }).join("") : "") + `</g>`;
    }
    const shadowPath = smooth(pts.map((p) => [p[0] + 3 * p[2], p[1] + 9 * p[2]]), false);
    const lan = [0.25, 0.5, 0.75].map((t) => ({ p: edge(t, 1, true), k: lerp(sa, sb, t) }));
    const lanArt = lan.map((L) => `<path d="M${f(L.p[0])} ${f(L.p[1])}v${f(4 * L.k)}" stroke="#1d1510" stroke-width=".7"/><path d="M${f(L.p[0] - 2.6 * L.k)} ${f(L.p[1] + 4 * L.k)}h${f(5.2 * L.k)}l${f(-0.8 * L.k)} ${f(6.4 * L.k)}h${f(-3.6 * L.k)}z" fill="#211913" stroke="#4d3a26" stroke-width=".6"/>`).join("");
    const lanLit = lan.map((L) => `<g class="mz5-lit"><circle cx="${f(L.p[0])}" cy="${f(L.p[1] + 9 * L.k)}" r="${f(46 * L.k)}" fill="url(#mz5-warm)"/>${lanternLit(L.p[0], L.p[1] + 7.2 * L.k, 0.62 * L.k)}</g>`).join("");
    const torch = (x, y, k, side) => torchPost(x + side * 12 * k, y + 2 * k, k) + `<g class="mz5-lit"><circle cx="${f(x + side * 12 * k)}" cy="${f(y - 26 * k)}" r="${f(18 * k)}" fill="url(#mz5-bloom)"/>${flame(x + side * 12 * k, y - 22 * k, 0.42 * k, "mz5-f2")}</g>`;
    const svg = `<path d="${shadowPath}" stroke="#000" stroke-width="${f(12 * sm)}" fill="none" opacity=".35" stroke-linecap="round"/><path class="mz5-rope" d="${rail(-1)}" stroke="#5c4632" stroke-width="1.7" fill="none" pathLength="1"/>${planks}<path class="mz5-rope" d="${rail(1)}" stroke="#8a6a4a" stroke-width="1.9" fill="none" pathLength="1"/><g class="mz5-lans">${lanArt}</g>${lanLit}${torch(a[0], a[1], sa, -1)}${torch(b[0], b[1], sb, 1)}`;
    return { svg, pts };
  }
  function render(host, c) {
    host.innerHTML = "";
    const u = ++uid;
    const W = host.clientWidth || 358, H = host.clientHeight || 520;
    // a short map (a small phone) gets shorter names, so the steps' names do not cover each other
    const root = el("div", "mz5" + (c.RM ? " mz5-rm" : "") + (H < 420 ? " mz5-tight" : ""));
    host.append(root);
    const Fw = 480, Fh = clamp(Fw * (H / W), 470, 860);
    const isles = islesOf(c);
    const ni = c.next ? isles.findIndex((I) => I.tools.includes(c.next)) : -1;
    // the island he is on: the camp until its two steps are done, then the one with the next step
    const K = c.stage === 1 ? 0 : ni > 0 ? ni : isles.length - 1;
    const seen = c.seenIsle == null ? K : c.seenIsle;
    // The move to a new island plays once: the first time the map shows that island.
    const rev = !!c.reveal && !c.RM && K >= 1 && K > seen;
    if (c.markIsle && K > seen) c.markIsle(K);
    const fromCamp = rev && K === 1;
    // Where the islands stand: in front, behind, far off; "gone" and "come" are where they fade out to and in from.
    // The one in front is bigger on a tall map, so up to five steps have room.
    const FS = clamp(Fh / 560, 0.95, 1.45);
    const SLOT = {
      front: { x: Fw * 0.47, y: Fh - 175 * FS, s: FS, fog: 0, op: 1 },
      back: { x: Fw * 0.21, y: Math.max(130, Fh * 0.27), s: 0.5, fog: 0.45, op: 1 },
      far: { x: Fw * 0.79, y: Math.max(100, Fh * 0.19), s: 0.42, fog: 0.62, op: 1 },
      gone: { x: Fw * 0.04, y: Fh * 0.08, s: 0.28, fog: 0.85, op: 0 },
      come: { x: Fw * 0.98, y: Fh * 0.02, s: 0.28, fog: 0.85, op: 0 },
    };
    const slotsAt = (k) => {
      const m = {};
      if (k === 0 && c.stage === 1) m[0] = SLOT.front;
      else {
        if (k - 1 >= 0) m[k - 1] = SLOT.back;
        m[k] = SLOT.front;
        if (k + 1 < isles.length) m[k + 1] = SLOT.far;
      }
      return m;
    };
    // the islands drawn: before the move, during it and after it
    const startSlots = rev ? Object.assign({}, fromCamp ? { 0: SLOT.front, 1: Object.assign({}, SLOT.far, { op: 0 }) } : slotsAt(K - 1)) : slotsAt(K);
    const endSlots = slotsAt(K);
    if (rev) {
      if (K - 2 >= 0) endSlots[K - 2] = SLOT.gone;
      if (K + 1 < isles.length) startSlots[K + 1] = SLOT.come;
    }
    const shown = [...new Set(Object.keys(startSlots).concat(Object.keys(endSlots)).map(Number))].sort((a, b) => a - b);
    const pos = {};
    shown.forEach((i) => {
      pos[i] = Object.assign({}, startSlots[i] || endSlots[i]);
    });
    const T = (i, p) => [pos[i].x + p[0] * pos[i].s, pos[i].y + p[1] * pos[i].s];
    // Bridges stand between islands next to each other; the one to the new island is built during the move.
    const bridges = shown.filter((i) => shown.includes(i + 1) && i + 1 <= K).map((i) => ({ a: i, built: !(rev && i === K - 1) }));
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
    // in stage 1 a hint of mist and drifting rocks where the next island will be
    if (c.stage === 1) {
      const bx = SLOT.front.x + OUT[0], by = SLOT.front.y + OUT[1];
      const st = [[bx + 34, by - 52, 7, 0.9], [bx + 58, by - 98, 5.5, 0.6], [bx + 70, by - 140, 4.2, 0.35]];
      ws += `<ellipse class="mz5-hintmist" cx="${f(bx + 74)}" cy="${f(by - 176)}" rx="70" ry="34" fill="url(#mz5-mist)"/>`;
      st.forEach((b, i) => {
        ws += `<g class="mz5-bit" style="animation-delay:${i * 0.9}s;opacity:${b[3]}"><path d="M${f(b[0] - b[2] * 1.4)} ${f(b[1])}q${f(b[2] * 1.4)} ${f(-b[2] * 0.6)} ${f(b[2] * 2.8)} 0l${f(-b[2] * 0.6)} ${f(b[2] * 1.3)}h${f(-b[2] * 1.6)}z" fill="#1a1520"/><ellipse cx="${f(b[0])}" cy="${f(b[1] - 1)}" rx="${f(b[2] * 1.3)}" ry="${f(b[2] * 0.45)}" fill="#232a1c"/></g>`;
      });
    }
    shown.forEach((i) => {
      const I = isles[i], out = i < K || (rev && i === K - 1);
      ws += `<g class="mz5-isle" data-isle="${i}">` + (I.camp ? campArt(u, c, out) : isleArt(u, I, i, c.next, out)) + `</g>`;
    });
    ws += bridges.map((b) => `<g class="mz5-br${b.built ? " mz5-built" : ""}" data-a="${b.a}"></g>`).join("");
    ws += "</svg>";
    world.innerHTML = ws;
    const isleG = {};
    world.querySelectorAll(".mz5-isle").forEach((g) => {
      isleG[g.dataset.isle] = { g, fog: g.querySelector(".mz5-fog") };
    });
    bridges.forEach((b) => {
      b.g = world.querySelector(`.mz5-br[data-a="${b.a}"]`);
    });
    const bridgeNow = (b) => bridgeArt(T(b.a, OUT), T(b.a + 1, IN), pos[b.a].s, pos[b.a + 1].s);
    const drawBridges = () => bridges.forEach((b) => {
      const r = bridgeNow(b);
      b.pts = r.pts;
      b.g.innerHTML = r.svg;
      b.g.style.opacity = f(Math.min(pos[b.a].op, pos[b.a + 1].op));
    });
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
    // ---- the steps: a button on each step of the island he is on and of the one behind it
    const stops = [];
    const mainT = c.stage === 1 ? c.start.find((t) => t.live && !t.done) : c.next;
    const anyDone = c.tools.some((t) => t.done);
    const addStop = (t, isle, wp) => {
      const main = t === mainT, b = el("button", "mz5-stop" + (main ? " mz5-main" : "") + (t.done ? " mz5-done" : "") + (t.live ? "" : " mz5-soon"));
      b.type = "button";
      b.dataset.tool = t.id;
      b.dataset.isle = String(isle);
      b.dataset.testid = "mz-stop";
      const badge = el("span", "mz5-badge");
      badge.innerHTML = icon(t.id);
      if (t.done) badge.append(el("i", "mz5-tick", "✓"));
      const pill = el("span", "mz5-pill");
      const tag = main ? c.stage === 2 || anyDone ? "Next" : "Start here" : "";
      if (tag) pill.append(el("em", "", tag));
      pill.append(el("b", "", isleName(t)));
      // no XP on the islands (his note, 21 Dec); a finished step shows its tick, only "Soon" still needs a word
      if (!t.live) pill.append(el("small", "", "Soon"));
      b.append(badge, pill);
      b.setAttribute("aria-label", (tag ? tag + ": " : "") + t.name + (t.done ? ", done" : !t.live ? ", soon" : ""));
      if (t.live) b.onclick = () => go3(s, () => c.open(t));
      else b.disabled = true;
      const s = { t, isle, wp, b, badge, pill, side: "below" };
      ov.append(b);
      stops.push(s);
      return s;
    };
    const withStops = c.stage === 1 ? [0] : shown.filter((i) => i === K || i === K - 1);
    withStops.forEach((i) => {
      const sp = spotsOf(isles[i]);
      isles[i].tools.forEach((t, n) => addStop(t, i, sp[n] || sp[0]));
    });
    // the steps of the island in front show their names; the island behind shows only its stones
    const paintStops = (k) => stops.forEach((s) => {
      const back = c.stage === 2 && s.isle !== k;
      s.b.classList.toggle("mz5-back", back);
      s.b.classList.toggle("mz5-small", c.stage === 2 && !back && s.t !== mainT);
    });
    paintStops(rev ? K - 1 : K);
    // ---- the places' names
    const nameEls = [];
    const addName = (i, cls, small) => {
      const n = el("div", "mz5-place" + (cls ? " " + cls : ""));
      if (small) n.append(el("b", "", isles[i].name), el("small", "", small));
      else n.textContent = isles[i].name;
      ov.append(n);
      nameEls.push({ n, i, cls });
      return n;
    };
    const paintNames = (k) => {
      nameEls.forEach((q) => q.n.remove());
      nameEls.length = 0;
      if (c.stage === 1) return;
      // the island behind keeps its name only when it is another place (the camp and the rest of its place share one)
      if (k - 1 >= 0 && isles[k - 1].name !== isles[k].name) addName(k - 1, "mz5-bname");
      addName(k, "");
      // the tease names the next place only (the rest of the start place is not another place)
      const nx = isles.findIndex((I, i) => i > k && I.name !== isles[k].name);
      if (nx === k + 1) addName(k + 1, "mz5-farname", "Further on");
    };
    paintNames(rev ? K - 1 : K);
    const nameAt = (q) => q.cls === "mz5-farname" ? [T(q.i, [0, -IW * 0.34]), false] : [T(q.i, [-12, IW * (q.cls ? 0.5 : 0.45)]), true];
    // ---- the hero
    const hero = el("div", "mz5-hero");
    // The hero is a copy of the small hero kept hidden in the menu, with the same colour names (ids). His colours would
    // then come from that hidden copy, which some browsers do not paint: a dark outline only (his note, 21 Dec: "why is
    // the hero blacked out"). The copy gets names of its own.
    const own = "-mz" + u;
    hero.innerHTML = c.hero.replace(/ id="([^"]+)"/g, ` id="$1${own}"`).replace(/url\(#([^)]+)\)/g, `url(#$1${own})`);
    ov.append(hero);
    c.setHero(hero);
    const home = stops.find((s) => s.t === mainT) || stops.filter((s) => s.isle === K).slice(-1)[0] || stops[0];
    // Where he comes back from: the step just finished.
    const fromStop = c.from ? stops.find((s) => s.t.id === c.from) || null : null;
    // Before the move he stands on the old island: at the step just finished, or its last step.
    const at0 = rev ? fromStop && fromStop.isle === K - 1 ? fromStop : stops.filter((s) => s.isle === K - 1).slice(-1)[0] || home : fromStop || home;
    let heroIsle = at0 ? at0.isle : K;
    let heroAt = { wx: 0, wy: 0, ox: 36, oy: 4, sc: 1 }, face = false;
    const standAt = (s) => {
      const p = T(s.isle, s.wp);
      heroIsle = s.isle;
      heroAt = { wx: p[0], wy: p[1], ox: 36, oy: 4, sc: pos[s.isle].s };
    };
    if (at0) standAt(at0);
    // ---- the camera: close on the camp in stage 1, the whole world after it
    const sz = (s) => Math.round(s * 1e3) / 1e3;
    const s1 = Math.min(W / 300, H / 300), s2 = Math.min(W / Fw, H / Fh);
    const cam1 = { s: s1 / FS, x: SLOT.front.x + 4 * FS, y: SLOT.front.y - (H * 0.6 - H / 2) / (s1 / FS) };
    const cam2 = { s: s2, x: Fw / 2, y: Fh / 2 };
    let cam = c.stage === 1 || fromCamp ? cam1 : cam2;
    const P = (wx, wy, k) => [W / 2 + (wx - k.x) * k.s, H / 2 + (wy - k.y) * k.s];
    const rectsOverlap = (a, b) => a.x + 3 < b.x + b.w && b.x + 3 < a.x + a.w && a.y + 3 < b.y + b.h && b.y + 3 < a.y + a.h;
    const CAND = (p, pw, ph) => ({ below: [p[0] - pw / 2, p[1] + 6], above: [p[0] - pw / 2, p[1] - 48 - ph], right: [p[0] + 26, p[1] - 20 - ph / 2], left: [p[0] - 26 - pw, p[1] - 20 - ph / 2] });
    const stopXY = (s, k) => {
      const p = T(s.isle, s.wp);
      return P(p[0], p[1], k);
    };
    // Each name goes on the side of its step where it covers the least.
    function placeLabels(k) {
      const taken = [];
      const rb = root.getBoundingClientRect();
      const fixed = [c.stage === 1 ? title : null, host.parentNode && host.parentNode.querySelector(".mz-allbtn")].filter(Boolean).map((e) => e.getBoundingClientRect()).filter((q) => q.width);
      fixed.forEach((q) => taken.push({ x: q.left - rb.left, y: q.top - rb.top, w: q.width, h: q.height }));
      const hp = P(heroAt.wx, heroAt.wy, k);
      taken.push({ x: hp[0] + heroAt.ox - 18, y: hp[1] + heroAt.oy - 44, w: 36, h: 44 });
      stops.forEach((s) => {
        const p = stopXY(s, k);
        taken.push({ x: p[0] - 22, y: p[1] - 42, w: 44, h: 44 });
      });
      nameEls.forEach((q) => {
        const w = q.n.offsetWidth, h = q.n.offsetHeight, [wp, up] = nameAt(q), p = P(wp[0], wp[1], k);
        taken.push({ x: clamp(p[0] - w / 2, 4, W - w - 4), y: clamp(up ? p[1] : p[1] - h, 4, H - h - 4), w, h });
      });
      // the next step first, so it gets the best side
      stops.slice().sort((a, b) => (b.t === mainT) - (a.t === mainT)).forEach((s) => {
        if (s.b.classList.contains("mz5-back") || !s.pill.offsetWidth) return;
        const p = stopXY(s, k), pw = s.pill.offsetWidth || 120, ph = s.pill.offsetHeight || 40, cand = CAND(p, pw, ph);
        const order = s.isle === 0 || s.wp[1] >= 0 ? ["below", "above", "left", "right"] : ["above", "below", "left", "right"];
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
        taken.push({ x: clamp(cand[pick][0], 4, W - pw - 4), y: cand[pick][1], w: pw, h: ph });
      });
    }
    let bridgesDirty = true;
    function layout() {
      const k = cam;
      world.style.transform = `translate(${f(W / 2 - k.x * k.s)}px,${f(H / 2 - k.y * k.s)}px) scale(${sz(k.s)})`;
      shown.forEach((i) => {
        const q = pos[i], G = isleG[i];
        G.g.setAttribute("transform", `translate(${f(q.x)} ${f(q.y)}) scale(${sz(q.s)})`);
        G.g.style.opacity = f(q.op);
        if (G.fog) G.fog.setAttribute("opacity", f(q.fog));
      });
      if (bridgesDirty) {
        drawBridges();
        bridgesDirty = false;
      }
      stops.forEach((s) => {
        const p = stopXY(s, k), q = pos[s.isle];
        s.badge.style.left = f(p[0] - 22) + "px";
        s.badge.style.top = f(p[1] - 44) + "px";
        s.b.style.opacity = f(q.op);
        const pw = s.pill.offsetWidth || 120, ph = s.pill.offsetHeight || 40, cand = CAND(p, pw, ph)[s.side];
        s.pill.style.left = f(clamp(cand[0], 4, W - pw - 4)) + "px";
        s.pill.style.top = f(clamp(cand[1], 4, H - ph - 4)) + "px";
      });
      const hp = P(heroAt.wx, heroAt.wy, k), hs = clamp(k.s, 0.78, 1.15) * clamp(heroAt.sc, 0.45, 1);
      const os = Math.min(1, heroAt.sc);
      hero.style.left = f(hp[0] + heroAt.ox * os) + "px";
      hero.style.top = f(hp[1] + heroAt.oy * os) + "px";
      hero.style.setProperty("--hs", sz(hs));
      nameEls.forEach((q) => {
        if (!q.n.isConnected) return;
        const [wp, up] = nameAt(q), p = P(wp[0], wp[1], k), w = q.n.offsetWidth, h = q.n.offsetHeight;
        q.n.style.left = f(clamp(p[0] - w / 2, 4, W - w - 4)) + "px";
        q.n.style.top = f(clamp(up ? p[1] : p[1] - h, 4, H - h - 4)) + "px";
      });
      const nearShift = c.stage === 2 ? lerp(0, H * 0.05, clamp((cam1.s - cam.s) / Math.max(1e-3, cam1.s - cam2.s), 0, 1)) : 0;
      near.style.transform = `translateY(${f(nearShift)}px)`;
    }
    // ---- walking: along points [x, y, size], beside a step at the end
    let busy = false, queued = null;
    function walkPath(pts, endOff, done, speed) {
      const e = pts[pts.length - 1];
      if (c.RM) {
        heroAt = { wx: e[0], wy: e[1], ox: endOff[0], oy: endOff[1], sc: e[2] };
        layout();
        done();
        return;
      }
      hero.classList.add("mz5-go");
      const segs = [];
      let prev = [heroAt.wx, heroAt.wy, heroAt.sc], total = 0;
      for (const p of pts) {
        const d = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
        segs.push({ a: prev, b: p, d });
        total += d;
        prev = p;
      }
      const ms = Math.max(380, total * cam.s / (speed || 120) * 1e3), o0 = [heroAt.ox, heroAt.oy], t0 = performance.now();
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
        // He stands beside a step but walks on the path itself (over the bridge planks): he steps onto it at the start
        // and off it beside the next step at the end. On a short walk he just slides from one side spot to the other.
        const STEP = 24, gone = t * total;
        const ox = total < 2 * STEP ? lerp(o0[0], endOff[0], t) : o0[0] * (1 - clamp(gone / STEP, 0, 1)) + endOff[0] * (1 - clamp((total - gone) / STEP, 0, 1));
        heroAt = { wx: nx, wy: lerp(sg.a[1], sg.b[1], u2), ox, oy: lerp(o0[1], endOff[1], t), sc: lerp(sg.a[2], sg.b[2], u2) };
        layout();
        if (t < 1) requestAnimationFrame(step3);
        else {
          hero.classList.remove("mz5-go");
          done();
        }
      };
      requestAnimationFrame(step3);
    }
    // The way to a step: over the bridges between his island and the step's.
    function route(s) {
      const pts = [];
      const dir = s.isle > heroIsle ? 1 : -1;
      for (let i = heroIsle; i !== s.isle; i += dir) {
        const b = bridges.find((x) => x.a === (dir > 0 ? i : i - 1));
        if (!b || !b.pts) break;
        (dir > 0 ? b.pts : b.pts.slice().reverse()).forEach((p) => pts.push(p));
      }
      const e = T(s.isle, s.wp);
      pts.push([e[0], e[1], pos[s.isle].s]);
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
        heroIsle = s.isle;
        then();
      });
    }
    root.__mzGo = (id) => {
      const s = stops.find((x) => x.t.id === id && x.t.live);
      if (!s) return false;
      go3(s, () => c.open(s.t));
      return true;
    };
    root.classList.add(c.stage === 1 || fromCamp ? "mz5-s1" : "mz5-s2");
    // during the move the names are hidden, and the new island's steps wait until he is there
    if (rev) {
      root.classList.add("mz5-rev", "mz5-hold", "mz5-moving");
      stops.forEach((s) => s.b.classList.toggle("mz5-wait", s.isle === K));
    }
    placeLabels(cam);
    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => {
      if (!root.isConnected || busy) return;
      placeLabels(cam);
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
    // runs fn(t in 0..1) over ms, then then()
    const tween = (ms, fn, then) => {
      const t0 = performance.now();
      const tick = (now) => {
        if (!root.isConnected) return;
        const t = clamp((now - t0) / ms, 0, 1);
        fn(t);
        layout();
        if (t < 1) requestAnimationFrame(tick);
        else then();
      };
      requestAnimationFrame(tick);
    };
    const mix = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), t)), fog: lerp(a.fog, b.fog, t), op: lerp(a.op, b.op, t) });
    const settle = () => {
      root.classList.remove("mz5-moving");
      root.classList.add("mz5-settled");
      placeLabels(cam);
      layout();
    };
    if (fromStop && fromStop !== home && !rev) {
      busy = true;
      whenCalm(() => c.later(() => {
        if (!root.isConnected) return;
        walkPath(route(home), [36, 4], () => {
          heroIsle = home.isle;
          free();
        });
      }, c.RM ? 0 : 300));
    }
    if (rev) {
      busy = true;
      const nb = bridges.find((b) => b.a === K - 1);
      // 1 (from the camp only): the camera pulls back and the next island rises out of the clouds
      const pullBack = (then) => {
        if (!fromCamp) return then();
        root.classList.remove("mz5-s1");
        root.classList.add("mz5-s2");
        const RISE = Fh + 60 - SLOT.far.y;
        tween(1900, (t) => {
          const pc = ease(span(t * 1900, 200, 1300));
          cam = { s: Math.exp(lerp(Math.log(cam1.s), Math.log(cam2.s), pc)), x: lerp(cam1.x, cam2.x, pc), y: lerp(cam1.y, cam2.y, pc) };
          const r = span(t * 1900, 700, 1900);
          pos[1] = Object.assign({}, SLOT.far, { y: SLOT.far.y + RISE * (1 - easeBack(r)), op: span(t * 1900, 700, 1200) });
          bridgesDirty = true;
        }, then);
      };
      // 2: the bridge to the new island builds, plank by plank, and its lanterns light
      const build = (then) => {
        if (!nb) return then();
        bridgesDirty = true;
        layout();
        nb.g.classList.add("mz5-on");
        c.later(() => {
          nb.g.classList.add("mz5-built");
          then();
        }, 1100);
      };
      // 3: he walks to the bridge and over it
      const cross = (then) => {
        if (!nb || !nb.pts) return then();
        walkPath(nb.pts.slice(), [0, 0], () => {
          heroIsle = K;
          then();
        }, 170);
      };
      // 4: the old island sinks into the background and the new one comes forward; he rides with it
      const swap = (then) => {
        const a = {};
        shown.forEach((i) => {
          a[i] = Object.assign({}, pos[i]);
        });
        const lx = (heroAt.wx - pos[K].x) / pos[K].s, ly = (heroAt.wy - pos[K].y) / pos[K].s;
        tween(1400, (t) => {
          const e = ease(t);
          shown.forEach((i) => {
            pos[i] = mix(a[i], endSlots[i] || a[i], e);
          });
          const p = T(K, [lx, ly]);
          heroAt = { wx: p[0], wy: p[1], ox: 0, oy: 0, sc: pos[K].s };
          bridgesDirty = true;
          if (t >= 0.5) paintStops(K);
        }, then);
      };
      whenCalm(() => {
        root.classList.remove("mz5-hold");
        pullBack(() => build(() => cross(() => swap(() => {
          paintNames(K);
          stops.forEach((s) => s.b.classList.remove("mz5-wait"));
          root.classList.remove("mz5-moving");
          placeLabels(cam);
          layout();
          // 5: he steps off the bridge to the next step
          walkPath(route(home), [36, 4], () => {
            heroIsle = home.isle;
            root.classList.add("mz5-settled");
            free();
          });
        }))));
      });
    } else settle();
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
          render(host, Object.assign({}, c, { reveal: false, from: null, seenIsle: null, markIsle: null }));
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
    const groups = secs.map((s) => ({ name: s.querySelector("h3").textContent.replace(" (optional)", ""), tools: [...s.querySelectorAll(".mrow")].map((row) => ({ row, id: row.dataset.tool || "", name: row.querySelector("b").textContent, line: (row.querySelector(".mline") || {}).textContent || "", live: !row.classList.contains("soon"), done: row.classList.contains("tdone") && !row.classList.contains("tearly") })) }));
    if (!groups.length) return;
    const all = groups.reduce((a, g) => a.concat(g.tools), []);
    const start = groups[0].tools.filter((t) => t.live).slice(0, 2);
    if (!start.length) return;
    const stage = start.every((t) => t.done) ? 2 : 1;
    // The last island the map has shown him; each move to a new island plays once. (mzRev: the first move, before
    // there was more than one.)
    const seenIsle = api.st.mzIsle != null ? api.st.mzIsle : api.st.mzRev ? 1 : 0;
    const markIsle = (k) => {
      api.st.mzIsle = k;
      api.st.mzRev = true;
      api.keep();
    };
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
    const c = { groups, tools: all, start, stage, reveal: true, seenIsle, markIsle, from, next, nextPlace: (groups[1] || {}).name || "", hero: (mini3 && mini3.querySelector("svg") || {}).outerHTML || "", lvl: api.lvl(), RM, calm: api.calm, open: (t) => {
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
      const t = rows.find((x) => !x.classList.contains("soon") && (!x.classList.contains("tdone") || x.classList.contains("tearly")));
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
