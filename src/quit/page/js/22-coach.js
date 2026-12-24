/* eslint-disable */
/*
 * "TALK TO A COACH" (tool id `coach`, last row of "Get help"). This file is numbered 22 on purpose: it must run before
 * the first draw (js/52-belief-pick.js calls setView2), because it changes the tool list the menu is drawn from.
 *
 * His note (21 Dec, on the map): "lets also make the talk to a coach page, and the necessary stuff to begin earning
 * money". Six short screens, one phone screen each (the page's top bar leaves a 320x568 phone only about 380px, so
 * each holds one idea): coach (who it is for), coachget (what you get, the price), coachhow (the steps, the guarantee),
 * coachfaq (five questions), coachapply (name, the 18+ tick), coachabout (what you want to quit, one line why, the box
 * he ticks himself, send). Until payment exists the one next step is a free 15-minute call: the application goes to
 * `/api/quit/coach` (app/api/quit/coach/route.ts) and lands in the `coaching_applications` table.
 *
 * ONLY WITH A FREE ACCOUNT (24 Dec). The call is booked on the account's email, which sign-in has confirmed, so nobody
 * can apply in a stranger's name and a script needs a real inbox per try. coachapply asks the route which email that
 * is (GET); signed out, it offers the save sheet's sign-up (`window.QuitSave.signUp`, public/quit-save.js) or log in.
 *
 * HIDDEN UNTIL HE SAYS GO. The tool is only there when the page is opened with `?coach=1` (kept for the tab in
 * sessionStorage "quit-coach"; `?coach=0` turns it off again) or in his preview, which sets that key itself
 * (scripts/quit/preview.mjs). Without it the menu row, the map and the tool list do not hold it at all, so XP, the
 * tool counts and the island map are exactly what they were. Anything that links to the coach (the weight step's
 * "Get real help" popup) must ask `coachOn()` first and show its own fallback when it is false.
 * To open it for everyone later: make `coachOn` return true (and delete the flag text above).
 *
 * The price, the days and the guarantee line are his decision: they come from src/quit/data/offer.json, the call and
 * check-in lines from src/quit/data/coaching.json, put into D.coach by the build (scripts/quit/build-page.mjs). All
 * other words: src/quit/page/data/coach.json. What he types is held in this file's variable only, never in S, so it
 * never reaches the save script's answers (it is health data; the server keeps it only with his ticked box).
 */
const coachOn = () => {
  try {
    const q = new URLSearchParams(location.search).get("coach");
    if (q === "1") sessionStorage.setItem("quit-coach", "1");
    if (q === "0") sessionStorage.removeItem("quit-coach");
    return sessionStorage.getItem("quit-coach") === "1";
  } catch (e) {
    return /[?&]coach=1(&|$)/.test(location.search);
  }
};
(() => {
  const C = D.coach;
  const KEYS = ["coach", "coachget", "coachhow", "coachfaq", "coachapply", "coachabout"];
  const ON = coachOn();
  const item = GROUPS.flatMap((g) => g.tools).find((t) => t.id === "coach");
  const tool = TOOLS.find((t) => t.id === "coach");
  if (!item || !tool) return;
  if (ON) {
    item.line = tool.line = C.menuLine;
    item.keys = tool.keys = KEYS;
    PH.push({ id: "coach", name: tool.name, keys: KEYS });
  } else {
    // Not there at all: nothing counts it, nothing draws it, nothing can open it.
    GROUPS.forEach((g) => {
      g.tools = g.tools.filter((t) => t.id !== "coach");
    });
    TOOLS.splice(TOOLS.indexOf(tool), 1);
    if (S.tool === "coach" || /^coach/.test(S.at || "")) {
      S.tool = null;
      S.at = "menu";
    }
    return;
  }

  
  const css = `
.ch-list{margin:0;padding:0;list-style:none;display:grid;gap:8px}
.ch-list li{display:grid;grid-template-columns:20px 1fr;gap:8px;align-items:start;font-size:15.5px;line-height:1.4}
.ch-list li::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--accent);margin:7px 0 0 6px}
.ch-steps{margin:0;padding:0;list-style:none;display:grid;gap:9px;counter-reset:chs}
.ch-steps li{display:grid;grid-template-columns:28px 1fr;gap:10px;align-items:center;font-size:15.5px;line-height:1.4;counter-increment:chs}
.ch-steps li::before{content:counter(chs);width:26px;height:26px;border-radius:50%;border:2px solid var(--accent);display:grid;place-items:center;font:700 13.5px var(--f);color:var(--accent)}
.ch-price{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.ch-price b{font:800 34px/1 var(--f);letter-spacing:-.02em}
.ch-price span{color:var(--muted);font-size:15px}
.ch-guar{border-color:var(--accent);background:var(--soft)}
.ch-guar p{margin:0;font-size:15.5px;line-height:1.4}
.ch-faq{display:grid;gap:8px}
.ch-q{width:100%;text-align:left;display:grid;grid-template-columns:1fr 20px;gap:8px;align-items:center;min-height:48px;padding:10px 14px;background:var(--card);border:1px solid var(--line);border-radius:13px;cursor:pointer;font:600 15.5px/1.3 var(--f);color:var(--ink)}
.ch-q[aria-expanded=true]{border-color:var(--accent);background:var(--soft)}
.ch-q i{font-style:normal;font-size:18px;color:var(--muted);text-align:center;transition:transform .15s}
.ch-q[aria-expanded=true] i{transform:rotate(45deg);color:var(--accent)}
.ch-a{margin:-2px 0 2px;padding:0 4px 0 14px;font-size:14.5px;line-height:1.45;color:#c9ced6}
.ch-form{display:grid;gap:12px}
.ch-form .field{gap:5px}
.ch-form .field label{font-size:14.5px}
.ch-form input[type=text],.ch-form input[type=email],.ch-form select,.ch-form textarea{width:100%;box-sizing:border-box;min-height:46px;background:#0e1013;border:1px solid var(--line);border-radius:10px;padding:9px 12px;font-size:16px;color:var(--ink)}
.ch-form textarea{min-height:76px;height:76px;resize:none;line-height:1.35}
.ch-form select{appearance:auto}
.ch-form input[aria-invalid=true]{border-color:#ef4444}
.ch-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}
.ch-agree{display:grid;grid-template-columns:28px 1fr;gap:10px;align-items:start;font-size:13.5px;line-height:1.4;color:#c9ced6;cursor:pointer;padding:2px 0}
.ch-agree input{width:24px;height:24px;margin:1px 0 0;accent-color:var(--accent)}
.ch-err{margin:0;color:#ff8a8a;font-size:14px}
.ch-login{display:flex;align-items:center;min-height:44px;color:var(--accent);font-size:15px;font-weight:600;text-decoration:underline;text-underline-offset:3px}
.ch-err:empty{display:none}
@media (max-height:700px){.ch-scr{gap:10px;padding-top:10px}.ch-scr h2{font-size:21px}.ch-scr h3{font-size:16px}.ch-scr .kick{font-size:12px}.ch-list{gap:6px}.ch-list li,.ch-steps li,.ch-guar p{font-size:14.5px;line-height:1.32}.ch-steps{gap:7px}.ch-steps li::before{width:24px;height:24px}.ch-steps li{grid-template-columns:26px 1fr}.ch-form{gap:8px}.ch-form .field{gap:3px}.ch-form .field label{font-size:13.5px}.ch-form input[type=text],.ch-form input[type=email],.ch-form select{min-height:42px;padding:7px 12px}.ch-form textarea{min-height:56px;height:56px;padding:7px 12px}.ch-agree{font-size:12.5px;line-height:1.35}.ch-price b{font-size:28px}.ch-scr .box{padding:10px 12px;gap:6px}.ch-scr .lead{font-size:14.5px;line-height:1.35}.ch-q{min-height:42px;padding:6px 12px;font-size:14.5px}.ch-a{font-size:13.5px;line-height:1.4}.ch-scr .foot{margin-top:0}.ch-scr .foot .btn{min-height:46px}.ch-scr .foot .ghost{min-height:44px}}
`;
  if (!document.getElementById("ch-css")) {
    const t = document.createElement("style");
    t.id = "ch-css";
    t.textContent = css;
    document.head.appendChild(t);
  }

  const O = C.offer;
  const fill = (t) => t.replace(/\{days\}/g, O.days).replace(/\{it\}/g, A().it);
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const list = (cls, arr) => {
    const ul = $("ul", cls);
    arr.forEach((t) => ul.append($("li", "", fill(t))));
    return ul;
  };
  const box = (cls, ...kids) => {
    const d = $("div", "box" + (cls ? " " + cls : ""));
    d.append(...kids);
    return d;
  };
  /** His guarantee line, with "nicotine-free" turned into what this person is quitting. */
  const guarantee = () => {
    const line = O.guaranteeLine;
    if (S.add === "nicotine" || !line.includes("nicotine-free")) return line;
    return line.replace("nicotine-free", fill(S.add === "other" ? C.how.freeOfOther : C.how.freeOf));
  };
  const head = (b, o) => {
    b.classList.add("ch-scr");
    b.append($("p", "kick", o.kick), $("h2", "", fill(o.title)));
  };

  SCR.coach = { title: () => C.intro.title, render(b) {
    const I = C.intro;
    head(b, I);
    b.append($("p", "lead", I.lead), box("", $("h3", "", I.forTitle), list("ch-list", I.for)));
  }, next: () => "What you get" };

  SCR.coachget = { title: () => fill(C.get.title), render(b) {
    const G = C.get;
    head(b, G);
    b.append(box("", list("ch-list", C.coaching.steps.concat([G.extra]))));
    const price = $("div", "ch-price");
    price.append($("b", "", money(O.coachingPriceUsd)), $("span", "", fill(G.priceLabel)));
    b.append(box("", price, $("p", "small", G.priceNote)));
  }, next: () => "How it works" };

  SCR.coachhow = { title: () => fill(C.how.title), render(b) {
    const H = C.how;
    head(b, H);
    b.append(list("ch-steps", H.steps), box("ch-guar", $("h3", "", H.guaranteeTitle), $("p", "", guarantee())));
  }, next: () => "Questions" };

  let openQ = -1;
  SCR.coachfaq = { title: () => C.faq.title, render(b) {
    const F = C.faq;
    head(b, F);
    const wrap = $("div", "ch-faq");
    const paint = () => {
      wrap.replaceChildren();
      F.items.forEach((it, i) => {
        // One answer open: the other questions step aside, so a long answer never pushes the screen past the phone.
        if (openQ >= 0 && openQ !== i) return;
        const q = $("button", "ch-q");
        q.type = "button";
        q.setAttribute("aria-expanded", String(openQ === i));
        q.append($("span", "", it.q), $("i", "", "+"));
        q.onclick = () => {
          openQ = openQ === i ? -1 : i;
          paint();
        };
        wrap.append(q);
        if (openQ === i) wrap.append($("p", "ch-a", it.a));
      });
    };
    paint();
    b.append(wrap);
  }, next: () => "Apply for a free call" };

  // What he types lives here only: never in S, so it never reaches the save script's answers.
  // acct: "?" not asked yet, "asking", "in" (CH.email is the account's), "out" (nobody signed in), "error".
  const fresh = () => ({ name: "", email: "", acct: "?", adult: false, quit: null, why: "", agree: false, state: "idle", msg: "" });
  let CH = fresh();
  const contactOk = () => CH.acct === "in" && !!CH.name.trim() && CH.adult;
  const ready = () => contactOk() && !!CH.quit && !!CH.why.trim() && CH.agree;
  const field = (label, el) => {
    const f = $("div", "field");
    const l = $("label", "", label);
    el.id = "ch-" + Math.random().toString(36).slice(2, 8);
    l.htmlFor = el.id;
    f.append(l, el);
    return f;
  };

  /** Which email the call would go to: the signed-in account's, or none. Asked once per visit to the screen. */
  const askAccount = async () => {
    CH.acct = "asking";
    try {
      const r = await fetch("/api/quit/coach", { credentials: "same-origin", cache: "no-store" });
      if (!r.ok) throw new Error(String(r.status));
      const j = await r.json();
      CH.email = typeof j.email === "string" ? j.email : "";
      CH.acct = CH.email ? "in" : "out";
    } catch (e) {
      CH.acct = "error";
    }
    if (S.at === "coachapply") draw2();
  };

  // Back from the email's confirm link, or a log in, in another tab: ask again when this tab is looked at.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || S.at !== "coachapply" || CH.acct === "in" || CH.acct === "asking") return;
    CH.acct = "?";
    draw2();
  });

  SCR.coachapply = { title: () => C.apply.title, get noNext() {
    return CH.acct !== "in";
  }, render(b) {
    const P = C.apply;
    if (CH.acct === "?") askAccount();
    if (CH.acct !== "in") {
      // No name form yet, so no Next: the screen's own foot holds Back and the one thing to do.
      b.classList.add("ch-scr");
      b.append($("p", "kick", P.kick));
      const f = $("div", "foot");
      const back = $("button", "ghost", "Back");
      back.type = "button";
      back.setAttribute("data-testid", "back");
      back.onclick = () => step2(-1);
      const main = (label, testid, onclick) => {
        const m = $("button", "btn", label);
        m.type = "button";
        m.setAttribute("data-testid", testid);
        if (onclick) m.onclick = onclick;
        else m.disabled = true;
        return m;
      };
      if (CH.acct === "asking" || CH.acct === "?") {
        b.append($("h2", "", P.title), $("p", "lead", P.checking));
        f.append(back, main(P.next, "next", null));
      } else if (CH.acct === "error") {
        b.append($("h2", "", P.title), $("p", "ch-err", P.errorCheck));
        f.append(back, main(P.retry, "coach-retry", () => askAccount()));
      } else {
        const pending = !!(window.QuitSave && window.QuitSave.pending && window.QuitSave.pending());
        b.append($("h2", "", P.outTitle), $("p", "lead", pending ? P.pendingLead : P.outLead));
        const login = $("a", "ch-login", P.outLogin);
        login.href = "/auth/login?next=" + encodeURIComponent("/quit");
        login.setAttribute("data-testid", "coach-login");
        b.append(login);
        f.append(back, pending ? main(P.next, "next", null) : main(P.outButton, "coach-signup", () => window.QuitSave && window.QuitSave.signUp()));
      }
      b.append(f);
      return;
    }
    head(b, P);
    const form = $("form", "ch-form");
    form.noValidate = true;
    form.onsubmit = (e) => e.preventDefault();
    const name = $("input");
    name.type = "text";
    name.value = CH.name;
    name.autocomplete = "given-name";
    name.maxLength = 80;
    name.setAttribute("data-testid", "coach-name");
    name.addEventListener("input", () => {
      CH.name = name.value;
      refreshFoot2();
    });
    // His own tick, never made for him.
    const ag = $("label", "ch-agree");
    const cb = $("input");
    cb.type = "checkbox";
    cb.checked = CH.adult;
    cb.setAttribute("data-testid", "coach-adult");
    cb.addEventListener("change", () => {
      CH.adult = cb.checked;
      refreshFoot2();
    });
    ag.append(cb, $("span", "", P.adult));
    form.append(field(P.nameLabel, name), $("p", "small", P.emailLine.replace("{email}", () => CH.email)), ag);
    b.append(form);
  }, ok: () => contactOk(), next: () => C.apply.next };

  SCR.coachabout = { title: () => C.about.title, noNext: true, render(b) {
    const P = C.about;
    if (!CH.quit) CH.quit = ADD[S.add] ? S.add : null;
    if (CH.state === "sent") {
      b.classList.add("ch-scr");
      b.append($("p", "kick", P.sentKick), $("h2", "", P.sentTitle.replace("{name}", () => CH.name.trim().split(" ")[0])), $("p", "lead", P.sentLead.replace("{email}", () => CH.email.trim())));
      const f2 = $("div", "foot");
      f2.style.gridTemplateColumns = "minmax(0,1fr)";
      const done = $("button", "btn", P.sentButton);
      done.type = "button";
      done.setAttribute("data-testid", "coach-done");
      done.onclick = () => {
        CH = fresh();
        go2(1);
      };
      f2.append(done);
      b.append(f2);
      return;
    }
    head(b, P);
    const form = $("form", "ch-form");
    form.noValidate = true;
    form.onsubmit = (e) => e.preventDefault();
    const send = $("button", "btn", P.send);
    const err = $("p", "ch-err");
    err.setAttribute("role", "alert");
    const sync = () => {
      send.disabled = !ready() || CH.state === "sending";
      send.textContent = CH.state === "sending" ? P.sending : P.send;
      err.textContent = CH.msg;
    };
    const sel = $("select");
    sel.setAttribute("data-testid", "coach-quit");
    Object.keys(ADD).forEach((k) => {
      const o = $("option", "", ADD[k].tile);
      o.value = k;
      sel.append(o);
    });
    sel.value = CH.quit || "";
    sel.addEventListener("change", () => {
      CH.quit = sel.value;
      sync();
    });
    const why = $("textarea");
    why.setAttribute("data-testid", "coach-why");
    why.maxLength = 500;
    why.value = CH.why;
    why.addEventListener("input", () => {
      CH.why = why.value;
      CH.msg = "";
      sync();
    });
    // The trap for scripts: a person never sees or fills it.
    const hp = $("input");
    hp.type = "text";
    hp.name = "website";
    hp.tabIndex = -1;
    hp.autocomplete = "off";
    hp.setAttribute("aria-hidden", "true");
    const hpBox = $("div", "ch-hp");
    hpBox.append(hp);
    // Never ticked for him: the box starts empty (health data, Plans/save-with-consent.md).
    const ag = $("label", "ch-agree");
    const cb = $("input");
    cb.type = "checkbox";
    cb.checked = CH.agree;
    cb.setAttribute("data-testid", "coach-agree");
    cb.addEventListener("change", () => {
      CH.agree = cb.checked;
      sync();
    });
    ag.append(cb, $("span", "", P.consent));
    form.append(field(P.quitLabel, sel), field(P.whyLabel, why), hpBox, ag);
    b.append(form, err);

    const f = $("div", "foot");
    const back = $("button", "ghost", "Back");
    back.type = "button";
    back.setAttribute("data-testid", "back");
    back.onclick = () => step2(-1);
    send.type = "button";
    send.setAttribute("data-testid", "coach-send");
    send.onclick = async () => {
      if (!ready() || CH.state === "sending") return;
      CH.state = "sending";
      CH.msg = "";
      sync();
      try {
        const r = await fetch("/api/quit/coach", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: CH.name, quitting: CH.quit, why: CH.why, adult: CH.adult, consent: P.consentId, hp: hp.value }),
        });
        if (r.ok) {
          CH.state = "sent";
          Count.act("coach:sent");
          draw2();
          return;
        }
        if (r.status === 401) {
          // Logged out since the name screen: back there, where log in is offered.
          CH.acct = "?";
          CH.state = "idle";
          CH.msg = "";
          step2(-1);
          return;
        }
        CH.msg = r.status === 429 ? P.errorTooMany : P.errorOther;
      } catch (e) {
        CH.msg = P.errorOther;
      }
      CH.state = "idle";
      sync();
    };
    f.append(back, send);
    b.append(f);
    sync();
  } };
})();
