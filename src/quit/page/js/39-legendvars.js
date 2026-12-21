/* eslint-disable */
(() => {
  const host = document.querySelector("#p2 .v6-root");
  const M = window.MV;
  if (!host || !M || !window.V6) return;
  const mk = V6.mk;
  const nk = M.nk;
  const WORDS = ["Disagree strongly", "Disagree", "Neither", "Agree", "Agree strongly"];
  const BELIEFS = ["Nicotine helps me relax", "Nicotine helps me focus"];
  const nums = (cls, onPick, deco) => {
    const w = mk("div", "lv-nums " + (cls || ""));
    w.setAttribute("role", "radiogroup");
    const bs = [];
    for (let i = 1; i <= 5; i++) {
      const b = mk("button", "lv-n lv-n" + i);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", "false");
      b.setAttribute("aria-label", i + ", " + WORDS[i - 1]);
      b.append(mk("b", "", String(i)));
      if (deco) deco(b, i);
      b.onclick = () => {
        bs.forEach((x) => x.setAttribute("aria-checked", String(x === b)));
        if (onPick) onPick(i);
      };
      bs.push(b);
      w.append(b);
    }
    return w;
  };
  const screen = (legend, rowFn) => {
    const s2 = mk("div", "lv-scr harness-variant");
    s2.append(mk("p", "lv-kick", "Feelings · 1 of 7"), mk("h4", "", "What do you believe about nicotine?"));
    if (legend) s2.append(legend);
    BELIEFS.forEach((q, j) => {
      const r = mk("div", "lv-row");
      r.append(mk("p", "lv-q", q));
      rowFn(r, j);
      s2.append(r);
    });
    return s2;
  };
  const ends = (l, r) => {
    const e = mk("div", "lv-ends");
    e.append(mk("span", "", l), mk("span", "", r));
    return e;
  };
  const V = [{ n: 1, name: "Belief bar on top", how: 'Your idea. One bar across the top of the screen, from "Do not believe" on the left to "Fully believe" on the right, getting warmer. The numbers sit under it, lined up with the buttons below.', make: () => {
    const lg = mk("div", "lv-bar");
    lg.append(mk("div", "lv-grad"), ends("Do not believe", "Fully believe"));
    const t = mk("div", "lv-ticks");
    [1, 2, 3, 4, 5].forEach((i) => t.append(mk("span", "", String(i))));
    lg.append(t);
    return screen(lg, (r) => r.append(nums()));
  } }, { n: 2, name: "Words on the end buttons", how: 'No line to read first. The 1 button says "Not at all" under it, the 5 button says "Fully". The middle three stay plain numbers.', make: () => screen(null, (r) => r.append(nums("lv-tall", null, (b, i) => {
    if (i === 1) b.append(mk("small", "", "Not at all"));
    if (i === 5) b.append(mk("small", "", "Fully"));
  }))) }, { n: 3, name: "Buttons that warm up", how: 'The five buttons go from cool grey (1) to the brand orange (5), with one small arrow above the first belief: "believe it more". Colour does the explaining.', make: () => {
    const lg = mk("p", "lv-arrow", "Believe it more →");
    return screen(lg, (r) => r.append(nums("lv-warm")));
  } }, { n: 4, name: "Slider with 5 stops", how: 'Each belief is a track with five stops, "No" on the left and "Yes, fully" on the right. Tap a stop: the knob jumps there and the word shows on the right ("Agree").', make: () => screen(null, (r) => {
    const top = mk("div", "lv-sl");
    const word = mk("span", "lv-word", "Tap a stop");
    const tr = mk("div", "lv-track");
    const fill = mk("div", "lv-fill");
    tr.append(fill);
    const w = nums("lv-stops", (i) => {
      fill.style.width = (i - 1) * 20 + "%";
      word.textContent = WORDS[i - 1];
      tr.dataset.on = "1";
    });
    tr.append(w);
    top.append(tr);
    r.append(top, ends("No", "Yes, fully"), word);
  }) }, { n: 5, name: "Growing circles", how: "Five circles that get bigger from left to right. Bigger = you believe it more. One short line explains it once, at the top.", make: () => {
    const lg = mk("p", "lv-cap", "Bigger circle = you believe it more");
    return screen(lg, (r) => r.append(nums("lv-grow")));
  } }, { n: 6, name: "The word appears when you tap", how: 'No legend at all. Plain 1 to 5 buttons with only "No" and "Yes" at the ends; when you tap one, its meaning shows under it ("4 · Agree"), so you learn the scale by using it.', make: () => screen(null, (r) => {
    const said = mk("p", "lv-said", " ");
    r.append(nums("", (i) => {
      said.textContent = i + " · " + WORDS[i - 1];
    }), ends("No", "Yes"), said);
  }) }];
  const s = mk("section", "p2-sec");
  s.id = "v6-scale";
  s.append(mk("h2", "", "How the 1 to 5 scale looks: 6 designs"), mk("p", "p2-intro", `Your note on the line "1 = disagree strongly ... 5 = agree strongly": keep the numbers, but a cooler design, for example a bar on top with "do not believe" on the left and "fully believe" on the right. The flow above still shows today's line until you pick. Each small screen works: tap the numbers.`));
  const grid = mk("div", "p2-grid mv-grid");
  V.forEach((v) => {
    const c = mk("article", "p2-card");
    c.append(mk("h3", "", v.n + " · " + v.name), mk("p", "", v.how), v.make(), nk("v6-scale-" + v.n));
    grid.append(c);
  });
  s.append(grid, V6.pick("scale-pick", "Which scale design do we build into the flow?", V.map((v) => ({ k: String(v.n), label: v.n + " · " + v.name, sub: "" })), "", false), mk("p", "p2-lab", "Your note on the scale"), nk("v6-scale", true));
  const head3 = host.querySelector(".p2-head");
  if (head3) head3.after(s);
  else host.prepend(s);
  const jumps = host.querySelector(".p2-jumps");
  if (jumps) {
    const a = mk("a", "", "The 1 to 5 scale");
    a.href = "#v6-scale";
    jumps.prepend(a);
  }
})();
