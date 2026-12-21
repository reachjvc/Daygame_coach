/* eslint-disable */
const HeroLive = (() => {
  const RM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const H = window.Hero2, W = window.World2;
  const $2 = (t, c, x) => {
    const e = document.createElement(t);
    if (c) e.className = c;
    if (x != null) e.textContent = x;
    return e;
  };
  let curL = () => 1;
  const cleanDays = () => {
    try {
      return Math.max(0, dayNo() - 1);
    } catch (e) {
      return 0;
    }
  };
  function hero(L, p) {
    p = p || "w-";
    return H.svg(L, { vb: "0 0 56 68" }).replace(/class="h-leg h-(lA|lB)"/g, 'class="h-leg h-$1 ' + p + "leg " + p + '$1"').replace('class="h-bob"', 'class="h-bob ' + p + 'bob"').replace('class="h-arm"', 'class="h-arm ' + p + 'arm"');
  }
  function world(L, sc) {
    if (sc) {
      sc.classList.add("hx-scene");
      sc.style.background = W.pal(L).skyT;
    }
    return W.svg(L).replace('<svg class="w2 ', '<svg class="w-back hx-world w2 ');
  }
  const title = (L) => H.title(L);
  const nextLook = (L) => L < H.MAX ? H.shadow(L + 1) : "";
  const unlock = (L) => typeof Warrior !== "undefined" && Warrior.need ? Warrior.need(L) : "Level " + L;
  function hall(from) {
    const L = curL();
    const ov = $2("div", "hx-hall");
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Your heroes");
    const box = $2("div", "hx-hbox");
    const top = $2("div", "hx-htop");
    const x = $2("button", "hx-x", "Close");
    x.type = "button";
    top.append($2("h2", "", "Your heroes"), x);
    box.append(top);
    box.append($2("p", "hx-hsub", "Level " + L + " of " + H.MAX + "."));
    const g = $2("div", "hx-hg");
    for (let i = 1; i <= H.MAX; i++) {
      const got = i <= L, c = $2("div", "hx-hc" + (got ? "" : " hx-lock") + (i === L ? " hx-now" : ""));
      const pic = $2("div", "hx-hp");
      pic.innerHTML = got ? H.svg(i) : H.shadow(i);
      c.append(pic, $2("b", "", "Level " + i), $2("span", "", got ? i === L ? "You are here" : "Done" : unlock(i)));
      g.append(c);
    }
    box.append(g);
    ov.append(box);
    document.body.append(ov);
    const close = () => {
      ov.remove();
      document.removeEventListener("keydown", key);
      if (from && from.focus) from.focus();
    };
    const key = (e) => {
      if (e.key === "Escape") close();
    };
    x.onclick = close;
    ov.addEventListener("click", (e) => {
      if (e.target === ov) close();
    });
    document.addEventListener("keydown", key);
    x.focus();
  }
  function hud(el, lvl) {
    curL = lvl;
    el.classList.add("hx-hud");
    el.setAttribute("role", "button");
    el.tabIndex = 0;
    el.setAttribute("aria-label", "Your heroes: every look and what unlocks it");
    el.addEventListener("click", () => hall(el));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        hall(el);
      }
    });
  }
  let playing = null, wanted = 0;
  function forge(from, to) {
    if (playing) {
      wanted = Math.max(wanted, to);
      return playing;
    }
    const ov = $2("div", "hx-ov");
    ov.setAttribute("role", "dialog");
    ov.setAttribute("aria-modal", "true");
    ov.setAttribute("aria-label", "Level up: level " + to);
    ov.tabIndex = -1;
    const stage = $2("div", "hx-stage");
    ov.append(stage, $2("p", "hx-skip", "Tap to skip"));
    document.body.append(ov);
    ov.focus({ preventScroll: true });
    const P = HeroForge.Player(stage, { start: from, bare: true, hud: (L, full) => Warrior.hud(L, full) });
    let done = false, endIt;
    const ended = new Promise((res) => {
      endIt = res;
    });
    const close = (fast) => {
      if (done) return;
      done = true;
      document.removeEventListener("keydown", key);
      const gone = () => {
        ov.remove();
        endIt();
      };
      if (fast || !ov.animate) gone();
      else ov.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280 }).finished.then(gone, gone);
    };
    const key = (e) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        close(true);
      }
    };
    ov.addEventListener("click", () => close(true));
    document.addEventListener("keydown", key);
    setTimeout(() => P.levelUp(to).then(() => close(false), () => close(true)), 120);
    playing = ended.then(() => {
      playing = null;
      if (wanted > to) {
        const w = wanted;
        wanted = 0;
        return forge(to, w);
      }
      wanted = 0;
    });
    return playing;
  }
  function dress(E, to) {
    if (E.hero && E.hero.isConnected) {
      const s = E.hero.querySelector("svg");
      if (s) s.outerHTML = hero(to);
      E.hero.classList.remove("w-pop");
      void E.hero.offsetWidth;
      E.hero.classList.add("w-pop");
    }
    if (E.scene && E.scene.isConnected && E.back && E.back.isConnected) {
      const t = document.createElement("div");
      t.innerHTML = world(to, E.scene);
      const nb = t.firstChild;
      nb.style.transform = E.back.style.transform;
      E.back.replaceWith(nb);
      E.back = nb;
      const n = nb.querySelector(".w2-new");
      if (n) n.classList.add("r2-drop");
    }
  }
  if (typeof Anim2 !== "undefined") {
    const plain = Anim2.levelUp;
    Anim2.levelUp = function(E, to, app2, from) {
      if (RM || !window.HeroForge) return plain.apply(this, arguments);
      from = Math.max(1, Math.min(from || to - 1, to - 1));
      const host = E.scene || E.map;
      const wait = host && host.querySelector && host.querySelector(".w-bignum") ? 500 : 250;
      // Settles when the scene has closed, so what waits for it can play after.
      return new Promise((res) => setTimeout(() => forge(from, to).then(() => {
        dress(E, to);
        res();
      }), wait));
    };
  }
  const MON = '<svg class="hx-m" viewBox="0 0 60 60" aria-hidden="true"><path d="M10 50c-6-2-8-10-3-14-4-6 0-14 7-13 1-8 10-12 17-8 6-6 17-2 17 7 7 1 10 9 6 14 4 5 1 13-6 14-3 4-10 5-14 2-5 3-12 3-16-1-3 1-6 0-8-1z" fill="#5b616b" stroke="#8d939c" stroke-width="2"/><circle cx="23" cy="31" r="4" fill="#ffc94d"/><circle cx="38" cy="31" r="4" fill="#ffc94d"/><circle cx="24" cy="32" r="1.6" fill="#121212"/><circle cx="39" cy="32" r="1.6" fill="#121212"/><path d="M22 42c4-3 12-3 16 0" stroke="#121212" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>';
  function monster(after, n) {
    const L = curL(), sc = $2("div", "hx-mon");
    sc.setAttribute("role", "img");
    sc.setAttribute("aria-label", "Your hero beats the craving. Cravings ridden out: " + n + ".");
    sc.innerHTML = world(L).replace('class="w-back hx-world w2 ', 'class="hx-mworld w2 ') + '<div class="hx-mh">' + H.svg(L) + '</div><div class="hx-mw">' + MON + '<div class="hx-poof"></div></div>';
    const cnt = $2("div", "hx-count");
    const b = $2("b", "", String(RM ? n : n - 1));
    cnt.append("Cravings ridden out ", b);
    sc.append(cnt);
    after.after(sc);
    if (RM) return;
    void sc.offsetWidth;
    sc.classList.add("hx-run");
    setTimeout(() => {
      b.textContent = String(n);
    }, 2250);
  }
  if (typeof SCR !== "undefined" && SCR.sosmore) {
    const plain = SCR.sosmore.render;
    SCR.sosmore.render = function(b) {
      plain.apply(this, arguments);
      const ok = b.querySelector(".acts4 .hot");
      if (!ok) return;
      ok.addEventListener("click", () => {
        ok.disabled = true;
        monster(ok.closest(".acts4"), typeof S !== "undefined" && S.crav || 1);
      });
    };
  }
  return { cleanDays, hero, world, title, nextLook, hud, hall, forge };
})();
window.HeroLive = HeroLive;
heroSvg2 = HeroLive.hero;
window.heroSvg = HeroLive.hero;
