/* eslint-disable */
window.MapVars = (() => {
  const host = document.getElementById("p2");
  if (!host || !window.Anim || !Anim2.parts) return {};
  const P = Anim2.parts, reduce = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const nk = (key, open) => {
    const d = $("div", "p2-nk");
    d.dataset.nk = key;
    if (open) d.setAttribute("data-nk-open", "");
    return d;
  };
  const CHEV = '<svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ADDS = [["Nicotine", "nicotine"], ["Alcohol", "drinking"], ["Weed", "weed"], ["Porn", "porn"], ["Gaming", "gaming"], ["Phone", "scrolling"], ["Gambling", "gambling"]];
  const btn = (cls, label, aria, fn) => {
    const b = $("button", cls);
    b.type = "button";
    if (typeof label === "string") b.textContent = label;
    else b.append(...label);
    if (aria) b.setAttribute("aria-label", aria);
    if (fn) b.onclick = fn;
    return b;
  };
  const svgEl2 = (html) => {
    const s = $("span", "mv-svg");
    s.innerHTML = html;
    return s;
  };
  const chevEl = () => svgEl2(CHEV);
  const groupName = (g) => g.name.replace(" (optional)", "");
  function buildMap(opts) {
    const m = $("div", "w-map"), z = $("div", "w-mapz");
    z.innerHTML = P.MAPSVG;
    m.append(z);
    if (opts.dim) z.append($("div", "hv-dim"));
    if (opts.road) z.insertAdjacentHTML("beforeend", '<svg class="hv-road" viewBox="0 0 360 470" preserveAspectRatio="none" aria-hidden="true"><path d="M82 388c60-40 120-40 180-70" stroke="var(--accent)" stroke-width="4" stroke-dasharray="1 10" stroke-linecap="round" fill="none"/></svg>');
    const hero = $("div", "w-mini");
    hero.innerHTML = heroSvg2(1, "w-");
    hero.style.left = "calc(" + P.LM[0].x / 360 * 100 + "% + 46px)";
    hero.style.top = (P.LM[0].y + 22) / 470 * 100 + "%";
    z.append(hero);
    GROUPS.forEach((g, gi) => {
      const lm = P.LM[gi], main = gi === 0;
      const p = $("button", "w-lm" + (main ? " w-main" : ""));
      p.type = "button";
      p.style.left = lm.x / 360 * 100 + "%";
      p.style.top = lm.y / 470 * 100 + "%";
      const pic = $("span", "w-pic");
      pic.innerHTML = P.ic(lm.pic);
      const nm = $("span", "w-nm", groupName(g));
      nm.append($("small", "", main ? "Start here" : g.tools.length + " tools"));
      p.append(pic, nm);
      if (main && opts.hv) decorate(p, pic, opts.hv);
      if (opts.onPlace && main) p.onclick = () => opts.onPlace(m, z);
      z.append(p);
    });
    return m;
  }
  function region(m, z, hv, back) {
    const g = GROUPS[0], lm = P.LM[0];
    m.classList.add("w-zoom");
    z.style.transformOrigin = lm.x / 360 * 100 + "% " + lm.y / 470 * 100 + "%";
    z.style.transform = "scale(2.3)";
    const r = $("div", "w-region"), n = g.tools.length, ys = g.tools.map((t, i) => 104 + i * (n > 4 ? 80 : 96));
    r.innerHTML = '<svg viewBox="0 0 360 470" preserveAspectRatio="none" aria-hidden="true"><path d="M' + ys.map((y, i) => (i % 2 ? 300 : 60) + " " + y).join("L") + '" stroke="#4a5361" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round" fill="none"/></svg>';
    const rh = $("div", "w-rh");
    rh.append(btn("", "← Map", "", () => {
      r.remove();
      m.classList.remove("w-zoom");
      z.style.transform = "";
    }), $("b", "", g.name));
    r.append(rh);
    g.tools.forEach((t, i) => {
      const main = t.id === "beliefs";
      const s = $("div", "w-spot" + (i % 2 ? " w-r" : "") + (main ? " w-main" : ""));
      s.style.top = ys[i] / 470 * 100 + "%";
      s.style[i % 2 ? "right" : "left"] = "8%";
      s.style.setProperty("--i", i);
      const dot = $("span", "w-dot");
      dot.innerHTML = P.TI()[t.id] || "";
      const lb = $("span", "w-lb");
      if (main) lb.append($("em", "", "Start here"));
      lb.append(document.createTextNode(t.name), $("small", "", "+40 XP"));
      s.append(dot, lb);
      if (main && hv) decorate(s, dot, hv);
      r.append(s);
    });
    m.append(r);
  }
  function decorate(wrap, pic, hv) {
    const add = (cls, parent) => {
      const e = $("i", cls);
      (parent || pic).append(e);
      return e;
    };
    if ([1, 2, 5, 7, 8, 10].includes(hv)) add("hv-ring");
    if (hv === 3) {
      add("hv-ring hv-r1");
      add("hv-ring hv-r2");
    }
    if (hv === 4) {
      add("hv-pulse");
      add("hv-pulse hv-p2");
    }
    if (hv === 9) for (let k = 0; k < 6; k++) {
      const s = add("hv-sp");
      s.style.setProperty("--a", k * 60 + "deg");
      s.style.animationDelay = k * 0.35 + "s";
    }
    if (hv === 5) wrap.append($("span", "hv-flag", "Start here"));
    if (hv === 8) wrap.append(svgEl2('<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 3v14M5 11l7 8 7-8" fill="none" stroke="var(--accent)" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'));
    if (hv === 8) wrap.lastChild.classList.add("hv-arrow");
  }
  function skeleton(st, stage) {
    const ph = $("div", "mv-ph");
    ph.setAttribute("data-testid", "phone");
    const h = $("div", "ahead");
    const row = $("div", "arow");
    const bk = btn("back", "←", "Back");
    const br = $("span", "brand");
    br.append(document.createTextNode("10K Days Club · "), $("b", "", "Quit " + st.it));
    row.append(bk, br);
    h.append(row);
    const body = $("div", "mv-body");
    if (stage === "tool") {
      const bars = $("div", "phases");
      bars.style.gridTemplateColumns = "repeat(7,minmax(0,1fr))";
      for (let k = 0; k < 7; k++) bars.append($("span", k < 2 ? "done" : k === 2 ? "on" : ""));
      h.append(bars);
      const pn = $("div", "phname");
      pn.append($("span", "crumb", "Menu"), document.createTextNode(" › "), $("b", "", "Beliefs"));
      h.append(pn);
      body.append($("p", "mv-kick", "Rate · 3 of 7"), $("h3", "", st.tile + " helps me relax"));
      const r5 = $("div", "r5");
      for (let i = 1; i <= 5; i++) r5.append($("span", "r5b", String(i)));
      body.append(r5, $("p", "mv-note", "1 = disagree strongly, 5 = agree strongly"));
    } else if (stage === "scene") {
      const sc = $("div", "mv-scene");
      const hero = $("div", "w-mini mv-hero");
      hero.innerHTML = heroSvg2(1, "w-");
      sc.append(hero, $("p", "mv-fire", "🔥"));
      body.append($("h3", "", "Why do you want to quit?"), sc, $("p", "mv-note", "Pick the reasons that are yours."));
    }
    ph.append(h, body);
    return { ph, h, row, br, body, bk };
  }
  const sheet = (c, kind, close) => {
    const s = $("div", "mv-sheet");
    s.setAttribute("role", "dialog");
    s.setAttribute("data-testid", "popup");
    if (kind === "menu") {
      s.append($("b", "", "Menu"), btn("mv-item", "Change what you're quitting", "", () => {
        close();
        c.open("list");
      }), btn("mv-item", "Start from the beginning", "", () => {
        c.st.tile = "Nicotine";
        c.st.it = "nicotine";
        close(true);
      }));
    } else {
      s.append($("b", "", "What are you quitting?"));
      const g = $("div", "mv-chips");
      ADDS.forEach(([t, it]) => g.append(btn("mv-c" + (c.st.tile === t ? " on" : ""), t, "", () => {
        c.st.tile = t;
        c.st.it = it;
        close(true);
      })));
      s.append(g, $("p", "mv-note", 'In the real flow this opens the "What do you want to quit?" screen.'));
    }
    const cx = btn("mv-x", "Close", "", () => close());
    cx.setAttribute("data-testid", "popup-close");
    s.append(cx);
    return s;
  };
  const NOW = () => document.createTextNode("");
  const LIKED_SW = [1, 4, 5];
  const SW = [{ n: 1, name: "Pill in the top bar", how: 'A small pill on the right of the top bar names what you quit and has a down arrow: "Nicotine ▾".', pro: "Says what you are quitting, one tap, nothing else needs explaining.", con: "Uses the right end of the bar.", go(c) {
    c.row.append(pill(c.st.tile, c));
  } }, { n: 2, name: "The title is the button", how: 'The words "10K Days Club · Quit nicotine" at the top get a small down arrow and become the button.', pro: "Takes no extra room at all.", con: "Nothing looks like a button, some people will not try it.", go(c) {
    const b = btn("brand mv-brandbtn", [document.createTextNode("10K Days Club · "), $("b", "", "Quit " + c.st.it), document.createTextNode(" "), chevEl()], "Change what you're quitting", () => c.open("list"));
    c.br.replaceWith(b);
  } }, { n: 3, name: "Swap icon with a word", how: 'Two small arrows (swap) on the right of the top bar, the word "Change" under them.', pro: "Tiny and the word explains it.", con: "Does not say what you quit now; the title does that.", go(c) {
    c.row.append(btn("mv-ico", [svgEl2('<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 8h13l-3-3M19 16H6l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'), $("small", "", "Change")], "Change what you're quitting", () => c.open("list")));
  } }, { n: 4, name: "Three-dots menu", how: `A "⋯" on the right of the top bar. It opens a short menu: change what you're quitting, start from the beginning.`, pro: "Room for other things later (settings, account).", con: "One extra tap, and hidden: some people never open it.", go(c) {
    c.row.append(btn("mv-ico mv-dots", "⋯", "Menu", () => c.open("menu")));
  } }, { n: 5, name: "Thin line under the bar", how: 'One thin line under the top bar: "Quitting nicotine" on the left, "Change" on the right.', pro: 'Always says what you are quitting and the word "Change" is there.', con: "A full extra line on every screen, about 26 px.", go(c) {
    const s = $("div", "mv-strip");
    s.append($("span", "", "Quitting " + c.st.it), btn("mv-link", "Change", "Change what you're quitting", () => c.open("list")));
    c.row.after(s);
  } }, { n: 6, name: "Round badge", how: "A round badge with the first letter (N) and a tiny arrow on the right of the top bar.", pro: "Small, friendly, like a profile picture.", con: 'A letter in a circle looks like an account button, not "change what I quit".', go(c) {
    c.row.append(btn("mv-badge", [$("b", "", c.st.tile[0]), chevEl()], "Quitting " + c.st.tile + ". Change", () => c.open("list")));
  } }, { n: 7, name: "Row of chips", how: "A slim row of seven small chips under the top bar: Nicotine, Alcohol, Weed and so on. The current one is outlined. One tap switches.", pro: "Shows everything you could pick, no menu to open.", con: "A full extra row (about 38 px); the opposite of small.", go(c) {
    const s = $("div", "mv-tabs");
    ADDS.forEach(([t, it]) => s.append(btn("mv-tab" + (c.st.tile === t ? " on" : ""), t, "", () => {
      c.st.tile = t;
      c.st.it = it;
      c.repaint();
    })));
    c.row.after(s);
  } }, { n: 8, name: "Footer line at the bottom", how: 'A small grey line at the very bottom of every screen: "Quitting nicotine · Change".', pro: "Out of the way, top of the screen is all content.", con: "Far from the title, and easy to miss.", go(c) {
    const f = $("div", "mv-foot");
    f.append($("span", "", "Quitting " + c.st.it + " · "), btn("mv-link", "Change", "Change what you're quitting", () => c.open("list")));
    c.ph.append(f);
  } }, { n: 9, name: "Pennant", how: "A little banner (pennant) hangs from the top bar on the right with the name on it, like a flag on the map.", pro: "Fits the map and the warrior; says what you quit.", con: "Looks like decoration, not a button.", go(c) {
    c.h.classList.add("mv-hrel");
    c.h.append(btn("mv-flag", c.st.tile, "Quitting " + c.st.tile + ". Change", () => c.open("list")));
  } }, { n: 10, name: "Compass", how: 'A small compass icon on the right of the top bar (the same one that sits in the corner of the map), the word "Change" under it.', pro: "Themed: you pick which way you go.", con: 'A compass does not say "change" by itself; the word has to.', go(c) {
    c.row.append(btn("mv-ico", [svgEl2('<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 6l2.6 6-2.6 6-2.6-6z" fill="var(--accent)" stroke="var(--accent)" stroke-width="1" stroke-linejoin="round"/></svg>'), $("small", "", "Change")], "Change what you're quitting", () => c.open("list")));
  } }];
  function pill(t, c) {
    return btn("mv-pill", [document.createTextNode(t + " "), chevEl()], "Quitting " + t + ". Change what you're quitting", () => c.open("list"));
  }
  function swPhone(v, getStage) {
    const st = { tile: "Nicotine", it: "nicotine" };
    const wrap = $("div", "mv-wrap");
    let shown = null;
    const c = { st, repaint, open(kind) {
      shown = shown === kind ? null : kind;
      repaint();
    } };
    function repaint() {
      const stage = getStage();
      const sk = skeleton(st, stage);
      Object.assign(c, sk);
      c.stage = stage;
      if (stage === "map") {
        sk.body.append($("h2", "", "Quit " + st.it), buildMap({}));
        const ls = $("button", "ghost w-aslist", "Show as a list");
        ls.type = "button";
        sk.body.append(ls);
      }
      v.go(c);
      wrap.append(sk.ph);
      sk.ph.querySelectorAll(".mv-pill, .mv-brandbtn, .mv-ico, .mv-badge, .mv-flag, .mv-link, .mv-tab").forEach((x) => x.setAttribute("data-testid", "addiction-btn"));
      sk.bk.setAttribute("data-testid", "back");
      if (shown) sk.ph.append(sheet(c, shown, (picked) => {
        shown = null;
        repaint();
      }));
      wrap.replaceChildren(sk.ph);
    }
    repaint();
    wrap.repaintSw = repaint;
    return wrap;
  }
  const HL2 = [{ n: 1, name: "Dashed ring, blinking", how: "Your idea: a dashed orange ring around the node that fades in and out.", pro: 'Clearly says "look here" without moving anything.', con: "Blinking for long can feel nagging; it stops after the first finished tool." }, { n: 2, name: "Dashed ring, marching", how: "The same dashed ring, but it slowly turns, like marching ants. It does not blink.", pro: "Calmer than blinking, still alive.", con: "Slow turning is easy to miss at a glance." }, { n: 3, name: "Two rings turning", how: "A solid orange node, with two dashed rings around it turning slowly in opposite directions (orange and gold).", pro: "Looks special, like a portal. Hard to miss.", con: "Busiest of the ten." }, { n: 4, name: "Radar pulse", how: "Round waves spread out from the node and fade, again and again.", pro: 'Very common in games for "tap here"; reads fast.', con: "Waves cross the neighbouring labels a little." }, { n: 5, name: 'Dashed ring and a "Start here" flag', how: 'The blinking dashed ring, plus an orange tag "START HERE" that bobs above the node.', pro: "Says it in words, no guessing.", con: "The tag covers a bit of the map above." }, { n: 6, name: "The road lights up", how: "No ring: the road from this place to the next one is drawn in moving orange dots, and the node keeps its soft glow.", pro: 'Shows the way as well, "then go on to Plan it".', con: "Weaker at pulling the eye to the node itself." }, { n: 7, name: "Spotlight", how: "The rest of the map dims, the node stays bright, with the blinking dashed ring.", pro: "The strongest focus; nothing else competes.", con: "The other four places look disabled at first." }, { n: 8, name: "Pointing arrow", how: "A bouncing arrow above the node pointing down, and a still dashed ring.", pro: 'Plain and quick: "this one".', con: "Looks like an ad if overdone; fine at this size." }, { n: 9, name: "Sparkles", how: "Six small gold stars twinkle around the node, with a soft gold glow.", pro: "Feels like treasure, fits the map.", con: 'Sparkle can read as "decoration" more than "start".' }, { n: 10, name: "Bigger and breathing", how: "The node is bigger and slowly swells and shrinks; the label under it becomes a solid orange tag.", pro: "No extra shapes, just more important.", con: "Pushes the neighbours' spacing a little." }];
  function hlPhone(v) {
    const st = { tile: "Nicotine", it: "nicotine" };
    const sk = skeleton(st, "map");
    const m = buildMap({ hv: v.n, dim: v.n === 7, road: v.n === 6, onPlace: (mm, z) => region(mm, z, v.n) });
    sk.body.append($("h2", "", "Quit " + st.it), m, $("p", "mv-note", 'Tap "Understand it" to see the highlight inside too.'));
    if (v.n === 7) sk.body.append($("p", "mv-hint", "You can start anywhere: tap any place."));
    sk.ph.classList.add("mv-h", "hv" + v.n);
    return sk.ph;
  }
  function render() {
    const root = $("div", "mv-root");
    const hd = $("div", "p2-head");
    hd.append($("p", "p2-k", "Part 2 · round 6"), $("h1", "", "The map: two changes"), $("p", "", "1: the change-addiction button (your three 👍 from v5 plus ten new ideas). 2: the map highlight (the five you marked, one pick). Tap the small phones: they work. Nothing above has changed yet."));
    const jumps = $("div", "p2-jumps");
    [["mv-sw", '1 · Move "Not nicotine?"'], ["mv-hl", "2 · Highlight the belief tool"]].forEach(([k, t]) => {
      const a = $("a", "", t);
      a.href = "#" + k;
      jumps.append(a);
    });
    hd.append(jumps);
    root.append(hd);
    const s1 = $("section", "p2-sec");
    s1.id = "mv-sw";
    s1.append($("h2", "", `1 · Where "Not nicotine? Change what you're quitting" goes`));
    s1.append($("p", "p2-intro", ``));
    s1.append($("p", "p2-mine", ``));
    let stage = "map";
    const phones = [];
    const tabs = $("div", "mv-stage");
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Show the ten ideas on");
    [["map", "The map"], ["tool", "Inside a tool"], ["scene", "A story screen"]].forEach(([k, t]) => {
      const b = btn("", t, "", () => {
        stage = k;
        [...tabs.children].forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        phones.forEach((p) => p.repaintSw());
      });
      b.setAttribute("aria-pressed", String(k === stage));
      tabs.append(b);
    });
    s1.append(tabs);
    const g1 = $("div", "p2-grid mv-grid");
    SW.filter((v) => v.n >= 11 || LIKED_SW.includes(v.n)).forEach((v) => {
      const card2 = $("article", "p2-card");
      const ph = swPhone(v, () => stage);
      phones.push(ph);
      card2.append($("h3", "", (v.n >= 11 ? "New " + (v.n - 10) + " · " : "Your 👍 · ") + v.name), $("p", "small v6-fam", v.family ? "Type of idea: " + v.family : "From v5, you liked it"), $("p", "", v.how), ph, $("p", "small", "Good: " + v.pro), $("p", "small", "Watch out: " + v.con), nk((v.n >= 11 ? "v6-sw-" : "v4-sw-") + v.n));
      g1.append(card2);
    });
    s1.append(g1, $("p", "p2-lab", "Your note on where the switcher goes (also: does it need to say what you quit now?)"), nk("v4-sw", true));
    root.append(s1);
    const s2 = $("section", "p2-sec");
    s2.id = "mv-hl";
    s2.append($("h2", "", "2 · Highlight the belief tool"));
    s2.append($("p", "p2-intro", 'You found ten too many to choose from ("difficult for me to choose"). So this time: only the five you marked (3, 5 and 10 with a 👍; 5, 7 and 8 "strong"; 10 "alive"), in a row from calm to loud, and one box to pick in. The belief tool is the first tool inside "Understand it", so the node you see on the map is "Understand it". Each phone has the highlight on that node, and tapping the node opens it so you can see the same highlight on the Beliefs tool itself. Today: a soft orange glow and the words "Start here". It goes away after the first finished tool (as now). If you reduce motion in your phone settings, the ring stays but does not move.'));
    s2.append($("p", "p2-mine", ""));
    const g2 = $("div", "p2-grid mv-grid");
    [10, 3, 8, 5, 7].map((n) => HL2.find((z) => z.n === n)).forEach((v) => {
      const card2 = $("article", "p2-card");
      card2.append($("h3", "", v.n + " · " + v.name), $("p", "", v.how), hlPhone(v), $("p", "small", "Good: " + v.pro), $("p", "small", "Watch out: " + v.con), nk("v4-hl-" + v.n));
      g2.append(card2);
    });
    s2.append(g2, V6.pick("hl-pick", "Which highlight do we build on the map?", [10, 3, 8, 5, 7].map((n) => {
      const v = HL2.find((z) => z.n === n);
      return { k: String(n), label: v.n + " · " + v.name, sub: v.how };
    }), ""), $("p", "p2-lab", "Your note on the highlight (mix two? stronger? weaker?)"), nk("v4-hl", true));
    root.append(s2);
    host.prepend(root);
  }
  window.MV = { SW, btn, svgEl: svgEl2, chevEl, ADDS, skeleton, buildMap, nk, sheet };
  return { render };
})();
