/* eslint-disable */
(function() {
  const O2 = "var(--accent)", G = "#ffc94d", GL = "#fff1bf", APP = "var(--app)", CARD = "var(--card)";
  const RM = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const wrap = (s, p) => '<svg viewBox="0 0 56 68" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" overflow="visible">' + s + "</svg>";
  const st = (c) => c ? ' stroke="' + c + '"' : "";
  const fl = (c) => c ? ' fill="' + c + '"' : "";
  function body(o, p) {
    let s = "";
    if (o.back) s += o.back;
    s += [24, 31].map((x, i) => '<g class="' + p + "leg " + p + (i ? "lB" : "lA") + '"><path d="M' + x + ' 44v15h5"' + st(o.leg) + "/>" + (o.boot ? '<path d="M' + x + ' 55.5v3.5h5" stroke="' + o.boot + '" stroke-width="4.4"/>' : "") + (o.knee ? '<path d="M' + (x - 2.2) + ' 50.5h4.4" stroke="' + o.knee + '" stroke-width="2.8"/>' : "") + "</g>").join("");
    s += '<rect x="19" y="24" width="16" height="21" rx="5"' + fl(o.torso || APP) + st(o.torsoLine) + "/>";
    s += o.chest || "";
    s += '<path d="M19.5 38h15" stroke="' + (o.belt || O2) + '"/>';
    s += o.shoulders || "";
    s += o.shield || "";
    s += '<circle cx="27" cy="14" r="8"' + fl(o.face || APP) + "/>";
    s += o.helm || "";
    s += '<circle class="' + p + 'eye" cx="31" cy="17.6" r="1.2" fill="currentColor" stroke="none"/>';
    s += '<g class="' + p + 'arm"' + (o.armT ? ' transform="' + o.armT + '"' : "") + '><path d="' + (o.armPath || "M33 28l7 7") + '"' + st(o.armC) + "/>" + (o.weapon || "") + "</g>";
    s += o.front || "";
    return s;
  }
  const sparks = (p, pts, c) => pts.map((q, i) => '<path class="' + p + 'spark" style="animation-delay:-' + i * 0.3 + 's" d="M' + q[0] + " " + (q[1] - 2.5) + "v5M" + (q[0] - 2.5) + " " + q[1] + 'h5" stroke="' + (c || G) + '" stroke-width="1.5"/>').join("");
  const halo = (p, r, c, op) => '<circle class="' + p + 'halo" cx="27" cy="33" r="' + r + '" fill="' + c + '" stroke="none" opacity="' + op + '"/>';
  const css = `
.wv-host{position:relative}
.wv-tag{position:absolute;left:50%;bottom:100%;transform:translateX(-50%);margin-bottom:6px;white-space:nowrap;z-index:9;pointer-events:none;
 font:800 13px/1.15 var(--f,system-ui);color:#121212;background:#ffc94d;border-radius:8px;padding:5px 9px;box-shadow:0 4px 14px rgba(0,0,0,.5);text-align:center}
.wv-tag small{display:block;font-weight:600;font-size:11px;opacity:.8}
.wv-tag.wv-in{animation:wv-tag 2.4s ease-out forwards}
@keyframes wv-tag{0%{opacity:0;transform:translate(-50%,8px) scale(.6)}12%{opacity:1;transform:translate(-50%,0) scale(1.08)}20%,85%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
.wv-ring{position:absolute;left:50%;top:55%;width:30px;height:30px;margin:-15px;border-radius:50%;border:3px solid #ffc94d;pointer-events:none;animation:wv-ring .8s ease-out forwards}
@keyframes wv-ring{from{opacity:1;transform:scale(.3)}to{opacity:0;transform:scale(6)}}
.wv-shine{position:absolute;inset:-6%;pointer-events:none;overflow:hidden;z-index:4;-webkit-mask:var(--wv-mask) center/contain no-repeat;mask:var(--wv-mask) center/contain no-repeat}
.wv-shine::after{content:"";position:absolute;top:-20%;bottom:-20%;width:40%;left:-60%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.85),transparent);animation:wv-sweep .7s .35s ease-in-out forwards}
@keyframes wv-sweep{to{left:120%}}
.wv-anim .wv-nw{animation:wv-dropin .55s cubic-bezier(.2,1.5,.4,1) both;transform-box:fill-box;transform-origin:50% 100%}
.wv-anim .wv-nw:nth-of-type(2n){animation-delay:.12s}.wv-anim .wv-nw:nth-of-type(3n){animation-delay:.24s}
@keyframes wv-dropin{from{opacity:0;transform:translateY(-22px) scale(1.4)}to{opacity:1;transform:none}}
.wv-anim .wv-rise{animation:wv-rise .8s cubic-bezier(.2,1.3,.4,1) both;transform-box:fill-box;transform-origin:50% 100%}
@keyframes wv-rise{from{opacity:0;transform:scaleY(0)}to{opacity:1;transform:none}}
.wv-pet{transform-box:fill-box;transform-origin:50% 100%}
.wv-anim .wv-pet{animation:wv-hop .45s ease-out 3}
@keyframes wv-hop{0%,100%{transform:none}45%{transform:translateY(-7px) scale(1.12)}}
.wv-ghost{transform-box:fill-box;transform-origin:50% 100%}
.wv-anim .wv-ghost{animation:wv-ghost 1.4s ease-in forwards}
@keyframes wv-ghost{from{opacity:.55}to{opacity:0;transform:translate(-6px,-10px) scale(.9)}}
@media (prefers-reduced-motion:reduce){.wv-tag.wv-in,.wv-anim .wv-nw,.wv-anim .wv-rise,.wv-anim .wv-pet,.wv-anim .wv-ghost{animation:none!important}.wv-shine,.wv-ring{display:none}}
`;
  if (!document.getElementById("wv-css")) {
    const t = document.createElement("style");
    t.id = "wv-css";
    t.textContent = css;
    document.head.appendChild(t);
  }
  function tag(host, big, small) {
    host.querySelectorAll(".wv-tag").forEach((e) => e.remove());
    const d = document.createElement("div");
    d.className = "wv-tag wv-in";
    d.setAttribute("role", "status");
    d.innerHTML = big + (small ? "<small>" + small + "</small>" : "");
    host.appendChild(d);
    setTimeout(() => d.remove(), RM() ? 2600 : 2400);
  }
  function swap(host, html) {
    host.classList.add("wv-host");
    host.classList.remove("wv-anim");
    const old = host.querySelector("svg");
    const t = document.createElement("div");
    t.innerHTML = html;
    const n = t.firstChild;
    if (old) old.replaceWith(n);
    else host.prepend(n);
    if (!RM()) {
      void host.offsetWidth;
      host.classList.add("wv-anim");
      setTimeout(() => host.classList.remove("wv-anim"), 1600);
    }
    return n;
  }
  function ring2(host) {
    if (RM()) return;
    const r = document.createElement("div");
    r.className = "wv-ring";
    host.appendChild(r);
    setTimeout(() => r.remove(), 850);
  }
  const pop = (el, from) => {
    if (RM() || !el.animate) return;
    el.style.transformOrigin = "50% 92%";
    el.animate([{ transform: "scale(" + (from || 0.6) + ")" }, { transform: "scale(1.15)", offset: 0.6 }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.2,1.4,.4,1)" });
  };
  const MAT = [{ n: "Cloth", c: "#8d939c", d: "#5b616b" }, { n: "Leather", c: "#b5733d", d: "#7a4a24" }, { n: "Iron", c: "#c9d2de", d: "#7c8696" }, { n: "Ember steel", c: "#ff6b35", d: "#b8461d" }, { n: "Gold", c: G, d: "#b9831f" }];
  function heroArmour(L, p) {
    p = p || "";
    const m = MAT[L - 1], nw = (lv) => L === lv ? ' class="wv-nw"' : "";
    const o = { torso: m.c, torsoLine: m.d, belt: m.d, face: APP };
    if (L === 1) {
      o.helm = '<path d="M18.6 16c-1-8 3.4-11.5 8.4-11.5s9.4 3.5 8.4 11.5l-2-1c0-5-2.400-7-6.400-7s-6.400 2-6.400 7z" fill="' + m.c + '" stroke="' + m.d + '" stroke-width="1.6"/>';
      o.weapon = '<path d="M40 35l8-19" stroke="#8b5a2b" stroke-width="3"/>';
      o.chest = '<path d="M24 26l3 4 3-4" stroke="' + m.d + '" stroke-width="1.6"/>';
    }
    if (L === 2) {
      o.helm = "<path" + nw(2) + ' d="M18.6 14a8.4 8.4 0 0 1 16.8 0z" fill="' + m.c + '" stroke="' + m.d + '"/>';
      o.chest = '<path d="M23 27v10M31 27v10" stroke="' + m.d + '" stroke-width="1.4" stroke-dasharray="1.5 2"/>';
      o.boot = m.d;
      o.shield = "<g" + nw(2) + '><circle cx="16" cy="35" r="7.5" fill="#8b5a2b" stroke="' + m.d + '"/><circle cx="16" cy="35" r="2.4" fill="#c9d2de" stroke="none"/></g>';
      o.weapon = "<path" + nw(2) + ' d="M40 35l9-22" stroke="#c9d2de" stroke-width="2.8"/><path d="M38 30.2l6.4 2.6" stroke="' + m.d + '" stroke-width="3"/>';
    }
    if (L >= 3) {
      const c = m.c, d = m.d, trim = L === 4 ? G : L === 5 ? GL : d;
      o.helm = "<path" + nw(3) + ' d="M18.6 15a8.4 8.4 0 0 1 16.8 0v4.500c0 1.500-1 2.500-2.500 2.500h-11.800c-1.500 0-2.500-1-2.500-2.500z" fill="' + c + '" stroke="' + d + '"/><path d="M26 17.6h8" stroke="#121212" stroke-width="2.6"/>';
      o.chest = L === 3 ? '<g stroke="' + d + '" stroke-width="1.2"><path d="M22 28h10M22 31.500h10M22 35h10"/></g>' : '<path d="M27 26v11" stroke="' + trim + '" stroke-width="2"/><path d="M23 29l4 4 4-4" stroke="' + trim + '" stroke-width="1.8"/>';
      o.shoulders = "<path" + nw(3) + ' d="M16.500 30c-.5-5.500 4-7.500 8.500-6.500v6.500z" fill="' + c + '" stroke="' + d + '" stroke-width="1.8"/><path d="M37.500 30c.5-5.500-4-7.500-8.500-6.500v6.500z" fill="' + c + '" stroke="' + d + '" stroke-width="1.8"/>';
      o.boot = c;
      o.knee = L >= 4 ? trim : null;
      o.shield = "<path" + nw(3) + ' d="M8.500 27h17v9c0 6.500-4.200 10.500-8.500 12.500C12.700 46.500 8.500 42.500 8.500 36z" fill="' + c + '" stroke="' + d + '"/><path d="M13 32.500l4 4 4-4" stroke="' + (L === 3 ? d : L === 4 ? "#fff" : "#b9831f") + '"/>';
      const blade = L === 5 ? G : "#e8eef6", w = L >= 4 ? 5 : 3.2;
      o.weapon = "<path" + (L === 5 ? ' class="' + p + 'glow"' : "") + ' d="M40 35l11.500-28" stroke="' + blade + '" stroke-width="' + w + '"/><path d="M36.300 29.800l9.400 3.800" stroke="' + (L >= 4 ? trim : d) + '" stroke-width="3.400"/>' + (L === 5 ? '<path class="' + p + 'flame" d="M51.500 8.500c-4.500-2.500-4-8 0-11.500 0 3.500 4.500 4.500 3.500 8.500-.5 2-1.700 3-3.500 3z" fill="' + GL + '" stroke="' + G + '" stroke-width="1.400"/>' : "");
      if (L === 4) o.helm += '<path class="' + p + 'plume" d="M34 8C31-2 17-2 14 9" stroke="' + G + '" stroke-width="4.200"/>';
      if (L === 5) o.helm += '<path class="' + p + 'glow" d="M19.500 7l1.500-5.500 3.500 3.800L27 0l2.500 5.300 3.500-3.800L34.500 7" stroke="' + G + '" fill="' + GL + '"/>';
    }
    let s = '<g class="' + p + 'bob">' + (L === 5 ? halo(p, 31, G, 0.13) : "") + body(o, p) + (L === 5 ? sparks(p, [[4, 12], [50, 24], [8, 60], [48, 52]]) : "") + "</g>";
    return wrap(s, p);
  }
  const SZ = [0.7, 0.8, 0.9, 1, 1.1];
  function heroGrow(L, p) {
    p = p || "";
    const k = SZ[L - 1];
    const o = { boot: "currentColor" };
    o.helm = '<path d="M18.6 14a8.4 8.4 0 0 1 16.8 0z" fill="' + O2 + '" stroke="' + O2 + '"/>' + (L >= 3 ? '<path class="' + p + 'plume" d="M' + (L >= 4 ? "34 8C31-2 17-2 14 9" : "27 5.500c-1-4-8-4-10 1") + '" stroke="' + O2 + '" stroke-width="' + (L >= 4 ? 4.2 : 2.4) + '"/>' : "");
    o.shoulders = L >= 2 ? '<path d="M17 29.500c-.4-5 3.600-7 8-6v6z" fill="' + CARD + '"/><path d="M37 29.500c.4-5-3.600-7-8-6v6z" fill="' + CARD + '"/>' : "";
    o.shield = '<circle cx="17" cy="35" r="' + (L >= 3 ? 8.5 : 7) + '" fill="' + CARD + '"/><circle cx="17" cy="35" r="3" fill="' + O2 + '" stroke="' + O2 + '"/>';
    const sw = [["M40 35l6 16", 2.6], ["M40 35l10-14", 2.8], ["M40 35l10.500-26", 3.2], ["M40 35l11.500-28", 4.4], ["M40 35l3-31", 5]][L - 1];
    o.weapon = "<path" + (L === 5 ? ' class="' + p + 'glow"' : "") + ' d="' + sw[0] + '" stroke="' + (L === 5 ? G : "currentColor") + '" stroke-width="' + sw[1] + '"/>';
    if (L === 5) {
      o.armT = "";
      o.weapon += "";
    }
    o.chest = L >= 3 ? '<path d="M23.500 29l3.500 3.500 3.500-3.500" stroke="' + O2 + '"/>' : "";
    if (L >= 3) o.back = '<path class="' + p + 'cape" d="M21 25C11 28 ' + (L >= 5 ? "2 46 4 62l6-5 5 5 4-5 2-4" : L >= 4 ? "5 44 6 59l6-4 5 4 2-8" : "8 40 10 52l9-5") + ' 3-23z" fill="' + O2 + '" stroke="' + O2 + '" opacity=".9"/>';
    let inner = body(o, p);
    if (L === 1) inner = '<g transform="rotate(9 27 44) translate(0 1)">' + inner + "</g>";
    const shadow = '<ellipse cx="28" cy="61.500" rx="' + (6 + L * 3) + '" ry="2" fill="#000" stroke="none" opacity=".45"/>';
    const aura = L >= 4 ? halo(p, L === 5 ? 33 : 26, L === 5 ? G : O2, L === 5 ? 0.16 : 0.1) : "";
    const ring22 = L === 5 ? '<circle class="' + p + 'halo" cx="27" cy="33" r="27" stroke="' + G + '" stroke-width="1" opacity=".35" fill="none"/>' : "";
    const t = "translate(28 61) scale(" + k + ") translate(-28 -61)";
    return wrap(shadow + '<g class="' + p + 'bob">' + aura + ring22 + '<g transform="' + t + '">' + inner + "</g>" + (L === 5 ? sparks(p, [[4, 14], [52, 30], [6, 50], [50, 50]]) : "") + "</g>", p);
  }
  const CLS = ["Recruit", "Squire", "Knight", "Paladin", "Champion"];
  function heroClass(L, p) {
    p = p || "";
    const o = {};
    if (L === 1) {
      o.helm = '<path d="M19 12c1-6 6-8 10-7 4 0 7 3 6.500 7-2-2-3-1.500-4.500-.5-1-2-3-2.500-5-1-2-1.500-4-1-7 1.500z" fill="currentColor" stroke="currentColor" stroke-width="1.400"/>';
      o.back = '<path d="M17 26c-6 1-8 7-6 12 2 3 7 3 9 0" fill="#6b5a45" stroke="#6b5a45"/>';
      o.weapon = '<path d="M40 35l6-15" stroke="#8b5a2b" stroke-width="3.400"/><circle cx="46.500" cy="18.500" r="3" fill="#8b5a2b" stroke="#8b5a2b"/>';
      o.torso = "#3a3f48";
    }
    if (L === 2) {
      o.helm = '<path d="M18.600 14a8.400 8.400 0 0 1 16.800 0z" fill="#b5733d" stroke="#b5733d"/><path d="M17 14.500h20" stroke="#7a4a24" stroke-width="2"/>';
      o.shield = '<circle cx="17" cy="35" r="6" fill="' + CARD + '"/><circle cx="17" cy="35" r="2.400" fill="' + O2 + '" stroke="' + O2 + '"/>';
      o.weapon = '<path d="M43 63L43 2" stroke="#a87a4d" stroke-width="2.400"/><path d="M43 -4l3 7h-6z" fill="#e8eef6" stroke="#e8eef6" stroke-width="1.400"/><path d="M40.500 8h5" stroke="' + O2 + '" stroke-width="2.400"/>';
      o.armT = "";
      o.boot = "currentColor";
    }
    if (L === 3) {
      o.helm = '<path d="M18.600 15a8.400 8.400 0 0 1 16.800 0v4.500c0 1.500-1 2.500-2.500 2.500H21.100c-1.500 0-2.500-1-2.500-2.500z" fill="#c9d2de" stroke="#7c8696"/><path d="M26 17.600h8" stroke="#121212" stroke-width="2.600"/><path class="' + p + 'plume" d="M27 6.500c-1-5-9-5-11 1" stroke="' + O2 + '" stroke-width="3"/>';
      o.shoulders = '<path d="M17 29.500c-.4-5 3.600-7 8-6v6z" fill="' + CARD + '"/><path d="M37 29.500c.4-5-3.600-7-8-6v6z" fill="' + CARD + '"/>';
      o.shield = '<path d="M8.500 27h17v9c0 6.500-4.200 10.500-8.500 12.500C12.700 46.500 8.500 42.500 8.500 36z" fill="' + CARD + '"/><path d="M13 32.500l4 4 4-4" stroke="' + O2 + '"/>';
      o.weapon = '<path d="M40 35l10.500-26" stroke-width="3.200"/><path d="M37 29.800l8.400 3.400" stroke="' + O2 + '" stroke-width="3.200"/>';
      o.boot = "currentColor";
    }
    if (L === 4) {
      o.helm = '<path d="M18.600 15a8.400 8.400 0 0 1 16.800 0v4.500c0 1.500-1 2.500-2.500 2.500H21.100c-1.500 0-2.500-1-2.500-2.500z" fill="#e8eef6" stroke="#9aa6b5"/><path d="M26 17.600h8" stroke="#121212" stroke-width="2.600"/><path d="M27 6.600V1.500M24.500 3.500h5" stroke="' + G + '" stroke-width="2"/>';
      o.shoulders = '<circle cx="19" cy="26.500" r="5.500" fill="#e8eef6" stroke="#9aa6b5"/><circle cx="35" cy="26.500" r="5.500" fill="#e8eef6" stroke="#9aa6b5"/>';
      o.chest = '<path d="M22 31h10v12l-5 3-5-3z" fill="' + O2 + '" stroke="' + O2 + '"/><circle cx="27" cy="36" r="2.200" fill="' + G + '" stroke="none"/>';
      o.shield = '<rect x="5.500" y="25" width="14" height="25" rx="3" fill="' + CARD + '" stroke="#e8eef6"/><path d="M12.500 30v15M8.500 35.500h8" stroke="' + G + '" stroke-width="2.400"/>';
      o.weapon = '<path d="M40 35l9-26" stroke="#a87a4d" stroke-width="2.800"/><rect x="43" y="1" width="13" height="8.500" rx="1.500" transform="rotate(19 49.500 5.250)" fill="#e8eef6" stroke="#9aa6b5" stroke-width="1.800"/>';
      o.boot = "#e8eef6";
      o.knee = G;
    }
    if (L === 5) {
      o.back = '<path class="' + p + 'cape" d="M21 25C9 28 4 46 5 61l6-4 5 4 4-4 4 3 1-12z" fill="' + G + '" stroke="' + G + '" opacity=".9"/>';
      o.helm = '<path d="M18.600 15a8.400 8.400 0 0 1 16.800 0v4.500c0 1.500-1 2.500-2.500 2.500H21.100c-1.500 0-2.500-1-2.500-2.500z" fill="' + G + '" stroke="#b9831f"/><path d="M26 17.600h8" stroke="#121212" stroke-width="2.600"/><path class="' + p + 'glow" d="M18 11c-6-1-9-5-9-9 4 1 7 3 9 6M36 11c6-1 9-5 9-9-4 1-7 3-9 6" stroke="' + G + '" fill="' + APP + '" stroke-width="1.800"/>';
      o.shoulders = '<path d="M16 30c-.5-6 4-8.500 9-7v7z" fill="' + G + '" stroke="#b9831f" stroke-width="1.800"/><path d="M38 30c.5-6-4-8.500-9-7v7z" fill="' + G + '" stroke="#b9831f" stroke-width="1.800"/>';
      o.chest = '<path d="M23.500 29l3.500 3.500 3.500-3.500M23.500 34l3.500 3.500 3.500-3.500" stroke="' + G + '"/>';
      o.armPath = "M33 28l7-5";
      o.weapon = '<path class="' + p + 'glow" d="M41 22l5-26" stroke="' + G + '" stroke-width="5.400"/><path d="M41.800 18.500l4-21" stroke="' + GL + '" stroke-width="1.300"/><path d="M36 20.500l10.500 2" stroke="#b9831f" stroke-width="3.400"/><path d="M40.500 24.500l-.6 3" stroke="#b9831f" stroke-width="3"/>';
      o.boot = G;
      o.knee = G;
    }
    const s = '<g class="' + p + 'bob">' + (L === 5 ? halo(p, 31, G, 0.13) : "") + body(o, p) + (L === 5 ? sparks(p, [[50, 24], [6, 64], [50, 54]]) : "") + "</g>";
    return wrap(s, p);
  }
  const PET = ["a spark", "a little flame", "a fox cub", "a young fox", "a fire fox"];
  function pet(L, p) {
    const x = 47, g = 62;
    if (L === 1) return '<g class="wv-pet"><circle cx="' + x + '" cy="' + (g - 4) + '" r="4.500" fill="' + O2 + '" stroke="none" opacity=".25"/><circle class="' + p + 'flame" cx="' + x + '" cy="' + (g - 4) + '" r="2.400" fill="' + O2 + '" stroke="' + G + '" stroke-width="1"/></g>';
    if (L === 2) return '<g class="wv-pet"><path class="' + p + 'flame" d="M' + x + " " + (g - 15) + 'c-4 4-6.500 7-6.500 10a6.500 6.500 0 0 0 13 0c0-3-2.500-6-6.500-10z" fill="' + O2 + '" stroke="' + G + '" stroke-width="1.200"/><circle cx="' + (x - 2) + '" cy="' + (g - 6) + '" r="1" fill="#121212" stroke="none"/><circle cx="' + (x + 2) + '" cy="' + (g - 6) + '" r="1" fill="#121212" stroke="none"/></g>';
    const k = [0, 0, 0.62, 0.82, 1.02][L - 1], tail = L === 5 ? G : O2;
    const fox = '<path class="' + p + 'cape" d="M6 14c6 1 9-4 8-10 4 3 5 9 1 13" fill="' + tail + '" stroke="' + tail + '" stroke-width="1.400"/>' + (L === 5 ? '<path class="' + p + 'flame" d="M14 4c-2-3-1-6 1-8 0 2 3 3 2 6z" fill="' + GL + '" stroke="' + G + '" stroke-width="1"/>' : "") + '<ellipse cx="0" cy="12" rx="8" ry="6.500" fill="' + O2 + '" stroke="' + O2 + '" stroke-width="1"/><path d="M-5 17v4M4 17v4" stroke="' + O2 + '" stroke-width="2.600"/><path d="M-6 9a3 3 0 0 0 4 3" stroke="#fff1e6" stroke-width="2.200"/><circle cx="-7" cy="3" r="6" fill="' + O2 + '" stroke="' + O2 + '" stroke-width="1"/><path d="M-12 0l-1-8 5 4zM-5 -3l2-7 2 6z" fill="' + O2 + '" stroke="' + O2 + '" stroke-width="1.200"/><path d="M-13 5l-3 1.500 3 1" fill="#fff1e6" stroke="#fff1e6" stroke-width="1.200"/><circle cx="-9" cy="2.500" r="1.100" fill="#121212" stroke="none"/>' + (L >= 4 ? '<path d="M-3 7.500l-6.500 2.500" stroke="' + G + '" stroke-width="1.600"/>' : "");
    return '<g class="wv-pet"><g transform="translate(' + (x + 1) + " " + (g - 21 * k) + ") scale(" + k + ')">' + (L === 5 ? '<circle class="' + p + 'halo" cx="0" cy="8" r="17" fill="' + G + '" stroke="none" opacity=".14"/>' : "") + fox + "</g></g>";
  }
  function heroPet(L, p) {
    p = p || "";
    const o = { boot: "currentColor" };
    o.helm = '<path d="M18.600 14a8.400 8.400 0 0 1 16.800 0z" fill="' + O2 + '" stroke="' + O2 + '"/><path class="' + p + 'plume" d="M27 5.500c-1-4-8-4-10 1" stroke="' + O2 + '"/>';
    o.shoulders = '<path d="M17 29.500c-.4-5 3.600-7 8-6v6z" fill="' + CARD + '"/><path d="M37 29.500c.4-5-3.600-7-8-6v6z" fill="' + CARD + '"/>';
    o.shield = '<circle cx="17" cy="35" r="8" fill="' + CARD + '"/><circle cx="17" cy="35" r="3" fill="' + O2 + '" stroke="' + O2 + '"/>';
    o.weapon = '<path d="M40 35l10.500-26" stroke-width="3.200"/><path d="M37 29.800l8.400 3.400" stroke="' + O2 + '" stroke-width="3.200"/>';
    return wrap('<g class="' + p + 'bob"><g transform="translate(-5 6.500) scale(.88)">' + body(o, p) + "</g></g>" + pet(L, p) + (L === 5 ? sparks(p, [[54, 30], [36, 52]]) : ""), p);
  }
  const CAMP = ["bare ground", "a campfire", "a tent", "a banner and a fence", "a tower at sunrise"];
  function heroCamp(L, p) {
    p = p || "";
    const nw = (lv, extra) => ' class="' + (L === lv ? "wv-nw " : "") + (extra || "") + '"';
    let bg = "";
    if (L === 5) bg += "<path" + nw(5, "wv-rise") + ' d="M-4 63a32 32 0 0 1 64 0z" fill="' + G + '" stroke="none" opacity=".16"/><path d="M-4 63a32 32 0 0 1 64 0" stroke="' + G + '" stroke-width="1" opacity=".5"/>';
    else bg += '<circle cx="9" cy="7" r="1" fill="#a3abb8" stroke="none"/><circle cx="47" cy="4" r=".8" fill="#a3abb8" stroke="none"/><circle cx="33" cy="9" r=".7" fill="#a3abb8" stroke="none" opacity=".7"/>';
    if (L >= 5) bg += "<g" + nw(5, "wv-rise") + '><path d="M41 63V30h13v33" fill="#2a2f39" stroke="#6d7785" stroke-width="1.600"/><path d="M40 30v-4h3v2h3v-2h3v2h3v-2h3v4z" fill="#2a2f39" stroke="#6d7785" stroke-width="1.600"/><path d="M45 63v-7a2.500 2.500 0 0 1 5 0v7" fill="#121212" stroke="#6d7785" stroke-width="1.400"/><path d="M47.500 26V15" stroke="#a3abb8" stroke-width="1.400"/><path class="' + p + 'cape" d="M47.500 15h7l-2 2.500 2 2.500h-7z" fill="' + G + '" stroke="' + G + '" stroke-width="1.200"/></g>';
    if (L >= 3) bg += "<g" + nw(3) + '><path d="M-2 63L10 42l12 21z" fill="#3a3f48" stroke="#6d7785" stroke-width="1.600"/><path d="M10 42v21M10 52l-4 11h8z" fill="#121212" stroke="#6d7785" stroke-width="1.400"/></g>';
    if (L >= 4) bg += "<g" + nw(4) + '><path d="M54 63V26" stroke="#a3abb8" stroke-width="1.400"/><path class="' + p + 'cape" d="M54 26h-10l3 3.500-3 3.500h10z" fill="' + O2 + '" stroke="' + O2 + '" stroke-width="1.200"/><path d="M-1 63v-8M2.500 63v-9M6 63v-8" stroke="#8b5a2b" stroke-width="1.600"/><path d="M-1 57.500h7" stroke="#8b5a2b" stroke-width="1.200"/></g>';
    let ground = '<path d="M-4 63.500h64" stroke="' + (L >= 3 ? "#4a5361" : "#323a46") + '" stroke-width="1.600"/>';
    if (L === 1) ground += '<path d="M47 63v-6l-2-3M47 59l3-3" stroke="#5b616b" stroke-width="1.400"/><path d="M6 63.500c1-2 3-2 4 0" stroke="#5b616b" stroke-width="1.400"/>';
    if (L >= 2 && L < 5) ground += "<g" + nw(2) + '><path d="M41 63l9-3M41 60l9 3" stroke="#8b5a2b" stroke-width="1.600"/><path class="' + p + 'flame" d="M45.500 60c-3-2-3.500-5.500-.5-9 0 2.500 3.500 3 3 6-.3 2-1 3-2.500 3z" fill="' + O2 + '" stroke="' + G + '" stroke-width="1"/></g>';
    if (L === 5) ground += '<g><path d="M33 63l8-2.500M33 60.500l8 2.500" stroke="#8b5a2b" stroke-width="1.400"/><path class="' + p + 'flame" d="M37 60.500c-2.500-1.700-3-4.700-.4-7.700 0 2.100 3 2.600 2.600 5.100-.3 1.700-.9 2.600-2.200 2.600z" fill="' + O2 + '" stroke="' + G + '" stroke-width="1"/></g>';
    const o = { boot: "currentColor" };
    o.helm = '<path d="M18.600 14a8.400 8.400 0 0 1 16.800 0z" fill="' + O2 + '" stroke="' + O2 + '"/><path class="' + p + 'plume" d="M27 5.500c-1-4-8-4-10 1" stroke="' + O2 + '"/>';
    o.shield = '<circle cx="17" cy="35" r="8" fill="' + CARD + '"/><circle cx="17" cy="35" r="3" fill="' + O2 + '" stroke="' + O2 + '"/>';
    o.weapon = '<path d="M40 35l10.500-26" stroke-width="3.200"/><path d="M37 29.800l8.400 3.400" stroke="' + O2 + '" stroke-width="3.200"/>';
    const hx = L >= 5 ? -2 : 2;
    const hero = '<g class="' + p + 'bob"><g transform="translate(' + (hx + 7) + ' 17) scale(.72)">' + body(o, p) + "</g></g>";
    return wrap(bg + ground + hero, p);
  }
  window.WV = [{ n: 1, name: "Armour tiers", family: "Gear that stacks (materials)", how: "Each level is a new material on every piece: cloth, leather, iron, ember steel, gold. The whole body changes colour, so a glance tells the level.", good: "Most readable at 34 px on the map: the colour of the whole figure is the level. Classic RPG language every gamer knows.", watch: "", tiers: MAT.map((m) => m.n), hero: heroArmour, upMoment(host, L) {
    const n = swap(host, heroArmour(L, "w-"));
    pop(n, 0.85);
    if (!RM()) {
      const sh = document.createElement("div");
      sh.className = "wv-shine";
      sh.style.setProperty("--wv-mask", 'url("data:image/svg+xml,' + encodeURIComponent(heroArmour(L, "").replace(/var\(--[a-z]+\)/g, "#000")) + '")');
      host.appendChild(sh);
      setTimeout(() => sh.remove(), 1300);
    }
    tag(host, MAT[L - 1].n + " armour", "Level " + L);
  } }, { n: 2, name: "", family: "Body and silhouette", how: "", good: "It tells the quit story without words: from slumped to standing tall. Posture reads even when colours do not.", watch: "On the map the level-1 hero is tiny (about 24 px tall); the slump may read as 'sad', which could feel like a judgement on day 1.", tiers: ["Slumped", "Standing", "Ready", "Proud", "Shining"], hero: heroGrow, upMoment(host, L) {
    const n = swap(host, heroGrow(L, "w-"));
    if (!RM() && n.animate) {
      n.style.transformOrigin = "50% 90%";
      n.animate([{ transform: "scale(" + (SZ[L - 2] || 0.7) / SZ[L - 1] + ")" }, { transform: "scale(1.12)", offset: 0.65 }, { transform: "none" }], { duration: 900, easing: "cubic-bezier(.3,1.3,.4,1)" });
    }
    ring2(host);
    tag(host, "", "Level " + L);
  } }, { n: 3, name: "Class evolution", family: "A new class each level", how: "Recruit (club and sack), Squire (tall spear), Knight (sword and kite shield), Paladin (war hammer, tower shield), Champion (great sword raised high, gold cape, winged helm).", good: "", watch: "Five drawings to keep in one style; the Champion's raised sword sticks out of the top of the box (fine in the scene, may touch labels on the map).", tiers: CLS, hero: heroClass, upMoment(host, L) {
    const old = host.querySelector("svg");
    const go3 = () => {
      const n = swap(host, heroClass(L, "w-"));
      if (!RM() && n.animate) n.animate([{ filter: "brightness(0) invert(1)", transform: "scale(1.2)" }, { filter: "none", transform: "none" }], { duration: 650, easing: "ease-out" });
      ring2(host);
      tag(host, (CLS[L - 2] || "") + " &rarr; " + CLS[L - 1], "Level " + L);
    };
    if (RM() || !old || !old.animate) return go3();
    old.animate([{ filter: "none" }, { filter: "brightness(0) invert(1)", transform: "scale(.85)" }], { duration: 300, fill: "forwards" }).onfinish = go3;
  } }, { n: 4, name: "Ember the fox", family: "A companion that grows", how: "", good: "", watch: "At 34 px the spark and the flame (levels 1-2) are only a few pixels; the change shows from level 3. The hero himself never changes.", tiers: PET, hero: heroPet, upMoment(host, L) {
    swap(host, heroPet(L, "w-"));
    ring2(host);
    tag(host, "Ember grew", "Now " + PET[L - 1]);
  } }, { n: 5, name: "The camp grows", family: "Environment and story", how: "The ground around him builds up: bare ground and a dead twig, then a campfire, a tent, a banner and a fence, and at the top a tower at sunrise.", good: "Tells 'you are building a new life' rather than 'you are stronger'. Pieces drop in one by one, so the new part is obvious.", watch: "The hero is smaller (72%) to make room, and five layers of scenery are busy on the 34 px map; best only in the big scene.", tiers: CAMP, hero: heroCamp, upMoment(host, L) {
    swap(host, heroCamp(L, "w-"));
    tag(host, "Your camp grew", "New: " + CAMP[L - 1]);
  } }];
})();
