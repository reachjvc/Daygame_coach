/* eslint-disable */
(function() {
  let counter = 0;
  const GY = 258;
  const hx = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const toHex = (c) => "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("");
  const mix = (a, b, t) => toHex(hx(a).map((v, i) => v + (hx(b)[i] - v) * t));
  const KEYS = [1, 4, 7, 9, 10];
  const PAL = { skyT: ["#03050c", "#060819", "#0c0d26", "#161a40", "#3a5a9a"], skyM: ["#0a1022", "#121433", "#241f48", "#4a3466", "#e08a6a"], skyH: ["#1a2340", "#2a2c52", "#4a3a6a", "#c0646a", "#ffd27a"], farT: ["#2c3854", "#363f64", "#484e7a", "#6e5c8a", "#c094a4"], farB: ["#182036", "#1f2540", "#2a2a4c", "#3a3058", "#7a5876"], snow: ["#8a9ab8", "#a0a8cc", "#bcb4dc", "#f0c8c8", "#fff0d8"], mid: ["#121828", "#171c31", "#1f2140", "#2a2448", "#55395a"], midL: ["#1b2338", "#222844", "#2c2d52", "#3e3260", "#7a5068"], near: ["#0c1019", "#0f121e", "#141526", "#18172a", "#2e2132"], forB: ["#101624", "#131828", "#191a30", "#201c36", "#3a2a3c"], forF: ["#080b12", "#0a0d15", "#0d0e19", "#100f1b", "#1c1520"], fog: ["#3a4866", "#4a5078", "#6a5a88", "#a07890", "#ffc8a0"], rim: ["#6a7ca8", "#7884b4", "#8c86c0", "#d89aa8", "#ffd9a0"] };
  function pal(L) {
    let i = 0;
    while (i < KEYS.length - 2 && L > KEYS[i + 1]) i++;
    const t = Math.max(0, Math.min(1, (L - KEYS[i]) / (KEYS[i + 1] - KEYS[i])));
    const o = {};
    for (const k in PAL) o[k] = mix(PAL[k][i], PAL[k][i + 1], t);
    return o;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  const f1 = (n) => Math.round(n * 10) / 10;
  const P = (pts) => pts.map((p, i) => (i ? "L" : "M") + f1(p[0]) + " " + f1(p[1])).join("") + "z";
  function sky(L, c, u) {
    let s = '<rect width="390" height="284" fill="url(#w2sky' + u + ')"/>';
    const R = rng(7), n = [70, 70, 70, 70, 70, 70, 60, 44, 24, 6][L - 1];
    let st = "";
    for (let i = 0; i < 70; i++) {
      const x = R() * 390, y = R() * 170, r = 0.4 + R() * R() * 1.3, d = (R() * 4).toFixed(2), k = 1 + Math.floor(R() * 3);
      if (i >= n) continue;
      const fade = y > 120 ? 0.45 : 1;
      st += '<circle class="w2-tw w2-tw' + k + '" style="animation-delay:-' + d + 's" cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="#e8ecff" opacity="' + fade + '"/>';
    }
    if (L <= 8) [[44, 30], [168, 18], [232, 64], [118, 86]].forEach((q, i) => {
      st += '<path class="w2-tw w2-tw3" style="animation-delay:-' + i * 0.8 + 's" d="M' + q[0] + " " + (q[1] - 3.5) + "v7M" + (q[0] - 3.5) + " " + q[1] + 'h7" stroke="#f4f6ff" stroke-width=".8" stroke-linecap="round"/><circle cx="' + q[0] + '" cy="' + q[1] + '" r="1.1" fill="#fff"/>';
    });
    s += "<g>" + st + "</g>";
    if (L <= 8) s += '<g class="w2-shoot"><path d="M150 30l-46 22" stroke="url(#w2sh' + u + ')" stroke-width="1.6" stroke-linecap="round"/></g>';
    const mo = [1, 1, 1, 1, 1, 1, 0.95, 0.82, 0.55, 0.16][L - 1];
    s += '<g opacity="' + mo + '"><circle cx="306" cy="58" r="64" fill="url(#w2mh' + u + ')"/><circle cx="306" cy="58" r="21" fill="url(#w2mo' + u + ')"/><circle cx="299" cy="52" r="4" fill="#c9cbd8" opacity=".55"/><circle cx="312" cy="64" r="5.5" fill="#c9cbd8" opacity=".45"/><circle cx="313" cy="49" r="2.4" fill="#c9cbd8" opacity=".5"/><circle cx="300" cy="66" r="2" fill="#c9cbd8" opacity=".45"/></g>';
    if (L >= 8) s += '<ellipse cx="215" cy="190" rx="260" ry="' + (L === 8 ? 70 : L === 9 ? 95 : 130) + '" fill="url(#w2dawn' + u + ')" opacity="' + (L === 8 ? 0.35 : L === 9 ? 0.7 : 1) + '"/>';
    if (L >= 10) {
      let rays = "";
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.28, a2 = a + 0.09;
        rays += '<path d="M205 146L' + f1(205 + 420 * Math.cos(a)) + " " + f1(146 + 420 * Math.sin(a)) + "L" + f1(205 + 420 * Math.cos(a2)) + " " + f1(146 + 420 * Math.sin(a2)) + 'z" fill="#fff3c8"/>';
      }
      s += '<g class="w2-piece' + (L === 10 ? " w2-new" : "") + ' w2-sun"><g class="w2-rays" opacity=".13">' + rays + '</g><circle cx="205" cy="146" r="100" fill="url(#w2sg' + u + ')"/><circle cx="205" cy="146" r="24" fill="url(#w2sd' + u + ')"/></g>';
      s += '<g class="w2-birds" fill="none" stroke="#3a2632" stroke-width="1.3" stroke-linecap="round"><path class="w2-bird" d="M150 70q4-4 8 0q4-4 8 0"/><path class="w2-bird" style="animation-delay:-.4s" d="M172 60q3-3 6 0q3-3 6 0"/><path class="w2-bird" style="animation-delay:-.8s" d="M136 82q3-3 6 0q3-3 6 0"/></g>';
    }
    return s;
  }
  const FAR = [[0, 166], [26, 150], [62, 126], [82, 138], [112, 110], [140, 138], [170, 124], [204, 150], [238, 118], [262, 102], [292, 130], [320, 146], [350, 120], [372, 132], [390, 126]];
  const MID = [[0, 198], [36, 180], [70, 192], [116, 166], [158, 186], [198, 174], [236, 194], [280, 168], [318, 188], [358, 172], [390, 184]];
  function ridge(pts) {
    return P([[0, GY]].concat(pts, [[390, GY]]));
  }
  function facets(pts, dark) {
    let d = "";
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      if (p[1] > a[1] || p[1] > b[1]) continue;
      d += P([p, a, [a[0] + (p[0] - a[0]) * 0.35, GY], [p[0] + 3, GY]]);
    }
    return '<path d="' + d + '" fill="' + dark + '" opacity=".32"/>';
  }
  function rimlight(pts, col) {
    let d = "";
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      if (p[1] > a[1] || p[1] > b[1]) continue;
      d += "M" + f1(p[0]) + " " + f1(p[1]) + "L" + f1(p[0] + (b[0] - p[0]) * 0.7) + " " + f1(p[1] + (b[1] - p[1]) * 0.7);
    }
    return '<path d="' + d + '" stroke="' + col + '" stroke-width="1.1" stroke-linecap="round" fill="none" opacity=".55"/>';
  }
  function snow(pts, col) {
    let d = "";
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i], a = pts[i - 1], b = pts[i + 1];
      if (p[1] > a[1] || p[1] > b[1] || p[1] > 140) continue;
      const drop = 15 + (140 - p[1]) * 0.25;
      const ta = Math.min(0.9, drop / (a[1] - p[1])), tb = Math.min(0.9, drop / (b[1] - p[1]));
      const A2 = [p[0] + (a[0] - p[0]) * ta, p[1] + (a[1] - p[1]) * ta], B = [p[0] + (b[0] - p[0]) * tb, p[1] + (b[1] - p[1]) * tb];
      const yy = p[1] + drop * 0.8;
      d += P([p, B, [B[0] - (B[0] - p[0]) * 0.3, yy - 4], [p[0] + 2, yy + 3], [p[0] - (p[0] - A2[0]) * 0.45, yy - 5], A2]);
    }
    return '<path d="' + d + '" fill="' + col + '" opacity=".85"/>';
  }
  function pine(x, b, h, w) {
    return P([[x, b - h], [x + 0.3 * w, b - 0.56 * h], [x + 0.14 * w, b - 0.56 * h], [x + 0.4 * w, b - 0.27 * h], [x + 0.21 * w, b - 0.27 * h], [x + 0.5 * w, b], [x - 0.5 * w, b], [x - 0.21 * w, b - 0.27 * h], [x - 0.4 * w, b - 0.27 * h], [x - 0.14 * w, b - 0.56 * h], [x - 0.3 * w, b - 0.56 * h]]);
  }
  const hillY = (x) => 230 - 8 * Math.sin(x / 52) - 5 * Math.sin(x / 23 + 1.3);
  function land(L, c, u) {
    let s = "";
    s += '<path d="' + ridge(FAR) + '" fill="url(#w2far' + u + ')"/>' + facets(FAR, "#000") + snow(FAR, c.snow) + rimlight(FAR, c.rim);
    s += '<g fill="' + c.farB + '" opacity=".95"><path d="M54 132v-12h3v-3h3v3h3v-6h3v6h3v-3h3v3h2v12z"/><path d="M71 133v-17h5v17z"/></g><rect x="73" y="121" width="1.6" height="3" fill="#ffc94d" opacity=".9"/>';
    s += '<g class="w2-fog"><ellipse cx="80" cy="186" rx="150" ry="14" fill="url(#w2fg' + u + ')"/><ellipse cx="330" cy="180" rx="170" ry="12" fill="url(#w2fg' + u + ')"/></g>';
    s += '<path d="' + ridge(MID) + '" fill="url(#w2mid' + u + ')"/>' + facets(MID, "#000") + rimlight(MID, c.rim);
    const R = rng(11);
    let fb = "";
    for (let x = -4; x < 396; x += 5 + R() * 6) {
      const h = 12 + R() * 14;
      fb += pine(x, hillY(x) + 6, h, h * 0.55);
    }
    let hill = "M0 " + f1(hillY(0));
    for (let x = 6; x <= 390; x += 6) hill += "L" + x + " " + f1(hillY(x));
    hill += "V" + GY + "H0z";
    s += '<g class="w2-fog2"><ellipse cx="200" cy="222" rx="260" ry="16" fill="url(#w2fg' + u + ')" opacity=".8"/></g>';
    s += '<path d="' + hill + '" fill="' + c.forB + '"/><path d="' + fb + '" fill="' + c.forB + '"/>';
    s += '<rect x="0" y="226" width="390" height="34" fill="url(#w2lf' + u + ')"/>';
    const R2 = rng(23);
    let ff = "";
    for (let x = -6; x < 400; x += 9 + R2() * 12) {
      const inHero = x > 30 && x < 190;
      const h = inHero ? 10 + R2() * 9 : 20 + R2() * 18;
      ff += pine(x, GY + 1, h, h * 0.52);
    }
    s += '<path d="' + ff + '" fill="' + c.forF + '"/>';
    return s;
  }
  function ground(L) {
    const R = rng(31);
    let tuft = "", stones = "";
    for (let x = 4; x < 390; x += 14 + R() * 22) {
      const h = 3 + R() * 4;
      tuft += "M" + f1(x) + " " + GY + "l-2 -" + f1(h) + "M" + f1(x + 2) + " " + GY + "l0 -" + f1(h + 1.5) + "M" + f1(x + 4) + " " + GY + "l2 -" + f1(h);
    }
    for (let i = 0; i < 7; i++) {
      const x = 10 + R() * 370, y = 271 + R() * 10;
      stones += '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(2 + R() * 3) + '" ry="' + f1(1 + R() * 1.4) + '" fill="#232831"/>';
    }
    return '<rect x="0" y="' + GY + '" width="390" height="26" fill="#15181e"/><rect x="0" y="' + (GY - 1) + '" width="390" height="2" fill="#323a46"/><path d="M0 267H390" stroke="#4a5361" stroke-width="2" stroke-dasharray="14 26" opacity=".7"/>' + stones + '<path d="' + tuft + '" stroke="#2c3542" stroke-width="1.2" stroke-linecap="round" fill="none"/>';
  }
  const flame = (x, y, k, u, cls) => '<g transform="translate(' + x + " " + y + ") scale(" + k + ')"><g class="w2-flame ' + (cls || "") + '"><path d="M0 0C-10-2-11-14-4-22C-3-16 0-15 1-19C2-26-1-30 2-36C8-28 13-20 10-8C9-3 5 0 0 0z" fill="url(#w2fl' + u + ')"/><path d="M0 0C-6-1-7-9-2-14C-1-10 1-10 2-13C3-17 2-19 3-22C7-16 9-11 7-5C6-2 3 0 0 0z" fill="#ffc94d"/><path d="M1 0C-2 0-3-4-1-7C0-5 1-5 2-7C3-5 4-2 3-1z" fill="#fff1bf"/></g></g>';
  function camp(L, u) {
    const pieces = [];
    const add = (lv, inner, extra) => {
      if (L >= lv) pieces.push([lv, '<g class="w2-piece' + (L === lv ? " w2-new" : "") + (extra ? " " + extra : "") + '">' + inner + "</g>"]);
    };
    let crn = "";
    for (let x = 186; x < 390; x += 14) crn += "M" + x + " 222v-7h8v7z";
    let mort = "";
    for (let y = 228; y < GY; y += 7) {
      mort += "M186 " + y + "H390";
    }
    for (let y = 222, r = 0; y < GY; y += 7, r++) for (let x = 190 + r % 2 * 9; x < 390; x += 18) mort += "M" + x + " " + y + "v7";
    add(6, '<path d="M186 ' + GY + "V222H390V" + GY + "z" + crn + '" fill="url(#w2st' + u + ')"/><path d="' + mort + '" stroke="#14171d" stroke-width=".8" opacity=".55"/><path d="M186 222.6H390" stroke="#6a7486" stroke-width="1" opacity=".6"/>');
    add(9, '<rect x="354" y="128" width="34" height="' + (GY - 128) + '" fill="url(#w2cy' + u + ')"/><path d="M350 128v-10h6v5h6v-5h6v5h6v-5h6v5h6v-5h6v10z" fill="url(#w2cy' + u + ')"/><path d="M350 128h42" stroke="#0c0e12" stroke-width="1.5"/><path d="M348 118L371 78L394 118z" fill="url(#w2rf' + u + ')"/><path d="M371 78L394 118h-9z" fill="#000" opacity=".25"/><path d="M371 78V58" stroke="#a2865f" stroke-width="1.6"/><path class="w2-flag" d="M372 59c6-2 10 2 17 0l-3 5 3 5c-7 2-11-2-17 0z" fill="#ffc94d"/><g fill="#ffc94d"><rect x="368" y="146" width="5" height="12" rx="2.5"/><rect x="368" y="184" width="5" height="12" rx="2.5"/></g><circle cx="370.5" cy="152" r="13" fill="url(#w2wg' + u + ')"/><circle cx="370.5" cy="190" r="13" fill="url(#w2wg' + u + ')"/><path d="M354 160h34M354 210h34" stroke="#0c0e12" stroke-width="1" opacity=".5"/>');
    add(8, '<rect x="288" y="172" width="58" height="' + (GY - 172) + '" fill="url(#w2st' + u + ')"/><path d="M284 172v-10h7v5h7v-5h7v5h7v-5h7v5h7v-5h7v5h7v-5h8v10z" fill="url(#w2st' + u + ')"/><path d="M284 172h66" stroke="#0c0e12" stroke-width="1.5"/><rect x="288" y="172" width="18" height="' + (GY - 172) + '" fill="#000" opacity=".28"/><g fill="#ffc94d"><path d="M300 200v-7a4 4 0 0 1 8 0v7z"/><path d="M326 200v-7a4 4 0 0 1 8 0v7z"/></g><circle cx="304" cy="196" r="15" fill="url(#w2wg' + u + ')"/><circle cx="330" cy="196" r="15" fill="url(#w2wg' + u + ')"/><path d="M312 176h12v30l-6-5-6 5z" fill="#b8461d"/><path d="M318 182l-3 6 3 3 3-3z" fill="#ffc94d"/>');
    add(5, '<g stroke="#4a3322" stroke-linecap="round"><path d="M201 ' + GY + "L206 176M227 " + GY + 'L222 176" stroke-width="3.2"/><path d="M203 240L225 210M225 240L203 210M204 214L224 186M224 214L204 186" stroke-width="1.6"/></g><rect x="196" y="172" width="36" height="6" rx="1" fill="#6b4a30"/><path d="M198 172v-9h32v9" stroke="#5a3d27" stroke-width="2" fill="none"/><rect x="201" y="154" width="26" height="18" fill="#3a2a1c"/><rect x="209" y="159" width="10" height="8" rx="1" fill="#ffc94d"/><circle cx="214" cy="163" r="16" fill="url(#w2wg' + u + ')"/><path d="M194 156L214 136L234 156z" fill="#5a2a1a"/><path d="M214 136L234 156h-8z" fill="#000" opacity=".3"/><path d="M233 152v12" stroke="#4a3322" stroke-width="2"/>' + flame(233, 152, 0.32, u, "w2-f2") + '<circle cx="233" cy="147" r="14" fill="url(#w2wg' + u + ')"/>');
    let pal2 = "";
    for (let x = 186; x < 390; x += 6) pal2 += "M" + x + " " + GY + "v-16l3-4 3 4v16z";
    add(4, '<path d="' + pal2 + '" fill="#3a2a1c"/><path d="M186 248H390" stroke="#22180f" stroke-width="1.5"/><path d="M306 ' + GY + 'V118" stroke="#8a6a45" stroke-width="3"/><circle cx="306" cy="116" r="3" fill="#ffc94d"/><g class="w2-flag"><path d="M308 122C322 118 332 128 348 122L342 136L348 150C332 156 322 146 308 150z" fill="url(#w2ban' + u + ')"/><path d="M325 128c-4 5-4 9-1 12 .5-2 1.5-3 3-3.5-.3 2 .3 3 1.5 4 1.5-3 .5-8-3.5-12.5z" fill="#ffc94d"/></g>');
    add(3, '<path d="M200 ' + GY + "L234 208L232 " + GY + 'z" fill="#6a5640"/><path d="M232 ' + GY + "L234 208L268 " + GY + 'z" fill="url(#w2tn' + u + ')"/><path d="M225 ' + GY + "L234 226L243 " + GY + 'z" fill="#120d08"/><path d="M243 ' + GY + "L234 226L238 " + GY + 'z" fill="#b8966a"/><path d="M234 208v-8M234 208L192 ' + GY + "M234 208L276 " + GY + '" stroke="#4d3424" stroke-width="1" opacity=".8"/><path class="w2-flag" d="M234 200l9 2-9 3z" fill="#ff6b35"/><path d="M216 232l2 26M250 232l-2 26" stroke="#4d3a28" stroke-width=".8" opacity=".6"/>');
    add(7, '<ellipse cx="354" cy="' + GY + '" rx="40" ry="10" fill="url(#w2gl' + u + ')" opacity=".9"/><g class="w2-smoke"><circle cx="364" cy="196" r="5" fill="#59606c" opacity=".5"/><circle cx="366" cy="196" r="4" fill="#59606c" opacity=".5" style="animation-delay:-1.3s"/><circle cx="363" cy="196" r="6" fill="#59606c" opacity=".4" style="animation-delay:-2.6s"/></g><rect x="360" y="200" width="9" height="28" fill="#30343c"/><rect x="358" y="198" width="13" height="4" fill="#454b56"/><path d="M336 ' + GY + "V232Q354 212 372 232V" + GY + 'z" fill="url(#w2st' + u + ')"/><path d="M336 ' + GY + "V232Q342 225 348 222V" + GY + 'z" fill="#000" opacity=".25"/><path d="M346 ' + GY + "V244Q354 234 362 244V" + GY + 'z" fill="url(#w2fm' + u + ')"/>' + flame(354, GY - 1, 0.42, u, "w2-f3") + '<path d="M318 ' + (GY - 12) + 'h18l-3 4h-5v4h5v4h-16v-4h5v-4h-6z" fill="#3a3f48"/><path d="M318 ' + (GY - 12) + 'h18" stroke="#8a94a6" stroke-width="1.2"/><path d="M324 ' + (GY - 14) + 'l9-6" stroke="#6b4a30" stroke-width="1.8" stroke-linecap="round"/><rect x="331" y="' + (GY - 23) + '" width="6" height="5" rx="1" transform="rotate(-34 334 ' + (GY - 20) + ')" fill="#59606c"/>');
    let emb = "";
    [[-3, 1.2], [4, 2], [0, 0.6], [-6, 2.6], [6, 0.2], [2, 1.7]].forEach((e, i) => {
      emb += '<circle class="w2-ember" style="--dx:' + e[0] * 2 + "px;animation-delay:-" + e[1] + 's" cx="' + (284 + e[0]) + '" cy="236" r="' + (i % 2 ? 1 : 1.3) + '" fill="#ffc94d"/>';
    });
    const stones = (front) => [[-14, 0], [-10, -3.5], [-3, -4.5], [5, -4.3], [11, -3], [14, 0], [9, 3.4], [0, 4.2], [-9, 3.4]].filter((q) => q[1] > 0 === front).map((q) => '<ellipse cx="' + (284 + q[0]) + '" cy="' + (GY - 3 + q[1] * 0.6) + '" rx="4" ry="2.8" fill="#4a505c"/><ellipse cx="' + (283 + q[0]) + '" cy="' + (GY - 4.2 + q[1] * 0.6) + '" rx="2.2" ry="1.1" fill="#9a8270" opacity=".6"/>').join("");
    add(2, '<circle class="w2-glow" cx="284" cy="236" r="78" fill="url(#w2am' + u + ')"/><ellipse cx="284" cy="' + GY + '" rx="80" ry="14" fill="url(#w2gl' + u + ')"/>' + stones(false) + '<path d="M273 ' + (GY - 2) + "L295 " + (GY - 9) + "M273 " + (GY - 9) + "L295 " + (GY - 2) + '" stroke="#5a3a22" stroke-width="4" stroke-linecap="round"/>' + flame(284, GY - 5, 0.95, u) + emb + stones(true));
    add(1, '<rect x="190" y="249" width="28" height="9" rx="4.5" fill="url(#w2bd' + u + ')"/><ellipse cx="218" cy="253.5" rx="3" ry="4.5" fill="#8a6142"/><path d="M218 251.5a1.8 2.2 0 1 1-.4 3" stroke="#4d3424" stroke-width=".8" fill="none"/><path d="M197 249v9M209 249v9" stroke="#2e1f14" stroke-width="1.6"/><path d="M225 ' + GY + 'v-8q0-6 6-6t6 6v8z" fill="#4e5a3a"/><path d="M224.5 249q6.5-5 13 0v3h-13z" fill="#6b7a4c"/><rect x="229.5" y="251" width="3" height="3" rx=".6" fill="#c9a24a"/><path d="M226.5 ' + GY + "v-6M235.5 " + GY + 'v-6" stroke="#2f3624" stroke-width="1"/><ellipse cx="243" cy="256.5" rx="3.4" ry="2" fill="#3e444f"/><ellipse cx="248" cy="257" rx="2.2" ry="1.4" fill="#3e444f"/>');
    const ORDER = [6, 9, 8, 5, 4, 3, 7, 2, 1];
    return ORDER.map((lv) => (pieces.find((p) => p[0] === lv) || [0, ""])[1]).join("");
  }
  function fireflies(L) {
    const n = L >= 10 ? 2 : 7, R = rng(41);
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = 20 + R() * 350, y = 226 + R() * 26;
      s += '<circle class="w2-fly w2-fly' + i % 3 + '" style="animation-delay:-' + (R() * 6).toFixed(1) + 's" cx="' + f1(x) + '" cy="' + f1(y) + '" r="1.2" fill="#fff3a0"/>';
    }
    return "<g>" + s + "</g>";
  }
  function defs(c, u) {
    return '<defs><linearGradient id="w2sky' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.skyT + '"/><stop offset=".55" stop-color="' + c.skyM + '"/><stop offset=".8" stop-color="' + c.skyH + '"/></linearGradient><radialGradient id="w2mh' + u + '"><stop offset="0" stop-color="#cfd8ff" stop-opacity=".32"/><stop offset=".35" stop-color="#9fb0e0" stop-opacity=".12"/><stop offset="1" stop-color="#9fb0e0" stop-opacity="0"/></radialGradient><radialGradient id="w2mo' + u + '" cx=".38" cy=".36"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e9ebf4"/><stop offset="1" stop-color="#b9bed0"/></radialGradient><radialGradient id="w2dawn' + u + '" cy=".9"><stop offset="0" stop-color="#ffb36b" stop-opacity=".8"/><stop offset=".5" stop-color="#ff7a5a" stop-opacity=".3"/><stop offset="1" stop-color="#ff7a5a" stop-opacity="0"/></radialGradient><radialGradient id="w2sg' + u + '"><stop offset="0" stop-color="#fff6d0" stop-opacity=".95"/><stop offset=".3" stop-color="#ffd27a" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient><radialGradient id="w2sd' + u + '"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fff3c8"/><stop offset="1" stop-color="#ffd27a"/></radialGradient><linearGradient id="w2sh' + u + '" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient><linearGradient id="w2far' + u + '" x1="0" x2="0" gradientUnits="userSpaceOnUse" y1="100" y2="200"><stop offset="0" stop-color="' + c.farT + '"/><stop offset="1" stop-color="' + c.farB + '"/></linearGradient><linearGradient id="w2mid' + u + '" x1="0" x2="0" gradientUnits="userSpaceOnUse" y1="165" y2="230"><stop offset="0" stop-color="' + c.midL + '"/><stop offset="1" stop-color="' + c.mid + '"/></linearGradient><radialGradient id="w2fg' + u + '"><stop offset="0" stop-color="' + c.fog + '" stop-opacity=".45"/><stop offset="1" stop-color="' + c.fog + '" stop-opacity="0"/></radialGradient><linearGradient id="w2lf' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + c.fog + '" stop-opacity="0"/><stop offset=".55" stop-color="' + c.fog + '" stop-opacity=".2"/><stop offset="1" stop-color="' + c.fog + '" stop-opacity="0"/></linearGradient><linearGradient id="w2fl' + u + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff6b35"/><stop offset="1" stop-color="#b8461d" stop-opacity=".7"/></linearGradient><radialGradient id="w2am' + u + '"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".34"/><stop offset=".5" stop-color="#ff7a2c" stop-opacity=".1"/><stop offset="1" stop-color="#ff7a2c" stop-opacity="0"/></radialGradient><radialGradient id="w2gl' + u + '"><stop offset="0" stop-color="#ffb35a" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a3a" stop-opacity="0"/></radialGradient><linearGradient id="w2st' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a505c"/><stop offset="1" stop-color="#262a32"/></linearGradient><linearGradient id="w2cy' + u + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1f232a"/><stop offset=".55" stop-color="#4f5664"/><stop offset=".8" stop-color="#3a404b"/><stop offset="1" stop-color="#22262d"/></linearGradient><linearGradient id="w2rf' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c2502a"/><stop offset="1" stop-color="#6e2412"/></linearGradient><linearGradient id="w2ban' + u + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff6b35"/><stop offset="1" stop-color="#b8461d"/></linearGradient><linearGradient id="w2tn' + u + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8966a"/><stop offset="1" stop-color="#d9a868"/></linearGradient><radialGradient id="w2fm' + u + '" cy=".9"><stop offset="0" stop-color="#fff1bf"/><stop offset=".4" stop-color="#ffc94d"/><stop offset=".8" stop-color="#ff6b35"/><stop offset="1" stop-color="#7a2a10"/></radialGradient><radialGradient id="w2wg' + u + '"><stop offset="0" stop-color="#ffc94d" stop-opacity=".45"/><stop offset="1" stop-color="#ffc94d" stop-opacity="0"/></radialGradient><linearGradient id="w2bd' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6142"/><stop offset="1" stop-color="#5a3d27"/></linearGradient></defs>';
  }
  function svg(L, opts) {
    opts = opts || {};
    L = Math.max(1, Math.min(10, L | 0));
    const u = opts.uid != null ? String(opts.uid) : "w" + ++counter;
    const c = pal(L);
    return '<svg class="w2 w2-L' + L + '" viewBox="0 0 390 284" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + defs(c, u) + sky(L, c, u) + land(L, c, u) + ground(L) + camp(L, u) + fireflies(L) + "</svg>";
  }
  window.World2 = { svg, GY, pal };
})();
