(() => {
  const app = document.getElementById("app");
  if (!app) return;
  const STEPS = ["ff1", "ff2", "ff3", "ff4", "ff5", "ff6", "ff7", "ff8", "ff9", "ff10"];
  let busy = false;
  const fit = () => {
    if (busy) return;
    busy = true;
    try {
      app.classList.remove(...STEPS);
      const box = app.querySelector(".scr .fg");
      if (!box || innerWidth >= 720 || Math.abs(app.getBoundingClientRect().width - document.documentElement.clientWidth) > 2) return;
      const scr = box.closest(".scr");
      const over = () => {
        const end = scr.querySelector(":scope > .foot") || scr;
        return end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight;
      };
      for (const s of STEPS) {
        if (over() <= 0) break;
        app.classList.add(s);
      }
    } finally {
      busy = false;
    }
  };
  new MutationObserver(fit).observe(app, { childList: true, subtree: true });
  addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
/* Today's lesson on a small phone: tighten in up to 7 steps (lfit1-lfit7, base.css) until the screen and its world fit. */
(() => {
  const app = document.getElementById("app");
  if (!app) return;
  const STEPS = ["lfit1", "lfit2", "lfit3", "lfit4", "lfit5", "lfit6", "lfit7"];
  let busy = false;
  const fit = () => {
    if (busy) return;
    busy = true;
    try {
      app.classList.remove(...STEPS);
      const scr = app.querySelector(".scr.lsn");
      if (!scr || innerWidth >= 720 || Math.abs(app.getBoundingClientRect().width - document.documentElement.clientWidth) > 2) return;
      const over = () => {
        const end = scr.querySelector(":scope > .foot") || scr;
        return end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight;
      };
      for (const s of STEPS) {
        if (over() <= 0) break;
        app.classList.add(s);
      }
    } finally {
      busy = false;
    }
  };
  new MutationObserver(fit).observe(app, { childList: true, subtree: true });
  addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
/* How people quit on a small phone: tighten in up to 6 steps (hfit1-hfit6, base.css) until the five rows and the world fit. */
(() => {
  const app = document.getElementById("app");
  if (!app) return;
  const STEPS = ["hfit1", "hfit2", "hfit3", "hfit4", "hfit5", "hfit6"];
  let busy = false;
  const fit = () => {
    if (busy) return;
    busy = true;
    try {
      app.classList.remove(...STEPS);
      const box = app.querySelector(".scr .hq");
      if (!box || innerWidth >= 720 || Math.abs(app.getBoundingClientRect().width - document.documentElement.clientWidth) > 2) return;
      const scr = box.closest(".scr");
      const over = () => {
        const end = scr.querySelector(":scope > .foot") || scr;
        return end.getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle(scr).paddingBottom) - innerHeight;
      };
      for (const s of STEPS) {
        if (over() <= 0) break;
        app.classList.add(s);
      }
    } finally {
      busy = false;
    }
  };
  new MutationObserver(fit).observe(app, { childList: true, subtree: true });
  addEventListener("resize", fit);
  if (document.fonts) document.fonts.ready.then(fit);
  fit();
})();
