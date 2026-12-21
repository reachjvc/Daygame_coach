/* eslint-disable */
(function() {
  const G = "#ffc94d", GL = "#fff1bf", GD = "#b9831f", O2 = "#ff6b35", OD = "#b8461d", INK = "#0b0c10", RIM = "#bcd3ff";
  const TITLES = ["Recruit", "Squire", "Knight", "Ember Knight", "Champion", "Shadow Knight", "Flamebearer", "Phoenix Knight", "Warlord", "Legend"];
  const M = { cloth: ["#c9b493", "#8f7a5e", "#4f4233"], pants: ["#6c6257", "#4a433b", "#2a2622"], leather: ["#d99a5c", "#9a5f2f", "#4f2e14"], iron: ["#f4f7fb", "#b3bdca", "#5f6977"], ember: ["#ffc29b", "#e8652e", "#7d2a0f"], gold: ["#fff6d2", "#ffc94d", "#9c6a12"], obs: ["#6a7080", "#2b2e37", "#0f1014"], sun: ["#ffffff", "#f6efdc", "#c9a24a"], wood: ["#b98552", "#7c5230", "#3f2815"] };
  const LV = [null, { body: "cloth", legs: "pants", trim: "#a2865f" }, { body: "leather", legs: "leather", trim: "#c9d2de" }, { body: "iron", legs: "iron", trim: "#6f7a8a" }, { body: "ember", legs: "iron", trim: G }, { body: "gold", legs: "gold", trim: GL }, { body: "obs", legs: "obs", trim: O2, lava: O2 }, { body: "obs", legs: "obs", trim: O2, lava: O2 }, { body: "obs", legs: "obs", trim: G, lava: G }, { body: "obs", legs: "obs", trim: G, lava: G, crown: true }, { body: "sun", legs: "sun", trim: G }];
  let uid = 0;
  const f = (c) => ' fill="' + c + '"';
  const st = (c, w) => ' stroke="' + c + '" stroke-width="' + (w == null ? 1.1 : w) + '"';
  const ol = st(INK, 1.1);
  function defs(id, L) {
    let d = "";
    for (const k of Object.keys(M)) {
      const [a, b, c] = M[k];
      d += '<linearGradient id="m' + k + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".48" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>';
    }
    d += '<linearGradient id="bl' + id + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#d7dee8"/><stop offset=".51" stop-color="#8f9aab"/><stop offset="1" stop-color="#c3ccd8"/></linearGradient>';
    d += '<linearGradient id="cp' + id + '" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="' + (L === 10 ? "#fffaf0" : L === 5 ? "#ffd36b" : L >= 6 ? "#2a0c06" : "#8a2a12") + '"/><stop offset=".55" stop-color="' + (L === 10 ? "#f1dfb0" : L === 5 ? "#d99a1e" : L >= 6 ? "#6e1a0a" : OD) + '"/><stop offset="1" stop-color="' + (L === 10 ? G : L === 5 ? "#8c5a08" : L >= 6 ? O2 : "#d9581f") + '"/></linearGradient>';
    d += '<radialGradient id="au' + id + '"><stop offset="0" stop-color="' + (L === 10 ? GL : L >= 6 && L <= 9 ? O2 : G) + '" stop-opacity=".55"/><stop offset=".55" stop-color="' + (L >= 6 && L <= 9 ? O2 : G) + '" stop-opacity=".16"/><stop offset="1" stop-color="' + G + '" stop-opacity="0"/></radialGradient>';
    d += '<linearGradient id="wg' + id + '" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + (L === 10 ? "#fffaf0" : L === 9 ? "#3a1208" : O2) + '"/><stop offset=".6" stop-color="' + (L === 10 ? GL : L === 9 ? O2 : "#ffb347") + '"/><stop offset="1" stop-color="' + (L === 10 ? G : "#fff1bf") + '" stop-opacity=".85"/></linearGradient>';
    d += '<linearGradient id="fl' + id + '" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + O2 + '"/><stop offset=".6" stop-color="' + G + '"/><stop offset="1" stop-color="' + GL + '"/></linearGradient>';
    d += '<filter id="gw' + id + '" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
    return "<defs>" + d + "</defs>";
  }
  function fox(L, id) {
    const x = 76, g = 60;
    if (L === 1) return '<g class="h-pet"><circle cx="' + x + '" cy="' + (g - 6) + '" r="7" fill="' + O2 + '" opacity=".2"/><circle class="h-flick" cx="' + x + '" cy="' + (g - 6) + '" r="3.2" fill="url(#fl' + id + ')"' + st(GL, 0.8) + "/></g>";
    if (L === 2) return '<g class="h-pet"><ellipse cx="' + x + '" cy="' + (g - 1) + '" rx="7" ry="1.6" fill="#000" opacity=".35"/><path class="h-flick" d="M' + x + " " + (g - 19) + 'c-5 5-8.5 8.5-8.5 12.5a8.5 8.5 0 0 0 17 0c0-4-3.5-7.5-8.5-12.5z" fill="url(#fl' + id + ')"' + st("#7d2a0f", 1) + '/><circle cx="' + (x - 2.6) + '" cy="' + (g - 7.5) + '" r="1.3" fill="' + INK + '"/><circle cx="' + (x + 2.6) + '" cy="' + (g - 7.5) + '" r="1.3" fill="' + INK + '"/><circle cx="' + (x - 2.2) + '" cy="' + (g - 8) + '" r=".45" fill="#fff"/><circle cx="' + (x + 3) + '" cy="' + (g - 8) + '" r=".45" fill="#fff"/></g>';
    const k = [0, 0, 0.72, 0.9, 1.05, 1.1, 1.15, 1.2, 1.5, 1.6][L - 1];
    const fur = L === 10 ? "#ffd36b" : L === 9 ? "#2a1d14" : O2, furD = L === 10 ? GD : L === 9 ? "#120c08" : "#a8401a";
    const tailC = L >= 5 ? "url(#fl" + id + ")" : O2, tails = L >= 7 ? 3 : L >= 6 ? 2 : 1;
    let s = '<ellipse cx="0" cy="21" rx="11" ry="2" fill="#000" opacity=".35"/>';
    if (L >= 5) s += '<circle class="h-halo" cx="0" cy="8" r="' + (L >= 9 ? 21 : 17) + '" fill="url(#au' + id + ')"/>';
    for (let t = 0; t < tails; t++) {
      const r = [0, -24, 22][t];
      s += '<g transform="rotate(' + r + ' 7 10)"><path class="h-tail" d="M6 14c7 1 10-5 8.5-11 4.5 3 6 10 1 14.5-3 2.5-7 1.5-9.5-.5z" fill="' + tailC + '"' + st(furD, 0.9) + '/><path d="M14.5 3c1.5 1 2.5 2.5 2.8 4.5" stroke="#fff1e6" stroke-width="1.6" fill="none"/>' + (L >= 5 ? '<path class="h-flick" d="M14 3c-2-3-1-6.5 1.2-8.5 0 2.2 3.2 3.2 2 6.5z" fill="' + GL + '"' + st(G, 0.8) + "/>" : "") + "</g>";
    }
    s += '<ellipse cx="0" cy="12" rx="8.5" ry="6.6" fill="' + fur + '"' + st(furD, 0.9) + "/>";
    s += '<path d="M-6 9.5a3.5 3.5 0 0 0 4.5 3.5" stroke="#fff1e6" stroke-width="2.4" fill="none"/>';
    s += '<path d="M-5 17v4.2M-1.5 17.5v3.8M3 17v4.2M6 16.5v4" stroke="' + furD + '" stroke-width="2.6" stroke-linecap="round"/>';
    if (L >= 9) s += '<path class="h-flick" d="M-3-3c-2-5 1-8 4-9-1 3 3 4 2 8 3-3 6-2 7 1-3 0-4 3-6 5z" fill="url(#fl' + id + ')"' + st(GL, 0.7) + "/>";
    s += '<circle cx="-7" cy="3" r="6.2" fill="' + fur + '"' + st(furD, 0.9) + "/>";
    s += '<path d="M-12.5 0l-1-8.5 5.5 4.2zM-5 -3l2-7.5 2.3 6.4z" fill="' + fur + '"' + st(furD, 0.9) + '/><path d="M-12 -1.5l-.5-4.5 2.6 2.2z" fill="#3a1a0c"/>';
    s += '<path d="M-13.2 5l-3.2 1.6 3.2 1.1" fill="#fff1e6" stroke="#fff1e6" stroke-width="1.2"/><circle cx="-16.4" cy="6.4" r=".9" fill="' + INK + '"/>';
    s += '<circle cx="-9" cy="2.4" r="1.2" fill="' + (L >= 8 ? G : INK) + '"/><circle cx="-8.6" cy="2" r=".4" fill="#fff"/>';
    if (L >= 4) s += '<path d="M-3 7.5l-6.5 2.5" stroke="' + G + '" stroke-width="1.7"/><circle cx="-6.5" cy="9.2" r="1.1" fill="' + GL + '"/>';
    return '<g class="h-pet"><g transform="translate(' + (x + 1) + " " + (g - 21 * k) + ") scale(" + k + ')">' + s + "</g></g>";
  }
  function leg(x, cls, L, v, id) {
    const pm = "url(#m" + v.legs + id + ")", cm = "url(#m" + (L <= 2 ? "pants" : v.legs) + id + ")";
    let s = '<g class="h-leg h-' + cls + '">';
    s += '<rect x="' + (x - 2.7) + '" y="43" width="5.4" height="9" rx="1.8" fill="' + cm + '"' + ol + "/>";
    if (L === 1) s += '<path d="M' + (x - 2.8) + ' 52h5.6v5h-5.6z" fill="#5b4a3a"' + ol + '/><path d="M' + (x - 2.8) + " 53.5h5.6M" + (x - 2.8) + ' 55.5h5.6" stroke="#8a7660" stroke-width=".7"/>';
    else s += '<path d="M' + (x - 3) + ' 51.5h6l-.4 6.2h-5.2z" fill="' + pm + '"' + ol + "/>";
    if (L >= 3) s += '<ellipse cx="' + (x + 0.4) + '" cy="51.8" rx="3.3" ry="2.3" fill="' + pm + '"' + ol + '/><path d="M' + (x - 1) + ' 51.2h2.6" stroke="' + (v.lava || v.trim) + '" stroke-width=".9"' + (v.lava ? ' filter="url(#gw' + id + ')"' : "") + "/>";
    const boot = L === 1 ? "#3f342a" : L === 2 ? "url(#mleather" + id + ")" : pm;
    s += '<path d="M' + (x - 3) + ' 56.6h5.4q4.6 0 6 2.9v.9h-11.4z" fill="' + boot + '"' + ol + "/>";
    if (L >= 4) s += '<path d="M' + (x - 2.4) + ' 57.8h4" stroke="' + (v.lava || v.trim) + '" stroke-width="1"/>';
    return s + "</g>";
  }
  function head3(L, v, id) {
    let s = "";
    if (L <= 2) {
      s += '<path d="M26 20.5v3.2h3.4v-3.2" fill="#c98f66"' + ol + "/>";
      s += '<circle cx="27.5" cy="14" r="6.8" fill="#e0aa7e"' + ol + "/>";
      s += '<path d="M33.6 15.6c.5 1.6-.2 3-1.6 3.4" stroke="#b97f57" stroke-width=".9" fill="none"/>';
      s += '<path d="M29.6 11.6l3.6-.5" stroke="#3b2a1e" stroke-width="1.1"/><circle cx="31.6" cy="13.6" r=".95" fill="' + INK + '"/><path d="M30.5 17.6h2.4" stroke="#7a4a32" stroke-width=".8"/>';
      if (L === 1) s += '<path d="M19.6 17.5c-1.4-8.5 2.6-13 8.4-13 5.8 0 9 3.6 8.2 8.4l-2.6-.8c-.6-3-2.6-4.6-5.6-4.6-3.6 0-5.8 2.4-5.6 6.5l-.4 6.6z" fill="url(#mcloth' + id + ')"' + ol + '/><path d="M23 9.5c1.5-2 3.6-2.8 6-2.6" stroke="#e6d6b8" stroke-width=".7" fill="none"/>';
      else s += '<path d="M20 14.2c0-6 3.4-9.6 8-9.6s8.2 3.6 8.2 9.2l-1.2.3h-15z" fill="url(#mleather' + id + ')"' + ol + '/><path d="M20.2 12.6h15.8" stroke="#c9d2de" stroke-width="1.2"/><path d="M28 4.8v7.6" stroke="#4f2e14" stroke-width=".8"/><path d="M22.5 9c1.4-2 3.2-3 5-3.1" stroke="#f0c08a" stroke-width=".8" fill="none"/>';
      return s;
    }
    const hm = L === 10 ? "url(#msun" + id + ")" : "url(#m" + v.body + id + ")";
    if (L === 3) s += '<path class="h-plume" d="M27 6c-1-5.5-9.5-6-12 .5" stroke="#7d1d0c" stroke-width="3.6" fill="none"/><path class="h-plume" d="M27 6c-1-5.5-9.5-6-12 .5" stroke="' + O2 + '" stroke-width="2.2" fill="none"/>';
    if (L === 4) s += '<path class="h-plume" d="M33 7.5C30-3.5 15-3.5 12 8.5" stroke="#7d2a0f" stroke-width="5.6" fill="none"/><path class="h-plume" d="M33 7.5C30-3.5 15-3.5 12 8.5" stroke="' + G + '" stroke-width="3.6" fill="none"/><path class="h-plume" d="M31 5C28-1.5 18-2 15 5" stroke="' + GL + '" stroke-width="1" fill="none"/>';
    s += '<path d="M19 15c0-7 3.6-10.6 8.3-10.6 4.9 0 8.5 3.6 8.5 9.4v5.6c0 1.7-1.2 2.9-2.9 2.9H21.9c-1.7 0-2.9-1.2-2.9-2.9z" fill="' + hm + '"' + ol + "/>";
    s += '<path d="M21.5 8.6c1.6-2.3 3.6-3.2 6-3.2" stroke="#fff" stroke-opacity=".7" stroke-width="1" fill="none"/>';
    s += '<path d="M35.4 10.5c.6 1.6.7 3.6.6 5" stroke="' + RIM + '" stroke-opacity=".55" stroke-width=".9" fill="none"/>';
    s += '<path d="M27.4 4.6v17.6" stroke="' + INK + '" stroke-opacity=".35" stroke-width=".8"/>';
    const hot = L >= 6;
    s += '<path d="M28.6 14.2h7.4" stroke="' + INK + '" stroke-width="2.6"/>';
    if (hot) s += '<path d="M29.4 14.2h6" stroke="' + (L === 10 ? GL : v.lava) + '" stroke-width="1.3" filter="url(#gw' + id + ')"/>';
    s += '<path d="M31.4 17.4v2.6M33.2 17.2v2.6" stroke="' + INK + '" stroke-width=".8"/>';
    if (L === 5) s += '<path d="M19.2 8.2l1.6-6 3.6 4L27 -.6l2.6 5.6 3.6-4 1.8 6.6" fill="url(#mgold' + id + ')"' + ol + ' filter="url(#gw' + id + ')"/><circle cx="27" cy="3.8" r="1.1" fill="#ff5a3c"/>';
    if (L >= 6 && L <= 9) s += '<path d="M19.6 10.5c-4.6-1.6-7.4-5.6-7-10.5 2.4 3.6 5 5.2 8.6 6.2zM35.2 10.5c4.6-1.6 7.4-5.6 7-10.5-2.4 3.6-5 5.2-8.6 6.2z" fill="' + (L === 9 ? "#ede4cf" : "#3a3e48") + '"' + ol + "/>";
    if (L === 9) s += '<path d="M20.6 6.8l1.6-4.4 2.6 2.8L27.4.4l2.4 4.8 2.6-2.8 1.6 4.4z" fill="url(#mgold' + id + ')"' + ol + ' filter="url(#gw' + id + ')"/>';
    if (L === 10) s += '<ellipse class="h-halo2" cx="27.4" cy="-1.5" rx="10.5" ry="3" fill="none"' + st(GL, 1.6) + ' filter="url(#gw' + id + ')"/><path d="M18.6 11c-6-1-9.4-5-9.2-9.6 4 1.2 7 3 9.4 6.2M36.4 11c6-1 9.4-5 9.2-9.6-4 1.2-7 3-9.4 6.2" fill="#fffaf0"' + st(GD, 1) + "/>";
    return s;
  }
  function shield(L, v, id) {
    if (L === 1) return "";
    if (L === 2) return '<g class="h-shield"><circle cx="16" cy="35" r="8.3" fill="url(#mwood' + id + ')"' + ol + '/><path d="M11 29.4v11.2M16 26.8v16.4M21 29.4v11.2" stroke="#3f2815" stroke-width=".7"/><circle cx="16" cy="35" r="8.3" fill="none" stroke="#9aa4b2" stroke-width="1.5"/><circle cx="16" cy="35" r="2.6" fill="url(#miron' + id + ')"' + ol + "/></g>";
    const sm = L === 10 ? "url(#msun" + id + ")" : "url(#m" + v.body + id + ")", rimC = L === 3 ? "#5f6977" : L === 4 ? G : L === 5 ? GD : L === 10 ? G : v.lava;
    let s = '<g class="h-shield"><path d="M7.4 26.4h19.2v9.6c0 7.2-4.7 11.3-9.6 13.6-4.9-2.3-9.6-6.4-9.6-13.6z" fill="' + sm + '"' + ol + "/>";
    s += '<path d="M9 28h16v8c0 6-3.9 9.4-8 11.4-4.1-2-8-5.4-8-11.4z" fill="none" stroke="' + rimC + '" stroke-width="1.3"' + (v.lava ? ' filter="url(#gw' + id + ')"' : "") + "/>";
    s += '<path d="M10 29c2.5-.6 5-.6 7 0" stroke="#fff" stroke-opacity=".55" stroke-width=".9" fill="none"/>';
    if (L === 3) s += '<path d="M17 29.5v16M10.5 35.5h13" stroke="#5f6977" stroke-width="2.2"/>';
    if (L === 4) s += '<path d="M11.5 32l5.5 5 5.5-5M11.5 37.5l5.5 5 5.5-5" stroke="' + GL + '" stroke-width="1.8" fill="none"/>';
    if (L === 5) s += '<path d="M17 30.6l1.6 3.4 3.7.5-2.7 2.6.7 3.7-3.3-1.8-3.3 1.8.7-3.7-2.7-2.6 3.7-.5z" fill="' + GL + '"' + st(GD, 0.8) + "/>";
    if (L >= 6 && L <= 9) s += '<path class="h-flick" d="M17 30c-3.4 3.4-4 6.8-1.8 10.2.6-2.2 1.8-3.4 3.4-4-.3 2.2.4 3.4 1.7 4.6 1.7-3.4.5-7.4-3.3-10.8z" fill="url(#fl' + id + ')"' + st(GL, 0.6) + ' filter="url(#gw' + id + ')"/>';
    if (L === 10) s += '<circle cx="17" cy="36.4" r="3.6" fill="' + G + '"' + st(GD, 0.9) + '/><path d="M17 29.6v2.2M17 41v2.2M10.2 36.4h2.2M21.6 36.4h2.2M12.2 31.6l1.5 1.5M20.3 39.7l1.5 1.5M21.8 31.6l-1.5 1.5M13.7 39.7l-1.5 1.5" stroke="' + GD + '" stroke-width="1.2"/>';
    return s + "</g>";
  }
  function sword(L, v, id) {
    const dx = 0.377, dy = -0.926, nx = 0.926, ny = 0.377, gx = 41.2, gy = 32.6;
    const P = (t, w) => (gx + dx * t + nx * w).toFixed(2) + " " + (gy + dy * t + ny * w).toFixed(2);
    if (L === 1) return '<path d="M40.2 35.6L48.6 14.4" stroke="#3f2815" stroke-width="3.6"/><path d="M40.2 35.6L48.6 14.4" stroke="url(#mwood' + id + ')" stroke-width="2.4"/><path d="M46.3 20.3l-2.6-1.6" stroke="#3f2815" stroke-width="1.4"/>';
    const len = L === 2 ? 20 : L >= 6 ? 33 : 29, hw = L === 2 ? 1.3 : L >= 4 ? 2 : 1.6;
    const bladeF = L === 5 ? "url(#mgold" + id + ")" : L >= 6 && L <= 9 ? "url(#mobs" + id + ")" : L === 10 ? "url(#msun" + id + ")" : L === 4 ? "url(#member" + id + ")" : "url(#bl" + id + ")";
    let s = "";
    if (L >= 5) s += '<path d="M' + P(1, 0) + "L" + P(len, 0) + '" stroke="' + (L === 10 ? GL : L >= 6 && L <= 9 ? v.lava : G) + '" stroke-width="' + hw * 4 + '" stroke-opacity=".28" filter="url(#gw' + id + ')"/>';
    s += '<path d="M' + P(-4.6, 0) + "L" + P(0, 0) + '" stroke="#3f2815" stroke-width="2.4"/>';
    s += '<path d="M' + P(0, -hw) + "L" + P(len - 4, -hw * 0.85) + "L" + P(len, 0) + "L" + P(len - 4, hw * 0.85) + "L" + P(0, hw) + 'z" fill="' + bladeF + '"' + ol + "/>";
    s += '<path d="M' + P(2, 0) + "L" + P(len - 5, 0) + '" stroke="' + (L >= 6 && L <= 9 ? v.lava : "#ffffff") + '" stroke-opacity="' + (L >= 6 && L <= 9 ? 1 : 0.7) + '" stroke-width=".8"' + (L >= 6 && L <= 9 ? ' filter="url(#gw' + id + ')"' : "") + "/>";
    const gw = L === 2 ? 3.6 : L >= 4 ? 6 : 5, gc = L === 2 ? "url(#mleather" + id + ")" : L >= 6 && L <= 9 ? "url(#mobs" + id + ")" : "url(#m" + (L === 3 ? "iron" : L === 10 ? "sun" : "gold") + id + ")";
    s += '<path d="M' + P(-0.6, -gw) + "L" + P(0.6, -gw) + "L" + P(0.9, gw) + "L" + P(-0.9, gw) + 'z" fill="' + gc + '"' + ol + "/>";
    if (L >= 6 && L <= 9) s += '<circle cx="' + P(0, 0).split(" ")[0] + '" cy="' + P(0, 0).split(" ")[1] + '" r="1.2" fill="' + v.lava + '" filter="url(#gw' + id + ')"/>';
    const pm = P(-5.6, 0).split(" ");
    s += '<circle cx="' + pm[0] + '" cy="' + pm[1] + '" r="1.7" fill="' + (L >= 4 ? "url(#mgold" + id + ")" : "url(#miron" + id + ")") + '"' + ol + "/>";
    if (L === 5) s += '<path class="h-flick" d="M51.8 6.6c-4.4-2.4-4-8 0-11.5 0 3.5 4.5 4.5 3.5 8.5-.5 2-1.7 3-3.5 3z" fill="' + GL + '"' + st(G, 1.1) + "/>";
    if (L >= 7 && L <= 9) {
      const sheath = (k, wig) => {
        const a = [], b = [];
        for (let t = 0; t <= len; t += 3) {
          const w = hw * k * (1 - t / (len + 8)) + (t % 6 ? wig : 0);
          a.push(P(t, -w));
          b.unshift(P(t, w + (t % 6 ? 0 : wig)));
        }
        return "M" + a.join("L") + "L" + P(len + 9, 0) + "L" + b.join("L") + "z";
      };
      s += '<g class="h-blaze"><path class="h-flick" d="' + sheath(3.4, 1.4) + '" fill="url(#fl' + id + ')" opacity=".85" filter="url(#gw' + id + ')"/><path class="h-flick" style="animation-delay:-.2s" d="' + sheath(1.9, 0.6) + '" fill="' + GL + '" opacity=".9"/></g>';
      s += '<path d="M' + P(1, 0) + "L" + P(len - 2, 0) + '" stroke="#fff" stroke-width=".7" opacity=".9"/>';
    }
    if (L === 10) s += '<path class="h-spark" d="M' + P(len + 1.5, 0) + 'm0-3.4v6.8m-3.4-3.4h6.8" stroke="#fff" stroke-width="1.2"/>';
    return s;
  }
  function svg(L, opt) {
    opt = opt || {};
    L = Math.max(1, Math.min(10, L | 0));
    const id = "h2" + ++uid, v = LV[L], dark = L >= 6 && L <= 9;
    const bm = "url(#m" + v.body + id + ")", glow = ' filter="url(#gw' + id + ')"';
    let back = "", s = "";
    back += '<ellipse cx="29" cy="60.2" rx="' + (L >= 8 ? 19 : 14) + '" ry="2.3" fill="#000" opacity=".45"/>';
    if (L >= 5) back += '<circle class="h-halo" cx="27" cy="32" r="' + (L >= 8 ? 44 : 34) + '" fill="url(#au' + id + ')"/>';
    if (L === 10) back += '<g class="h-rays" style="transform-origin:27px 30px">' + Array.from({ length: 16 }, (_, i) => {
      const a = i * Math.PI / 8, r2 = i % 2 ? 58 : 76;
      return '<path d="M27 30L' + (27 + r2 * Math.cos(a - 0.05)).toFixed(1) + " " + (30 + r2 * Math.sin(a - 0.05)).toFixed(1) + "L" + (27 + r2 * Math.cos(a + 0.05)).toFixed(1) + " " + (30 + r2 * Math.sin(a + 0.05)).toFixed(1) + 'z" fill="' + GL + '" opacity=".14"/>';
    }).join("") + "</g>";
    if (L >= 8) {
      const wing = '<path d="M24 27C10 14-6 5-24-9c4 12 6.5 18.5 14.5 24.5-6.5 0-11.5-2-15.5-5 5 9.5 12.5 13.5 21.5 14.5-5 2-9.5 1-13.5 0 6.5 6.5 14.5 7.5 21.5 5z" fill="url(#wg' + id + ')"' + st(L === 9 ? "#120c08" : "#8a2f12", 1) + '/><path d="M22 26C10 18-2 8-15-2.5M20 30C8 26-4 20-12.5 12M20 33C10 32 2 29-6 26" stroke="' + (L === 10 ? "#fffaf0" : GL) + '" stroke-width=".8" opacity=".75" fill="none"/>';
      back += '<g class="h-wing h-wl">' + wing + "</g>";
      back += '<g transform="translate(50 6) scale(-.62 .8)"><g class="h-wing h-wr" opacity=".85">' + wing + "</g></g>";
    }
    if (L >= 4) {
      back += '<path class="h-cape" d="M21 24C8.5 27.5 ' + (L >= 6 ? "0 46 1.5 64l6.2-5.2 5 6 4.4-6.2 4 4.2 2-10.5" : "3.5 46 4.5 62l6-4.2 5 4.2 4-4 3 2 1-10.2") + 'z" fill="url(#cp' + id + ')"' + ol + "/>";
      back += '<path class="h-cape" d="M19 30C13 36 9.5 46 9 56" stroke="#000" stroke-opacity=".28" stroke-width="1.2" fill="none"/>';
      if (dark) back += '<path class="h-flick" d="M2.5 62l2-6 3 4 2-7 3 6 2-5 3 5" stroke="' + G + '" stroke-width="1.4" fill="none"' + glow + "/>";
    }
    if (L === 3) back += '<path class="h-cape" d="M22 23.5c-5 1.5-8.5 5-10 10l4.2-1.4-1 4.4c3-3 5.5-6.5 7-11z" fill="' + O2 + '"' + ol + "/>";
    if (L === 1) back += '<path d="M19.4 25.5c-7 .6-9.4 7.5-7.2 12.2 2.2 3.6 7 3.4 9-.4z" fill="#6b5a45"' + ol + '/><path d="M14.4 29.5c1.4-1.4 3-2 5-2" stroke="#a2865f" stroke-width=".9" fill="none"/><path d="M19 25.5l3.6 7" stroke="#3d362e" stroke-width="1.2"/>';
    if (L >= 2) back += '<path d="M15 28.5c-.6-5 3.6-7.2 8.4-6v6z" fill="' + bm + '"' + ol + "/>";
    s += leg(31, "lB", L, v, id) + leg(24, "lA", L, v, id);
    s += '<path d="M19.6 40.2h14.8l1.4 6.4c-5.6 1.4-12 1.4-17.6 0z" fill="' + (L === 1 ? "url(#mcloth" + id + ")" : bm) + '"' + ol + "/>";
    if (L >= 2) s += '<path d="M23.4 40.6l-.6 6.2M27 40.8v6.6M30.6 40.6l.6 6.2" stroke="' + INK + '" stroke-opacity=".5" stroke-width=".8"/>';
    s += '<path d="M19.6 23.4c2.6-1.6 12.2-1.6 14.8 0l1.2 7-1.4 10.6H19.8l-1.4-10.6z" fill="' + (L === 1 ? "url(#mcloth" + id + ")" : bm) + '"' + ol + "/>";
    s += '<path d="M21.2 25.2c1.6-.8 4-1 6-.9" stroke="#fff" stroke-opacity=".55" stroke-width=".9" fill="none"/>';
    s += '<path d="M34.6 25c.6 2.4.6 6 .1 9.4" stroke="' + RIM + '" stroke-opacity=".5" stroke-width=".9" fill="none"/>';
    if (L === 1) s += '<path d="M24 23.6l3 4.2 3-4.2" stroke="#4f4233" stroke-width="1.1" fill="none"/><path d="M27 27.8v6" stroke="#4f4233" stroke-width=".8"/>';
    if (L === 2) s += '<path d="M22.6 26.5v12M31.4 26.5v12" stroke="#4f2e14" stroke-width=".9" stroke-dasharray="1.4 1.6"/><path d="M21 31.5h12" stroke="#4f2e14" stroke-width=".7"/>';
    if (L >= 3) {
      s += '<path d="M27 23.4v17" stroke="' + INK + '" stroke-opacity=".35" stroke-width=".8"/>';
      s += '<path d="M20.6 33.2c4 1.4 8.8 1.4 12.8 0M20.2 36.8c4.2 1.4 9.4 1.4 13.6 0" stroke="' + INK + '" stroke-opacity=".4" stroke-width=".8" fill="none"/>';
    }
    if (L === 4 || L === 5) s += '<path d="M23 27.6l4 4 4-4" stroke="' + (L === 4 ? G : "#fff") + '" stroke-width="1.6" fill="none"/><circle cx="27" cy="31.6" r="1.4" fill="' + (L === 4 ? G : "#ff5a3c") + '"' + st(INK, 0.6) + "/>";
    if (dark) s += '<path d="M27 25.4l-2 4 3 3-3 4 2 4M22 30l3 1M32 29l-3 2.5M23 40l3-1.5"' + st(v.lava, 1.2) + ' fill="none"' + glow + '/><circle cx="27" cy="31.5" r="1.6" fill="' + v.lava + '"' + glow + "/>";
    if (L === 10) s += '<circle cx="27" cy="31.4" r="3.4" fill="url(#mgold' + id + ')"' + st(GD, 0.9) + '/><path d="M27 26.4v1.6M27 34.8v1.6M22 31.4h1.6M30.4 31.4h1.6" stroke="' + GD + '" stroke-width="1.1"/>';
    s += '<path d="M19.7 39.2h14.6v2.6H19.7z" fill="' + (L <= 2 ? "#3f2815" : L === 10 ? "url(#mgold" + id + ")" : "#1d1f25") + '"' + ol + '/><rect x="25.4" y="38.8" width="3.4" height="3.4" rx=".6" fill="' + (L >= 4 ? "url(#mgold" + id + ")" : "#c9d2de") + '"' + st(INK, 0.6) + "/>";
    s += head3(L, v, id);
    s += shield(L, v, id);
    let arm = '<path d="M32.8 27.2L37 31.4 40.2 35" stroke="' + INK + '" stroke-width="5.2" fill="none"/><path d="M32.8 27.2L37 31.4 40.2 35" stroke="' + (L === 1 ? "#c9b493" : L === 2 ? "#9a5f2f" : "url(#m" + v.body + id + ")") + '" stroke-width="3.4" fill="none"/>';
    if (L >= 3) arm += '<circle cx="37" cy="31.4" r="1.7" fill="' + bm + '"' + st(INK, 0.7) + "/>";
    arm += sword(L, v, id);
    arm += '<circle cx="40.4" cy="35.2" r="2.3" fill="' + (L <= 1 ? "#e0aa7e" : L === 2 ? "url(#mleather" + id + ")" : bm) + '"' + ol + "/>";
    if (L >= 2) arm = '<path d="M29 22.6c4.4-2.8 9.4-1.6 10.4 3.4.4 2-1 3.2-2.7 2.8-1.6-.4-2.2-1.8-3.6-1.8h-4.1z" fill="' + bm + '"' + ol + "/>" + (L >= 3 ? '<path d="M30.6 22.4c3-1.2 6.4-.6 7.6 2" stroke="' + (v.lava || v.trim) + '" stroke-width="1"' + (v.lava ? glow : "") + ' fill="none"/>' : "") + (dark ? '<path d="M35 21.6l1.4-5.4 2.4 5z" fill="#3a3e48"' + st(INK, 0.8) + "/>" : "") + arm;
    s += '<g class="h-arm">' + arm + "</g>";
    if (L >= 5) s += [[2, 12], [52, 26], [6, 58], [50, 52], [-6, 34], [60, 8]].slice(0, L >= 8 ? 6 : 4).map((q, i) => '<path class="h-spark" style="animation-delay:-' + i * 0.3 + 's" d="M' + q[0] + " " + (q[1] - 2.5) + "v5M" + (q[0] - 2.5) + " " + q[1] + 'h5" stroke="' + G + '" stroke-width="1.4"/>').join("");
    if (dark) s += [[10, 56], [40, 50], [22, 20], [46, 40]].map((q, i) => '<circle class="h-ember" style="animation-delay:-' + i * 0.45 + 's" cx="' + q[0] + '" cy="' + q[1] + '" r="1.1" fill="' + G + '"/>').join("");
    const pet = opt.noPet ? "" : fox(L, id);
    return '<svg class="h-svg h-L' + L + '" viewBox="' + (opt.vb || "-30 -24 140 94") + '" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" overflow="visible">' + defs(id, L) + '<g class="h-bob">' + back + '<g class="h-body">' + s + "</g></g>" + pet + "</svg>";
  }
  function shadow(L) {
    return svg(L).replace('class="h-svg', 'class="h-svg h-shadow');
  }
  window.Hero2 = { svg, shadow, title: (L) => TITLES[L - 1], TITLES, MAX: 10 };
})();
