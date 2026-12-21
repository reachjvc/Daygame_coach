/* eslint-disable */
window.V6Parts = (() => {
  const host = document.getElementById("p2");
  const M = window.MV;
  if (!host || !M || !window.V6 || !window.Anim || !Anim2.parts) return {};
  const { btn, skeleton, buildMap, nk } = M;
  const mk = V6.mk;
  const P = Anim2.parts;
  const section = (id, title, intro) => {
    const s = mk("section", "p2-sec");
    s.id = id;
    s.append(mk("h2", "", title));
    if (intro) s.append(mk("p", "p2-intro", intro));
    return s;
  };
  const card2 = (title, fam, how, ph, good, watch, key) => {
    const c = mk("article", "p2-card");
    c.append(mk("h3", "", title));
    if (fam) c.append(mk("p", "small v6-fam", fam));
    c.append(mk("p", "", how));
    if (ph) c.append(ph);
    if (good) c.append(mk("p", "small", "Good: " + good));
    if (watch) c.append(mk("p", "small", "Watch out: " + watch));
    if (key) c.append(nk(key));
    return c;
  };
  const root = mk("div", "mv-root v6-root");
  const hd = mk("div", "p2-head");
  hd.append(mk("p", "p2-k", "Part 2 · round 6"), mk("h1", "", 'XP, the warrior, "why", and less time'), mk("p", "", ``));
  const jumps = mk("div", "p2-jumps");
  [["v6-xp", "XP across addictions"], ["v6-wv", "Warrior upgrade"], ["v6-why", 'A "why" button'], ["v6-time", "Less total time"], ["v6-save", "Save your data"]].forEach(([k, t]) => {
    const a = mk("a", "", t);
    a.href = "#" + k;
    jumps.append(a);
  });
  hd.append(jumps);
  root.append(hd);
  const X = D.v6.xp;
  const sx = section("v6-xp", "XP across addictions: does it make sense?", "Your to-do: look through whether the XP makes sense across addictions. I measured it on the flow above. Every addiction gets the same XP for the same things: " + X.base + " before the tools, then " + X.perTool + ' for each finished tool. The top level is always "every tool done". Source: ' + X.source);
  const tb = mk("table", "v6-tab");
  const th = mk("tr");
  ["Addiction", "Tools open", "Soon", "XP when you reach the menu", "XP with every tool done"].forEach((t) => th.append(mk("th", "", t)));
  tb.append(th);
  X.rows.forEach((r) => {
    const tr = mk("tr");
    [r.add, r.live, r.soon, X.base + " (Lv 2)", X.base + X.perTool * r.live].forEach((t) => tr.append(mk("td", "", String(t))));
    tb.append(tr);
  });
  sx.append(tb);
  sx.append(mk("p", "p2-mine", ""));
  sx.append(V6.pick("xp-pick", "How should XP work across addictions?", [{ k: "flat", label: "Keep it: 40 per tool for everyone", sub: "Simple. Top level = every tool done (660 for nicotine, 580 for the rest). Nicotine users take longer to the top." }, { k: "same-top", label: "Same top for everyone: the XP per tool is scaled so every addiction ends on 660", sub: "Fair on the road, but the other six would earn 47 per tool, an odd number a user can see." }, { k: "by-effort", label: "Pay by effort: short tools 20, medium 40, long 60", sub: "A 1-minute craving tool no longer pays like a 5-minute tool. Needs a list of which tool is short or long (my minute labels are guesses, not measured)." }], ""));
  sx.append(nk("v6-xp", true));
  root.append(sx);
  const sw = section("v6-wv", "Warrior upgrade: 5 variants", ``);
  const WV = window.WV || [];
  const grid = mk("div", "p2-grid mv-grid");
  WV.forEach((v) => {
    const row = mk("div", "wv-row");
    [1, 2, 3, 4, 5].forEach((L) => {
      const cell = mk("div", "wv-cell");
      cell.append(mk("b", "", "Lv " + L));
      const b1 = mk("div", "wv-h64");
      b1.innerHTML = v.hero(L, "w-");
      const b2 = mk("div", "wv-h34");
      b2.innerHTML = v.hero(L, "w-");
      cell.append(b1, b2, mk("i", "", v.tiers && v.tiers[L - 1] || ""));
      row.append(cell);
    });
    const stage = mk("div", "wv-stagebox");
    const st2 = mk("div", "wv-stage");
    const hold = mk("div", "wv-hold");
    hold.innerHTML = v.hero(1, "w-");
    st2.append(hold);
    const ctl = mk("div", "wv-ctl");
    const now = mk("span", "", "Level 1");
    const go3 = btn("wv-go", "+1 level", "", () => {
      let L = Number(hold.dataset.l || 1);
      if (L >= 5) {
        L = 1;
        hold.innerHTML = v.hero(1, "w-");
      } else {
        L++;
        v.upMoment(hold, L);
      }
      hold.dataset.l = L;
      now.textContent = "Level " + L + (L === 5 ? " (tap: back to 1)" : "");
    });
    ctl.append(go3, now);
    stage.append(st2, ctl);
    const ph = mk("div", "");
    ph.append(row, stage);
    grid.append(card2(v.n + " · " + v.name, "Type of idea: " + v.family, v.how, ph, v.good, v.watch, "v6-wv-" + v.n));
  });
  sw.append(grid, V6.pick("wv-pick", "Which upgrade style do we build? (you can pick several to combine)", WV.map((v) => ({ k: String(v.n), label: v.n + " · " + v.name, sub: v.family })), "", true), mk("p", "p2-lab", "Your note on the warrior"), nk("v6-wv", true));
  root.append(sw);
  const st0 = { tile: "Nicotine", it: "nicotine" };
  const mapPhone = (extra) => {
    const sk = skeleton(st0, "map");
    const m = buildMap({});
    sk.body.append(mk("h2", "", "Quit nicotine"), m);
    const z = m.querySelector(".w-mapz");
    sk.ph.querySelector(".mv-body").style.position = "relative";
    const o = extra && extra(sk, m, z);
    return sk.ph;
  };
  const sheetIn = (ph, title, lines, close) => {
    ph.querySelector(".mv-sheet")?.remove();
    const s = mk("div", "mv-sheet");
    s.setAttribute("data-testid", "popup");
    s.append(mk("b", "", title));
    lines.forEach(([b, t]) => {
      const p = mk("p", "v6-sl");
      if (b) p.append(mk("b", "", b + " "));
      p.append(document.createTextNode(t));
      s.append(p);
    });
    const x = btn("mv-x", "Close", "", () => s.remove());
    x.setAttribute("data-testid", "popup-close");
    s.append(x);
    ph.append(s);
    return s;
  };
  const lm = (i) => P.LM[i];
  const WHYS = [{ name: 'The "?" in the top bar', fam: "top bar · one short panel · on tap", how: 'A round "?" right of "Quit nicotine". It opens a short panel with three rows: understand, plan, do.', good: "Hidden until asked, always in the same place; nothing added to the map.", watch: 'A "?" is easy to miss; the panel must stay three lines or it becomes the wall of text you cut.', mock: () => mapPhone((sk) => {
    const q = btn("mv-ico v6-q", "?", "Why this road", () => {
      const s = sheetIn(sk.ph, "Why this road", [["Understand it.", "First see why it has a hold on you. As long as you think it gives you something, quitting feels like a loss."], ["Plan it.", "Then get ready: your date, your risky moments, what you'll use. Day 1 is no time to go shopping."], ["Get through it.", "Then do it, with help one tap away when a craving hits."], [null, "You can start anywhere."]]);
    });
    q.setAttribute("data-testid", "why-btn");
    sk.row.append(q);
  }) }, { name: "Signposts on the path", fam: "on the map · a two-word caption · always visible", how: 'A tiny wooden sign halfway on each path: "know it, then plan", "ready? go", "keep it", "if you need it". Tap a sign for one line.', good: "", watch: "Clutter on a busy map; captions this short can sound cryptic.", mock: () => mapPhone((sk, m, z) => {
    const S2 = [[0, 1, "know it, then plan", "Your plan is built on what you find here: your risky moments and what ended your last try."], [1, 2, "ready? go", "Plan first, because the first days are the hardest."], [2, 3, "keep it", "Every clean day counts."]];
    S2.forEach(([a, b, t, line]) => {
      const x = (lm(a).x + lm(b).x) / 2, y = (lm(a).y + lm(b).y) / 2;
      const s = btn("v6-sign", t, "Why: " + t, () => sheetIn(sk.ph, t, [[null, line]]));
      s.style.left = x / 360 * 100 + "%";
      s.style.top = y / 470 * 100 + "%";
      s.setAttribute("data-testid", "why-btn");
      z.append(s);
    });
  }) }, { name: "The warrior says it", fam: "the warrior speaks · a bubble · first visit, then on tap", how: "", good: "Uses the hero you already like; the why comes as story.", watch: "Close to the inline lines you cut if it pops up uninvited; words in a cartoon mouth can sound childish.", mock: () => mapPhone((sk, m, z) => {
    const hero = z.querySelector(".w-mini");
    const say = () => {
      z.querySelector(".v6-bub")?.remove();
      const b = mk("div", "v6-bub", "First we find out why it has a hold on you. Then quitting stops feeling like a loss.");
      b.setAttribute("data-testid", "popup");
      b.style.left = hero.style.left;
      b.style.top = "calc(" + hero.style.top + " - 76px)";
      z.append(b);
      setTimeout(() => b.remove(), 4200);
    };
    const h = btn("v6-hero", "", "Tap the warrior", say);
    h.setAttribute("data-testid", "why-btn");
    h.style.left = hero.style.left;
    h.style.top = hero.style.top;
    z.append(h);
    setTimeout(say, 350);
  }) }, { name: "Three swipe cards before the map", fam: "a 3-card story · first visit only, with Skip", how: "Three cards (see it, get ready, then do it) with dots and Skip.", good: "The whole logic told once, with real facts.", watch: "Adds up to 3 screens to a flow you want shorter. Best only if it replaces something.", mock: () => {
    const sk = skeleton(st0, "tool");
    const body = sk.body;
    body.replaceChildren();
    let i = 0;
    const C = [["See it for what it is.", "You keep doing it because part of you thinks it helps. Look at that first, and the pull gets weaker."], ["Get ready.", "Pick your day, know your risky moments, have what you need at home. A craving on day 1 is not the time to go shopping."], ["Then do it.", "When a quit try with no help fails, it usually fails in the first 8 days. That's the week to guard."]];
    const paint = () => {
      body.replaceChildren();
      const [h, t] = C[i];
      const c = mk("div", "v6-cardslide");
      c.setAttribute("data-testid", "popup");
      c.append(mk("small", "", i + 1 + " of 3"), mk("h3", "", h), mk("p", "", t), mk("p", "v6-dots", C.map((_, k) => k === i ? "●" : "○").join(" ")));
      body.append(c, btn("mv-item", i < 2 ? "Next" : "Show me the map", "", () => {
        if (i < 2) {
          i++;
          paint();
        } else {
          body.replaceChildren(mk("p", "mv-note", "…the map opens here."));
        }
      }), btn("mv-link", "Skip", "", () => {
        body.replaceChildren(mk("p", "mv-note", "…the map opens here."));
      }));
    };
    paint();
    sk.ph.querySelector(".mv-body");
    return sk.ph;
  } }, { name: '"Why now?" on each tool', fam: "on each tool · one sentence plus one real number · on tap", how: `A small grey "Why now?" under each tool's title opens two lines and, where we have one, a real number.`, good: "", watch: "One more link on every tool; leave the number out where there is none rather than invent one.", mock: () => {
    const sk = skeleton(st0, "tool");
    const b = sk.body;
    b.replaceChildren(mk("p", "mv-kick", "Your quit date"), mk("h3", "", "When is day 1?"));
    const w = btn("v6-why-link", "Why now?", "Why now?", () => {
      box.hidden = !box.hidden;
    });
    w.setAttribute("data-testid", "why-btn");
    const box = mk("div", "v6-whybox");
    box.hidden = true;
    box.setAttribute("data-testid", "popup");
    box.append(mk("p", "", "Close enough to keep your nerve, far enough to get ready."), mk("p", "small", "Smokers who picked a quit day in the first week were far more likely to be off at 6 months: about 40 in 100, against about 4 in 100 for those who picked week 13 (1,848 smokers in a US quit trial who chose their own day; a model's estimate, a link, not proof)."));
    b.append(w, box, mk("p", "mv-note", "(the tool continues here)"));
    return sk.ph;
  } }, { name: "The road builds itself", fam: "a mini animation · on the compass · on tap", how: "Tap the compass: the map dims and the road draws itself from the bottom, stamping SEE, READY, GO, KEEP. No text to read.", good: "Shows the why to someone who will not read.", watch: "One-word stamps say what comes next, not why; and it adds a wait, so it is opt-in only.", mock: () => mapPhone((sk, m, z) => {
    const c = btn("v6-compass", "🧭", "Why this road", () => {
      if (z.querySelector(".v6-stamps")) return;
      const o = mk("div", "v6-stamps");
      o.setAttribute("data-testid", "popup");
      ["SEE", "READY", "GO", "KEEP"].forEach((t, i) => {
        const s = mk("b", "", t);
        s.style.animationDelay = i * 0.7 + "s";
        s.style.left = lm(i).x / 360 * 100 + "%";
        s.style.top = lm(i).y / 470 * 100 + "%";
        o.append(s);
      });
      o.append(mk("small", "", "Start at the bottom. You can tap any place."));
      z.append(o);
      setTimeout(() => o.remove(), 3600);
    });
    c.setAttribute("data-testid", "why-btn");
    z.append(c);
  }) }, { name: "", fam: "", how: 'Tap "Plan it" first: it opens, and a slim strip says why Understand comes first. Never shown to someone who follows the road.', good: "Costs most users 0 seconds; nothing is ever locked.", watch: 'Can feel like a telling-off, and "works better" has no study behind it, so the words stay soft.', mock: () => mapPhone((sk, m, z) => {
    const nodes = z.querySelectorAll(".w-lm");
    const n = nodes[1];
    if (n) {
      n.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        sk.ph.querySelector(".v6-strip")?.remove();
        const s = mk("div", "v6-strip");
        s.setAttribute("data-testid", "popup");
        s.append(mk("p", "", "Your plan works better once you know what it gives you and what ended your last try."), btn("mv-item", "Go on", "", () => s.remove()), btn("mv-item", "Start with Understand", "", () => s.remove()));
        const x = btn("mv-x", "Close", "", () => s.remove());
        x.setAttribute("data-testid", "popup-close");
        s.append(x);
        sk.ph.append(s);
      }, true);
      n.setAttribute("data-testid", "why-btn");
    }
    sk.body.append(mk("p", "mv-note", 'Tap "Plan it" before anything else.'));
  }) }, { name: "The warrior's journal", fam: "", how: "A small book next to the level badge. One page per finished tool, three lines: what you did, why it came now, what it unlocks next.", good: 'The why arrives after doing, as a reward, and joins your own "book in the inventory" idea.', watch: "", mock: () => mapPhone((sk) => {
    const b = btn("mv-ico v6-q", "📖", "Journal", () => sheetIn(sk.ph, "Journal", [["Beliefs - done.", "Why first: you can't plan around a pull you still think helps you."], [null, "Next on the road: your story, so the plan knows what pulled you back and what worked."], ["Your story", "🔒 not done yet"]]));
    b.setAttribute("data-testid", "why-btn");
    sk.row.append(b);
  }) }, { name: "Three question chips under the map", fam: "pick-your-question chips · always there · answer opens on tap", how: "Three chips under the map: Why start here? Can I skip ahead? Why plan before day 1? One answer open at a time.", good: "", watch: 'The questions are my guesses, with no data; more under the map pushes "Show as a list" down.', mock: () => mapPhone((sk, m) => {
    const A2 = [["Why start here?", "If you still think it helps you, quitting feels like a loss. Seeing through that comes first."], ["Can I skip ahead?", "Yes, tap any place. The road just goes from the bottom up."], ["Why plan before day 1?", "When a quit try with no help fails, it usually fails in the first 8 days. A plan is made before then, not during."]];
    const row = mk("div", "v6-qchips");
    const ans = mk("p", "v6-qans");
    ans.hidden = true;
    ans.setAttribute("data-testid", "popup");
    A2.forEach(([q, a]) => {
      const c = btn("ak-chip", q, "", () => {
        ans.hidden = false;
        ans.textContent = a;
        [...row.children].forEach((x) => x.classList.toggle("on", x === c));
      });
      c.setAttribute("data-testid", "why-btn");
      row.append(c);
    });
    m.after(row, ans);
  }) }, { name: "Show the prize", fam: "a preview of the finished result · on the top place · on tap", how: 'The top place "Stay free" gets a small chest. Tap it: a greyed kit of four things (reasons on a shield, date circled, if-then card, day counter), each saying which place it comes from.', good: "Shows what each step builds; fits the treasure map.", watch: "It shows the what, not the why of the order; ghost items need real screens behind them.", mock: () => mapPhone((sk, m, z) => {
    const c = btn("v6-chest", "🧰", "What you walk away with", () => sheetIn(sk.ph, "What you'll have at the end", [["Your reasons", "why you're doing this (from the start)"], ["Your date and if-then plan", "from Plan it"], ["What it really gives you", "from Understand it"], ["Your day count, which never resets", "from Stay free"]]));
    c.setAttribute("data-testid", "why-btn");
    c.style.left = "74%";
    c.style.top = "8%";
    z.append(c);
  }) }];
  const sy = section("v6-why", 'A "why" button: ten ideas', ``);
  const gy = mk("div", "p2-grid mv-grid");
  WHYS.forEach((w, i) => gy.append(card2(i + 1 + " · " + w.name, "Type of idea: " + w.fam, w.how, w.mock(), w.good, w.watch, "v6-why-" + (i + 1))));
  sy.append(gy);
  sy.append(V6.pick("why-pick", 'Which "why" ideas do we keep? (tap every one you want)', WHYS.map((w, i) => ({ k: String(i + 1), label: i + 1 + " · " + w.name, sub: w.fam })), ``, true), mk("p", "p2-lab", 'Your note on the "why" button'), nk("v6-why", true));
  root.append(sy);
  const TIME = [["B1", "Amounts and the big number on one screen", "", "1 screen and 1 tap for every addiction (nicotine 6 to 5 taps, alcohol 4 to 3), about 2 s of waiting.", "Yes: the coin burst (Price A, 👍). It stays but plays at another moment; I would show old and new side by side first.", "The button may fall below the fold on a small phone; a number that jumps on every keystroke can look jittery."], ["B2", "A tap skips any animation (full length the first time)", "Each animation plays in full the first time; a tap jumps to its end; from the second time it is shorter.", "Up to 6.7 s (nicotine, weed) and 5.4 s (the others), only for people who tap or come back. Taps and screens stay the same.", "No: walk-in and coin burst stay at full length by default.", "Very small. Someone who taps by reflex misses the moment the animation is for."], ["B3", 'Ask "how do you take it" on the door screen itself', "Tapping Nicotine opens its three kinds right under the tile; nothing pre-picked.", "1 screen and the 1.3 s walk for nicotine and for weed.", "Yes: it drops the market-stall stop and its walk. Middle way: keep the stall drawing in the door scene without the walk.", "The door grid gets crowded on a phone; edibles and joints need smaller drawings."], ["B4", "Why and how much in one campfire scene (nicotine and weed)", "The reason banners and the number boxes share one scrolling screen at the campfire.", "1 screen and 1 tap for nicotine and weed; with B1: 6 to 4 taps and 4 to 2 screens.", "Yes: the fire animation (Why A, 👍) stays but shares the screen.", 'A long screen where two animations compete; "Why never blocks" is harder to show next to required numbers.'], ["B5", 'A quick path: "Just show me the tools"', "A small link on the door goes straight to the map, with the typical pre-filled amounts; the big number and reasons can be filled in later.", "About: nicotine 6 to 3 taps and 6.7 s to 2.1 s; alcohol and gaming 4 to 2 taps and 5.4 s to 2.1 s (the door walk stays).", "Yes: quick-path users skip the coin burst and the fire. The full path stays the default.", ""], ["B6", "Beliefs: rate now, read the answers later (your own book idea)", "", "The biggest chunk of the flow, though its size is not measured (Beliefs is labelled 4 minutes).", "No: it is your own idea; it must keep the answer words you liked.", ""]];
  const st = section("v6-time", "Less total time: six ways to cut it", 'Your note: work towards decreasing the total time it takes to work through the flow. Measured today (door to menu, phone, normal speed, 5 Dec): nicotine 6 taps, 4 screens and 6.7 s of forced waiting; weed 6 taps, 4 screens, 6.7 s; alcohol and gaming 4 taps, 3 screens, 5.4 s; porn 6 taps, 3 screens, 5.4 s; phone and gambling 4 taps, 3 screens, 5.4 s. The waits are fixed: 2.1 s of walking after the first tap, 1.3 s more after "how do you take it" (nicotine, weed) and 2.0 s of coin burst before the menu; the Next button is covered while the warrior walks. Reloading already lands on the map and opening a place takes 0.1 s. Most of the time is inside the tools, not before the map. The walk-in and the coin burst are animations you liked, so each way says whether it touches one.');
  const gt = mk("div", "p2-grid mv-grid");
  TIME.forEach(([id, name, how, saves, liked, risk]) => {
    const c = mk("article", "p2-card");
    c.append(mk("h3", "", id + " · " + name), mk("p", "", how), mk("p", "small", "Saves: " + saves), mk("p", "small", "Touches something you liked? " + liked), mk("p", "small", "Watch out: " + risk), nk("v6-time-" + id));
    gt.append(c);
  });
  st.append(gt);
  st.append(mk("p", "p2-mine", ""));
  st.append(V6.pick("time-pick", "Which ways do we build into the flow? (tap every one you want)", TIME.map(([id, name]) => ({ k: id, label: id + " · " + name })), "", true), mk("p", "p2-lab", "Your note on the time"), nk("v6-time", true));
  root.append(st);
  const sv2 = section("v6-save", '"Save your data": where the button would sit', "Your open to-do (v3-orig-3): you prefer the book idea, and users should be able to save their data, which needs an account. Not built; this is only where the button would sit. Each phone has the button in a different place; tap it to see the account sheet.");
  const accountSheet = (ph) => {
    ph.querySelector(".mv-sheet")?.remove();
    const s = mk("div", "mv-sheet");
    s.setAttribute("data-testid", "popup");
    s.append(mk("b", "", "Keep your progress"), mk("p", "v6-sl", "Make a free account so your days, your answers and your level are safe if you change phone."), btn("mv-item", "Continue with email", "", () => {
    }), mk("p", "mv-note", "(the account itself is not built in this prototype)"));
    const x = btn("mv-x", "Not now", "", () => s.remove());
    x.setAttribute("data-testid", "popup-close");
    s.append(x);
    ph.append(s);
  };
  const SV = [["At the end of a tool", 'After finishing a tool, under the XP: "Keep your progress: save to an account".', "", "", (sk) => {
    sk.body.replaceChildren(mk("h3", "", "Beliefs: done"), mk("p", "", "+40 XP. Lv 1 Warrior."), (() => {
      const b = btn("v6-save-bar", "☁ Keep your progress · save to an account", "Save your data", () => accountSheet(sk.ph));
      b.setAttribute("data-testid", "save-btn");
      return b;
    })());
  }], ["A cloud in the top bar", "", "Always there, same place on every screen.", "Another icon in a crowded bar; a dot can nag.", (sk) => {
    const b = btn("mv-ico v6-q", "☁", "Save your data", () => accountSheet(sk.ph));
    b.setAttribute("data-testid", "save-btn");
    sk.row.append(b);
    sk.body.append(mk("h2", "", "Quit nicotine"), mk("p", "mv-note", ""));
  }], ['In "Your record", and on day 3', `No button on the map. A card in "Your record" and a one-time card on day 3: "3 clean days. Don't lose them."`, "Asked when the days have value; the map stays clean.", "People who never open the record never see it.", (sk) => {
    sk.body.replaceChildren(mk("p", "mv-kick", "Your record"), mk("h3", "", "3 clean days"), (() => {
      const b = btn("v6-save-bar", "Don't lose them: save to an account", "Save your data", () => accountSheet(sk.ph));
      b.setAttribute("data-testid", "save-btn");
      return b;
    })());
  }]];
  const gv = mk("div", "p2-grid mv-grid");
  SV.forEach(([name, how, good, watch, fn], i) => {
    const sk = skeleton(st0, "tool");
    fn(sk);
    gv.append(card2(i + 1 + " · " + name, "", how, sk.ph, good, watch, "v6-save-" + (i + 1)));
  });
  sv2.append(gv);
  sv2.append(V6.pick("save-pick", 'Where should the "save your data" button sit when we build it?', SV.map(([n], i) => ({ k: String(i + 1), label: i + 1 + " · " + n })), "", true), mk("p", "p2-lab", "Your note"), nk("v6-save", true));
  root.append(sv2);
  const mvr = host.querySelector(".mv-root:not(.v6-root)");
  if (mvr) mvr.after(root);
  else host.prepend(root);
  return {};
})();
