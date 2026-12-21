/* eslint-disable */
const IC = { nicotine: sv('<rect x="3" y="31" width="30" height="7" rx="1.5"/><rect x="28" y="31" width="6" height="7" rx="1" fill="' + O + '" stroke="' + O + '"/><path d="M31 26c-2-2 2-4 0-7"/><rect x="41" y="8" width="8" height="34" rx="3.5"/><rect x="43" y="13" width="4" height="10" rx="1.5" fill="' + O + '" stroke="' + O + '"/>'), alcohol: sv('<path d="M10 8h16c0 12-3 17-8 17S10 20 10 8z"/><path d="M11 14h14c-1 7-3 9-7 9s-6-2-7-9z" fill="' + O + '" stroke="none"/><path d="M18 25v15M12 41h12"/><path d="M42 4h6v8c4 2 5 5 5 9v23H37V21c0-4 1-7 5-9z"/><rect x="38" y="24" width="14" height="10" fill="' + O + '" stroke="' + O + '"/>'), weed: sv('<path d="M30 44V26"/><path d="M30 26c-2-8-1-16 0-22 1 6 2 14 0 22z" fill="' + O + '" stroke="' + O + '"/><path d="M30 27c-6-5-14-7-20-6 4 4 12 7 20 6zM30 27c6-5 14-7 20-6-4 4-12 7-20 6zM30 29c-4 2-10 6-14 12 6-1 11-5 14-12zM30 29c4 2 10 6 14 12-6-1-11-5-14-12z"/>'), porn: sv('<rect x="8" y="8" width="44" height="28" rx="3"/><path d="M4 42h52"/><rect x="18" y="14" width="24" height="15" rx="3" fill="' + O + '" stroke="' + O + '"/><text x="30" y="26" text-anchor="middle" font-size="11" font-weight="800" font-family="Arial, sans-serif" fill="#121212" stroke="none">18+</text>'), gambling: sv('<rect x="6" y="14" width="22" height="22" rx="4" transform="rotate(-12 17 25)"/><rect x="30" y="12" width="24" height="24" rx="4" fill="' + O + '" stroke="' + O + '"/><circle cx="37" cy="19" r="2" fill="#121212" stroke="none"/><circle cx="42" cy="24" r="2" fill="#121212" stroke="none"/><circle cx="47" cy="29" r="2" fill="#121212" stroke="none"/><circle cx="13" cy="24" r="1.8" fill="currentColor"/><circle cx="21" cy="27" r="1.8" fill="currentColor"/>'), gaming: sv('<path d="M14 14h32c6 0 9 6 9 14s-3 12-7 12c-5 0-7-6-11-6H23c-4 0-6 6-11 6-4 0-7-4-7-12s3-14 9-14z"/><path d="M16 22v8M12 26h8"/><circle cx="41" cy="23" r="2.6" fill="' + O + '" stroke="' + O + '"/><circle cx="46" cy="29" r="2.6" fill="' + O + '" stroke="' + O + '"/>'), phone: sv('<rect x="18" y="3" width="24" height="44" rx="4"/><rect x="21" y="9" width="18" height="30" rx="1.5" fill="' + O + '" stroke="' + O + '"/><circle cx="42" cy="6" r="5" fill="#ef4444" stroke="#121212" stroke-width="2"/>'), joint: sv('<path d="M5 41L47 24l5 9L9 46z"/><path d="M47 24l5 9" stroke="' + O + '" stroke-width="3.4"/><path d="M8 43l-3 5M14 41l-3 5" stroke-width="1.8"/><path d="M52 20c-3-3 3-6 0-9s3-6 0-8"/>'), edible: sv('<path d="M41.5 11A19 19 0 1 0 49 19.5A6 6 0 0 1 41.5 11z"/><circle cx="22" cy="21" r="2.6" fill="' + O + '" stroke="none"/><circle cx="33" cy="32" r="2.6" fill="' + O + '" stroke="none"/><circle cx="19" cy="34" r="2.6" fill="' + O + '" stroke="none"/><circle cx="31" cy="16" r="2.2" fill="' + O + '" stroke="none"/>'), other: sv('<circle cx="30" cy="25" r="16"/><path d="M30 17v16M22 25h16" stroke="' + O + '"/>'), smoking: sv('<rect x="4" y="30" width="46" height="8" rx="1.5"/><rect x="44" y="30" width="8" height="8" rx="1" fill="' + O + '" stroke="' + O + '"/><path d="M47 25c-3-3 3-6 0-10s3-6 0-9"/><path d="M53 25c-3-3 3-6 0-10"/>'), roll: sv('<path d="M6 34l40-10 4 8-40 10z"/><path d="M44 24l4 8" stroke="' + O + '"/><path d="M14 30l2 6M24 28l2 6M34 25l2 6" stroke-width="1.6"/><path d="M50 22c-2-3 2-5 0-8"/>'), vaping: sv('<rect x="25" y="6" width="10" height="40" rx="4"/><rect x="27.5" y="12" width="5" height="12" rx="2" fill="' + O + '" stroke="' + O + '"/><path d="M28 6V2h4v4"/>'), snus: sv('<ellipse cx="30" cy="20" rx="22" ry="7"/><path d="M8 20v12c0 4 10 7 22 7s22-3 22-7V20"/><rect x="21" y="16" width="18" height="6" rx="3" fill="' + O + '" stroke="' + O + '"/>'), cigar: sv('<rect x="5" y="27" width="44" height="10" rx="5"/><rect x="40" y="27" width="5" height="10" fill="' + O + '" stroke="' + O + '"/><path d="M52 22c-3-3 3-6 0-10"/>'), relax: s4('<path d="M5 15c5-5 10 5 15 0s10 5 15 0M5 25c5-5 10 5 15 0s10 5 15 0"/>'), cope: s4('<path d="M10 24a7 7 0 0 1 2-13 9 9 0 0 1 17 2 6 6 0 0 1 1 11z"/><path d="M21 26l-4 7h6l-3 6" stroke="' + O + '"/>'), focus: s4('<circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="8"/><circle cx="20" cy="20" r="3" fill="' + O + '" stroke="' + O + '"/>'), bored: s4('<path d="M11 5h18M11 35h18M13 5c0 9 14 9 14 15S13 26 13 35M27 5c0 9-14 9-14 15s14 6 14 15"/><path d="M15 33c1-4 9-4 10 0z" fill="' + O + '" stroke="' + O + '"/>'), sleep: s4('<path d="M27 30A13 13 0 0 1 17 7a13 13 0 1 0 15 19 13 13 0 0 1-5 4z" fill="' + O + '" stroke="' + O + '"/><path d="M28 8h5l-5 6h5"/>'), reward: s4('<rect x="6" y="16" width="28" height="18" rx="2"/><path d="M4 11h32v5H4zM20 11v23"/><path d="M20 11c-3-6-10-6-8-1M20 11c3-6 10-6 8-1" stroke="' + O + '"/>'), moment: s4('<path d="M8 36V6h16v30"/><path d="M24 6l8 4v26l-8-0" /><circle cx="20" cy="22" r="1.6" fill="' + O + '" stroke="' + O + '"/><path d="M4 36h32"/>'), social: s4('<circle cx="14" cy="13" r="5"/><path d="M4 33c0-7 4-11 10-11s10 4 10 11"/><circle cx="27" cy="14" r="4.5" fill="' + O + '" stroke="' + O + '"/><path d="M24 22c6-1 12 3 12 11"/>'), enjoy: s4('<circle cx="20" cy="20" r="15"/><path d="M13 23c3 5 11 5 14 0" stroke="' + O + '"/><circle cx="14.5" cy="16" r="1.5" fill="currentColor"/><circle cx="25.5" cy="16" r="1.5" fill="currentColor"/>'), thin: s4('<rect x="6" y="6" width="28" height="28" rx="6"/><circle cx="20" cy="17" r="6"/><path d="M20 17l3-3" stroke="' + O + '"/>'), switchoff: s4('<path d="M20 5v13"/><path d="M12 10a12 12 0 1 0 16 0" stroke="' + O + '"/>'), down: s4('<path d="M10 22a7 7 0 0 1 2-13 9 9 0 0 1 17 2 6 6 0 0 1 1 11z"/><path d="M14 28l-2 6M21 28l-2 6M28 28l-2 6" stroke="' + O + '"/>'), lonely: s4('<circle cx="20" cy="12" r="6"/><path d="M8 35c0-8 5-13 12-13s12 5 12 13"/><path d="M4 38h32" stroke="' + O + '"/>'), normal: s4('<path d="M4 20h7l3-7 5 14 4-10 3 3h10"/><circle cx="20" cy="20" r="2" fill="' + O + '" stroke="' + O + '"/>'), hands: s4('<path d="M12 36V18a3 3 0 0 1 6 0v-6a3 3 0 0 1 6 0v8a3 3 0 0 1 6 0v8c0 5-4 8-9 8h-3c-3 0-6-2-6-4z"/><path d="M18 18v6M24 20v4" stroke="' + O + '"/>'), sex: s4('<path d="M20 34S6 25 6 15a7 7 0 0 1 14-2 7 7 0 0 1 14 2c0 10-14 19-14 19z" fill="' + O + '" stroke="' + O + '"/>'), progress: s4('<path d="M5 34h8v-8h8v-8h8v-8h6"/><path d="M28 6h7v7" stroke="' + O + '"/>'), info: s4('<rect x="5" y="7" width="30" height="26" rx="3"/><path d="M10 14h20M10 20h20M10 26h12" stroke="' + O + '"/>'), bigwin: s4('<path d="M12 6h16v8a8 8 0 0 1-16 0z"/><path d="M12 9H6a5 5 0 0 0 6 6M28 9h6a5 5 0 0 1-6 6M20 22v6M13 34h14M15 28h10v6H15z"/><circle cx="20" cy="12" r="2.5" fill="' + O + '" stroke="' + O + '"/>'), own: s4('<path d="M8 32l4-12L28 4l8 8-16 16z"/><path d="M8 32l12-4" stroke="' + O + '"/>'), gen: s4('<circle cx="20" cy="20" r="14"/><path d="M20 12v10M20 27v1" stroke="' + O + '"/>') };
const ADD = D.add;
const addKey = () => S.add;
const A = () => ADD[S.add] || ADD.nicotine;
const xHelps = () => xWord2() === "Nicotine pouches" ? " help me " : " helps me ";
Object.assign(IC, { escape: IC.switchoff, company: IC.lonely, achieve: IC.progress, new: IC.info, coffee: s4('<path d="M7 17h21v8a8 8 0 0 1-8 8h-5a8 8 0 0 1-8-8z"/><path d="M28 19h3a4 4 0 0 1 0 8h-4"/><path d="M13 12c-2-2 2-4 0-6M20 12c-2-2 2-4 0-6" stroke="' + O + '"/><path d="M5 37h26"/>'), buzz: s4('<path d="M23 4L9 23h10l-3 13 15-20H21z" fill="' + O + '" stroke="' + O + '"/>'), confidence: s4('<path d="M20 4l13 5v9c0 9-6 15-13 18C13 33 7 27 7 18V9z"/><path d="M14 20l4 4 8-9" stroke="' + O + '"/>'), pain: s4('<rect x="4" y="14" width="32" height="12" rx="6" transform="rotate(-35 20 20)"/><rect x="14" y="14" width="12" height="12" transform="rotate(-35 20 20)" fill="' + O + '" stroke="' + O + '"/>') });
if (!IC.bigwin) IC.bigwin = s4('<path d="M12 6h16v8a8 8 0 0 1-16 0z" fill="' + O + '" stroke="' + O + '"/><path d="M12 9H6c0 5 3 7 6 7M28 9h6c0 5-3 7-6 7M20 22v7M13 35h14M15 29h10v6H15z"/>');
const DEF = { own8: [], add: null, prods: [], amt: {}, hours: null, stake: null, own: "", picks: [], useOwn: false, opicks: [], rate: {}, orate: {}, story: {}, tl: null, tries: {}, goal: null, when: null, dateOwn: "", checks: {}, it: {}, swaps: [], tile: null, moments: [], tried: null, aids: [], aidsBy: null, wt: { decided: true, name: "", copied: false, money: [], book: [], clear: [], newOne: "", charity: false, slip: [], slipOwn: "", dec: "" }, start: "", crav: 0, pm: { hard: null, used: null }, slip: { when: "", where: "", voice: "" }, rv: 2, checkin: { promise: "", hard: null }, at: "pick", tool: null, seen: {}, deck: {}, wsel: {}, amtDone: false, view: "phone", loops: 28 };
const KEY = "qf4";
const clone = (o) => JSON.parse(JSON.stringify(o));
let SAVED;
try {
  SAVED = JSON.parse(localStorage.getItem(KEY) || "null");
} catch (e) {
  SAVED = null;
}
if (!SAVED || typeof SAVED !== "object") {
  try {
    const o = JSON.parse(localStorage.getItem("qf3") || "null");
    if (o && typeof o === "object") {
      SAVED = o;
      delete SAVED.rv;
    } else SAVED = null;
  } catch (e) {
    SAVED = null;
  }
}
if (!SAVED) {
  SAVED = {};
  try {
    const old = JSON.parse(localStorage.getItem("qf2") || "{}");
    if (old.view) SAVED.view = old.view;
    if (old.deck) SAVED.deck = old.deck;
  } catch (e) {
  }
}
let S = Object.assign(clone(DEF), clone(SAVED));
if (!S.tl) S.tl = clone(D.timeline);
["rate", "orate", "amt", "story", "tries", "checks", "it", "wsel", "deck", "seen", "pm", "slip", "checkin", "wt"].forEach((k) => {
  if (!S[k] || typeof S[k] !== "object" || Array.isArray(S[k])) S[k] = clone(DEF[k]);
});
["picks", "opicks", "swaps", "moments", "aids", "prods"].forEach((k) => {
  if (!Array.isArray(S[k])) S[k] = [];
});
{
  const W = S.wt;
  ["money", "book", "clear", "slip"].forEach((k) => {
    if (!Array.isArray(W[k])) W[k] = [];
  });
  ["name", "newOne", "slipOwn", "dec"].forEach((k) => {
    if (typeof W[k] !== "string") W[k] = "";
  });
  W.decided = W.decided !== false;
  W.copied = W.copied === true;
  W.charity = W.charity === true;
}
if (S.tool === "aids" || S.at === "aids") {
  S.tool = null;
  S.at = "menu";
  if (SAVED.tool === "aids" || SAVED.at === "aids") {
    SAVED.tool = null;
    SAVED.at = "menu";
  }
}
if (SAVED.rv !== 2) {
  [S, SAVED].forEach((o) => ["rate", "orate"].forEach((k) => Object.keys(o[k] || {}).forEach((id) => {
    if (o[k][id]) o[k][id] = 6 - o[k][id];
  })));
}
S.rv = 2;
SAVED.rv = 2;
const write = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(SAVED));
  } catch (e) {
  }
};
const phoneRec = (p) => p.pk ? Loc.price(p.pk) : null;
const phonePrice = (p) => {
  const r = phoneRec(p);
  return r ? Math.round(r.typ / (p.div || 1) * 100) / 100 : null;
};
// The amount a box starts on: what a heavy user spends a day in the visitor's country (data/add.json, "day").
const typSpend = (p) => {
  const v = p.day ? p.day[Loc.country()] : null;
  return v == null ? null : v;
};
const amtReady = (p) => {
  const m = amt2(p);
  return m.spend != null && m.spend > 0 && !!m.per;
};
const hoursDay = () => S.hours == null ? A().hours || 0 : S.hours;
const fmtNum = (n) => n == null ? "" : String(Math.round(n * 100) / 100);
const CARDS = D.helps.cards;
const card = (id) => {
  const c = CARDS.find((x) => x.id === id);
  const w = c && (window.Decide && Decide.word(id) || S.wsel && S.wsel[id]);
  return w ? Object.assign({}, c, { y: w }) : c;
};
const DROPPED = ["social"];
const cardsFor = () => CARDS.filter((c) => !DROPPED.includes(c.id) && !hiddenHere2(c)).map((c) => card(c.id));
const GSCR = D.helps.groups;
const groupsFor = () => GSCR.filter((g) => cardsFor().some((c) => c.group === g.id));
const coreOf = (c) => {
  const a = window.Decide && Decide.ans(c.id) || (c.coreBy || {})[addKey()] || c.core || [];
  const ln = window.Decide && Decide.line(c.id);
  return ln ? a.map((p) => p === D.v2.copeLine.now ? ln : p) : a;
};
const pickList = () => cardsFor().map((c) => c.id).filter((id) => S.picks.includes(id));
const OB = D.others.beliefs;
const ob = (id) => {
  const b = OB.find((x) => x.id === id);
  const w = b && window.Decide && Decide.word(id);
  return w ? Object.assign({}, b, { says: w }) : b;
};
const obFor = () => OB.filter((b) => !hiddenHere2(b));
const V3 = D.v3;
const ogFor = () => V3.ogroups.map((g) => Object.assign({}, g, { ids: g.ids.filter((id) => obFor().some((o) => o.id === id)) })).filter((g) => g.ids.length);
const believes = (n) => n === 4 || n === 5;
const noText = (id) => addKey() === "nicotine" && V3.no[id] || "You don't believe this, and you're right.";
const GROUPS = [{ name: "Understand it", tools: [{ id: "beliefs", name: "Beliefs", line: "What you think it gives you, and what's really going on.", min: "4", keys: ["g", "og", "bgot"] }, { id: "past", name: "Your past attempts", line: "Your story, your timeline, what lasted and what ended it.", min: "5", keys: ["tried", "story", "lineA", "lineB", "lineC", "tries"] }, { id: "how", name: "How people quit", line: "Who gets free, what helps. Every number with its source.", min: "2", keys: ["hope"] }] }, { name: "Plan it", tools: [{ id: "ifthen", name: "If-then plan", line: "Your riskiest moments, and what you'll do there instead.", min: "2", keys: ["ifmoments", "ifthen"] }, { id: "weight", name: "Give your decision weight", line: "Make your decision harder to break: who you tell, real help, a plan for a slip.", min: "3", keys: ["wcards", "wslip"] }, { id: "symptoms", name: "What you'll feel, and when", line: "Day by day: what most people feel, how long it lasts, what helps.", min: "2", keys: ["feel"] }, { id: "date", name: "Your decision and quit date", line: "Write your decision. Pick day 1. See the hard days on your calendar.", min: "4", keys: ["decide", "date", "prep"] }] }, { name: "Get through it", tools: [{ id: "day1", name: "Start day 1", line: "Tap when you really start. Your days count from here.", min: "1", keys: ["day1"] }, { id: "sos", name: "Craving now?", line: "Help in one tap: breathe, move, play, or what to do right where you are.", min: "1–10", keys: ["sos", "sosmore"] }, { id: "lesson", name: "Today's lesson", line: "One short lesson a day, with one thing to do.", min: "3", keys: ["lesson"] }, { id: "checkin", name: "Daily check-in", line: "Morning: how hard will today be? Evening: how did it go?", keys: ["checkin", "checkinpm"] }] }, { name: "Stay free", tools: [{ id: "record", name: "Your record", line: "Every clean day counts. Close calls beaten. Never resets.", keys: ["amount", "hub"] }, { id: "slip", name: "Had a slip?", line: "Save the slip, keep your days, find what set it off.", min: "2", keys: ["slip", "slipdone"] }, { id: "identity", name: "Who you are now", line: "One sentence, one tap each morning.", min: "5 s" }] }, { name: "Get help (optional)", tools: [{ id: "besides", name: "What helps besides apps", line: "Free help quitters credit most: quitlines, a doctor, texts.", min: "2", only: ["nicotine"], keys: ["besides"] }, { id: "coach", name: "Talk to a coach", line: "30 days, one to one." }] }];
const isLive = (t) => !!t.keys && (!t.only || t.only.includes(S.add));
const TOOLS = GROUPS.flatMap((g) => g.tools.map((t) => Object.assign({ group: g.name }, t)));
const PH = [{ id: "start", name: "Start", keys: ["pick", "how", "why", "qamt", "qcost", "menu"] }].concat(TOOLS.filter((t) => t.keys).map((t) => ({ id: t.id, name: t.name, keys: t.keys })));
const toolById = (id) => TOOLS.find((t) => t.id === id);
const phaseOf = (base) => Math.max(0, PH.findIndex((p) => p.keys.includes(base)));
const toolOfScreen = (base) => TOOLS.find((t) => t.keys && t.keys.includes(base));
const badMsg = (n, max, money) => Number.isNaN(n) ? money ? "Numbers only, like 7.50 (no currency sign or thousands separator)." : "Numbers only, like 10 or 2.5." : n != null && n > max ? "That's more than " + (money ? "$" : "") + max.toLocaleString("en-US") + ". Check the number." : "";
const SCR = {};
SCR.pick = { title: () => "What do you want to quit?", render(b) {
  b.append($("h2", "", "What do you want to quit?"));
  const g = $("div", "grid");
  Object.keys(ADD).forEach((k) => g.append(tile2(k, ADD[k].tile, S.add === k, () => {
    if (S.add !== k) {
      S.hours = null;
      S.stake = null;
      S.rate = {};
      S.orate = {};
      S.picks = [];
      S.opicks = [];
    }
    S.add = k;
    const ids = (ADD[k].prods || []).map((p) => p.id);
    const keep = S.prods.filter((x) => ids.includes(x));
    S.prods = ids.length > 1 ? keep : keep.length ? keep : ids.slice(0, 1);
    save2();
    go2(1);
  })));
  b.append(g);
}, noNext: true };
SCR.menu = { title: () => "Quit " + A().it, render(b) {
  const mh = $("h2", "mhead", "Quit " + A().it);
  const swl = $("button", "swlink", "Change");
  swl.type = "button";
  swl.setAttribute("aria-label", "Change what you're quitting");
  swl.onclick = () => jump2("pick");
  mh.append(swl);
  b.append(mh);
  const sw = $("span", "sw");
  sw.hidden = true;
  b.append(sw);
  const nh = $("button", "newhere", "New here? Start with Beliefs.");
  nh.type = "button";
  nh.onclick = () => openTool2("beliefs");
  b.append(nh);
  GROUPS.forEach((g) => {
    const sec = $("section", "mgrp");
    sec.append($("h3", "", g.name));
    const ul = $("div", "mlist");
    g.tools.forEach((t) => {
      const live = isLive(t);
      const r = $(live ? "button" : "div", "mrow" + (live ? "" : " soon") + (S.seen[t.id] ? " tdone" : ""));
      if (live) {
        r.type = "button";
        r.dataset.tool = t.id;
        r.onclick = () => openTool2(t.id);
      } else r.setAttribute("aria-disabled", "true");
      const top = $("span", "mtop");
      top.append($("b", "", t.name), $("span", "pill", live ? S.seen[t.id] ? "✓ Seen" : "Open" : "Soon"));
      r.append(top, $("span", "mline", t.line));
      ul.append(r);
    });
    sec.append(ul);
    b.append(sec);
  });
}, noNext: true };
SCR.how = { title: () => "How do you take it?", render(b) {
  b.append($("h2", "", A().how || "How do you take it?"), $("p", "lead", "Pick all you use."));
  const g = $("div", "grid");
  A().prods.forEach((p) => g.append(tile2(p.ic || p.id, p.tile, S.prods.includes(p.id), () => {
    S.prods = S.prods.includes(p.id) ? S.prods.filter((x) => x !== p.id) : S.prods.concat(p.id);
    save2();
    draw2();
  })));
  b.append(g);
}, next: () => S.prods.length ? "Next" : "Pick at least one", ok: () => S.prods.length > 0 };
SCR.amount = { title: () => "How much do you use?", render(b) {
  const a = A();
  const sum = $("p", "kick sum");
  const paintSum = () => {
    sum.textContent = "";
    sum.hidden = true;
    refreshFoot2();
  };
  if (a.kind === "money") {
    b.append($("h2", "", "What do you spend on it?"), $("p", "lead", "A rough guess is fine."));
    prodList2().forEach((p) => {
      const m = amt2(p);
      const r = $("div", "prow");
      const h = $("div", "ph");
      h.innerHTML = IC[p.ic || p.id] || "";
      h.append($("span", "", p.tile));
      r.append(h);
      const row = $("div", "pr");
      row.append(numBox2(m.spend, { id: "s-" + p.id, label: "What you spend on " + p.many, pre: Loc.sym(), max: 1e5, noStep: true, set: (v) => {
        m.spend = v;
      }, after: paintSum }));
      row.append(chips2([{ id: "day", label: "a day" }, { id: "week", label: "a week" }], m.per, (v) => {
        m.per = v;
        draw2();
      }));
      r.append(row);
      if (typSpend(p) == null) r.append($("p", "small", "Type what you spend."));
      b.append(r);
    });
  } else if (a.kind === "stake") {
    b.append($("h2", "", "About how much do you lose in a week?"), $("p", "lead", "What you put in minus what you won back. A rough guess is fine."));
    b.append(numBox2(S.stake, { id: "n-stake", label: "Money lost a week", pre: Loc.sym(), step: 10, max: 1e5, set: (v) => {
      S.stake = v;
    }, after: paintSum }));
  } else {
    if (S.hours == null) S.hours = a.hours;
    b.append($("h2", "", "About how many hours a day?"), $("p", "lead", "On a normal day. A rough guess is fine."));
    b.append(numBox2(S.hours, { id: "n-hours", label: "Hours a day", step: 0.5, max: 24, set: (v) => {
      S.hours = v;
    }, after: paintSum }));
  }
  b.append(sum);
  paintSum();
}, ok: () => amountOk2(), next: () => amountOk2() ? "Next" : "Fill in how much", onNext: () => {
  S.amtDone = true;
} };
SCR.cost = { title: () => "What it costs you", render(b) {
  const a = A();
  if (a.kind === "time") {
    const h = hoursDay();
    const yr = h * 365;
    b.append($("p", "kick", "What " + a.it + " costs you"), $("p", "big", Math.round(yr / 24) + " days a year"));
    const eq2 = $("div", "box eq");
    [[fmtNum(h) + " hours a day", "× 365 days", Math.round(yr).toLocaleString("en-US") + " hours a year"], [Math.round(yr).toLocaleString("en-US") + " hours", "÷ 24", Math.round(yr / 24) + " full days a year"], [Math.round(yr / 24) + " days", "× 10 years", tenYears2(h)]].forEach((r) => {
      const d2 = $("div");
      d2.append($("b", "", r[0]), $("span", "op", r[1]), $("span", "op", "="), $("b", "", r[2]));
      eq2.append(d2);
    });
    b.append(eq2, $("p", "small", "Awake hours count double: about 16 a day are yours to spend. " + h + " of them is " + Math.round(h / 16 * 100) + " in 100."));
    changeAmounts2(b);
    return;
  }
  const d = perDay2();
  b.append($("p", "kick", "What " + a.it + " costs you"), $("p", "big", usd(d * 365) + " a year"));
  const eq = $("div", "box eq");
  if (a.kind === "money") prodList2().forEach((p) => {
    const m = amt2(p);
    const r = $("div");
    if (!amtReady(p)) {
      r.append($("b", "", p.tile), $("span", "op", "not filled in yet"));
      eq.append(r);
      return;
    }
    r.append($("b", "", p.tile), $("span", "op", "="), $("b", "", usd(m.spend)), $("span", "op", m.per === "day" ? "a day" : "a week"));
    eq.append(r);
  });
  else {
    const r = $("div");
    r.append($("b", "", usd(S.stake || 0)), $("span", "op", "a week ÷ 7 ="), $("b", "", usd(d)), $("span", "op", "a day"));
    eq.append(r);
  }
  const t = $("div", "tot");
  t.append($("span", "", "Together"), $("b", "", usd(d)), $("span", "op", "a day"));
  eq.append(t);
  b.append(eq);
  const lad = $("div", "ladder");
  const top = d * 3650;
  [["A week", 7], ["A month", 30.4], ["A year", 365], ["10 years", 3650]].forEach((x) => {
    const r = $("div", "lad");
    const tr = $("div", "tr");
    const i = $("i");
    i.style.width = (top > 0 ? Math.max(1, d * x[1] / top * 100) : 1) + "%";
    tr.append(i);
    r.append($("span", "", x[0]), tr, $("b", "", usd(d * x[1])));
    lad.append(r);
  });
  b.append(lad, $("p", "small", a.kind === "stake" ? "Your normal week, kept flat for ten years." : "Today's prices, kept flat. Prices usually rise, so the real 10-year sum is likely higher."));
  changeAmounts2(b);
} };
SCR.g = { title: (gid) => xWord2() + xHelps().trimEnd() + "… · " + (GSCR.find((g) => g.id === gid) || {}).name, render(b, gid) {
  const gs = groupsFor();
  const gi = gs.findIndex((g2) => g2.id === gid);
  const last = gi === gs.length - 1;
  rateHead2(b, "g:" + gid, gs[gi].name);
  const g = $("div", "rlist");
  cardsFor().filter((c) => c.group === gid).forEach((c) => g.append(rateRow2(cardLabel2(c), S.rate[c.id], (n) => {
    S.rate[c.id] = n;
  })));
  b.append(g);
  if (last) {
    const f = $("div", "field");
    const lb = $("label", "", "Something else? In your own words");
    lb.htmlFor = "own";
    const inp = $("input");
    inp.type = "text";
    inp.id = "own";
    inp.value = S.own;
    inp.placeholder = "e.g. get through the afternoon at work";
    inp.addEventListener("input", () => {
      S.own = inp.value;
      S.useOwn = !!inp.value.trim();
      save2();
      const nb = document.querySelector("#app .foot .btn");
      if (nb) {
        nb.textContent = SCR.g.next(gid);
        nb.disabled = !SCR.g.ok(gid);
      }
    });
    f.append(lb, inp);
    b.append(f);
  }
  if (gi === 0) {
    const I = D.others.intro;
    const dt = $("details", "whyd");
    dt.append($("summary", "", I.title));
    para2(dt, I.paras);
    if (I.steps.length) {
      const ol = $("ol", "steps");
      I.steps.forEach((st) => {
        const li = $("li");
        li.append($("b", "", st.step + ". "), document.createTextNode(st.line));
        ol.append(li);
      });
      dt.append(ol);
    }
    b.append(dt);
  }
}, next: (gid) => SCR.g.ok(gid) ? "Next" : "Rate each one to go on", ok: (gid) => cardsFor().filter((c) => c.group === gid).every((c) => S.rate[c.id]) };
SCR.og = { title: (gid) => (V3.ogroups.find((g) => g.id === gid) || {}).name, render(b, gid) {
  const g = ogFor().find((x) => x.id === gid);
  rateHead2(b, "og:" + gid, g.name);
  const l = $("div", "rlist");
  g.ids.forEach((id) => {
    const o = ob(id);
    l.append(rateRow2(o.says, S.orate[id], (n) => {
      S.orate[id] = n;
    }));
  });
  b.append(l);
}, next: (gid) => SCR.og.ok(gid) ? rateScreens2().slice(-1)[0] === "og:" + gid ? "See your answers" : "Next" : "Rate each one to go on", ok: (gid) => {
  const g = ogFor().find((x) => x.id === gid);
  return !g || g.ids.every((id) => S.orate[id]);
} };
SCR.bintro = { title: () => "Before the answers", render(b) {
  const o = window.Decide && Decide.bintro() || D.v2.bintro.opts[0];
  if (!allBelieved2().length) {
    b.append($("p", "kick", "Your beliefs"), $("h2", "", "You didn't agree with any of them."));
  } else b.append($("p", "kick", "Your beliefs"), $("h2", "", fillB2(o[1])));
  const ul = $("div", "seen");
  if (S.useOwn && S.own.trim()) {
    const d = $("div");
    d.append($("b", "", "“" + S.own.trim() + "”"));
    ul.append(d);
  }
  pickList().forEach((id) => {
    const d = $("div");
    d.append($("b", "", "“" + xWord2() + xHelps() + card(id).y + "”"));
    ul.append(d);
  });
  obFor().filter((x) => S.opicks.includes(x.id)).forEach((x) => {
    const d = $("div");
    d.append($("b", "", "“" + x.says + "”"));
    ul.append(d);
  });
  if (!allBelieved2().length) {
    b.append($("p", "lead", "Next: why you're right."));
    return;
  }
  b.append(ul, $("p", "lead", fillB2(o[2])));
}, next: () => "Show me" };
const SCALE = ["disagree strongly", "disagree", "neither", "agree", "agree strongly"];
const yourAns = (n) => n ? " · Your answer: " + n + " (" + SCALE[n - 1] + ")" : "";
SCR.ans = { title: (id) => id === "own" ? "Your own words" : xWord2() + xHelps() + card(id).y, render(b, id) {
  const all = allBelieved2();
  const n = all.indexOf(id) + 1;
  if (id === "own") {
    const o = { head: ["“" + S.own.trim() + "”", ""], core: D.ownAnswer.core, test: D.ownAnswer.test, punch: D.ownAnswer.punch };
    answer2(b, o, "Belief " + n + " of " + all.length + " · your own words", false);
    return;
  }
  const c = card(id);
  if (c.new) {
    const k = $("p", "kick", "Belief " + n + " of " + all.length);
    const bl = $("h2", "bl");
    bl.append(document.createTextNode(xWord2() + xHelps()), $("em", "", c.y));
    b.append(k, bl);
    b.append($("p", "note", "New card from the research. Its answer gets written once you say yes to the card. The pool below is already real."));
    poolList2(b, id);
    return;
  }
  if (!coreOf(c).length) {
    const k = $("p", "kick", "Belief " + n + " of " + all.length);
    const bl = $("h2", "bl");
    bl.append(document.createTextNode(xWord2() + xHelps()), $("em", "", c.y));
    b.append(k, bl, $("p", "note", "No answer written for " + A().it + " yet. Nicotine comes first; the options are one tap away on the strip."));
    return;
  }
  answer2(b, { head: [xWord2() + xHelps(), c.y], core: coreOf(c), lines: c.lines, fact: c.fact, test: c.test, punch: c.punch }, "Belief " + n + " of " + all.length + yourAns(S.rate[id]), true);
} };
SCR.others = { title: () => "Other things people tell themselves", render(b) {
  b.append($("p", "kick", "Beliefs, part 2"), $("h2", "", "Other things people tell themselves"), $("p", "lead", "Tick any you've thought, even once. Each gets an answer."));
  const l = $("div", "blist");
  obFor().forEach((o) => {
    const bt = $("button", "bi");
    bt.type = "button";
    bt.setAttribute("aria-pressed", String(S.opicks.includes(o.id)));
    bt.append($("span", "", "“" + o.says + "”"));
    const tk = $("span", "tk", "✓");
    bt.append(tk);
    bt.onclick = () => {
      S.opicks = S.opicks.includes(o.id) ? S.opicks.filter((x) => x !== o.id) : S.opicks.concat(o.id);
      save2();
      draw2();
    };
    l.append(bt);
  });
  b.append(l);
}, next: () => S.opicks.length ? "See the answers (" + obFor().filter((o) => S.opicks.includes(o.id)).length + ")" : "None of these, next" };
SCR.oans = { title: (id) => "“" + ob(id).says + "”", render(b, id) {
  const all = allBelieved2();
  const o = ob(id);
  answer2(b, { head: ["“" + o.says + "”", ""], core: window.Decide && Decide.ans(id) || o.core, lines: o.lines, fact: o.fact, test: o.test, punch: o.punch }, "Belief " + (all.indexOf("o:" + id) + 1) + " of " + all.length + yourAns(S.orate[id]), true);
  if (id === "nottime") waiting2(b);
} };
SCR.bno = { title: () => "The ones you don't believe", render(b) {
  const L = noList2();
  b.append($("p", "kick", "Your beliefs"), $("h2", "", "You're right about these"), $("p", "lead", "You rated these 1, 2 or 3. Here's why you're right."));
  const w = $("div", "nolist");
  L.forEach((x) => {
    const d = $("div", "noq");
    d.append($("p", "noh", x.q), $("p", "non", "Your answer: " + x.n + " (" + SCALE[x.n - 1] + ")"));
    x.t.split(/\n{2,}/).forEach((t) => d.append($("p", "", t)));
    w.append(d);
  });
  b.append(w);
} };
SCR.bdone = { title: () => "What you've seen through", render(b) {
  b.append($("p", "kick", "Beliefs, done"), $("h2", "", "What you've looked at"), $("p", "lead", "Keep these lines. They come back in your plan, on hard days and after a craving."));
  const w = $("div", "seen");
  pickList().forEach((id) => {
    const c = card(id);
    if (c.new || !c.punch) return;
    const d = $("div");
    d.append($("b", "", xWord2() + xHelps() + c.y), $("span", "", c.punch));
    w.append(d);
  });
  obFor().filter((o) => S.opicks.includes(o.id) && o.punch).forEach((o) => {
    const d = $("div");
    d.append($("b", "", "“" + o.says + "”"), $("span", "", o.punch));
    w.append(d);
  });
  if (!w.children.length) b.append($("p", "lead", "You didn't agree with any of them, so there is nothing to keep from this part."));
  else b.append(w);
}, next: () => "Next: your timeline" };
SCR.story = { title: () => "Your addiction timeline", render(b) {
  b.append($("p", "kick", "Your timeline"), $("h2", "", "Write your story"), $("p", "lead", "How you got here, in your own words. Write as much or as little as you like. Nobody sees this but you."));
  D.storyQs.filter((q) => !(S.tried === "no" && (q.id === "tries" || q.id === "helped"))).forEach((q) => b.append(field2(q.q, q.hint, S.story[q.id], (v) => {
    S.story[q.id] = v;
  }, { area: true, id: "st-" + q.id, ph: q.ph })));
}, next: () => S.tried === "no" ? "Next" : "Next: put it on a line" };
const tlSorted = () => S.tl.slice().sort((a, b) => a.y - b.y);
let tlSel = null;
const short = (s, n) => s.length > n ? s.slice(0, n - 1) + "…" : s;
SCR.lineA = { title: () => "Timeline, look A: pins on a line", render(b) {
  tlHead2(b, "A", "Each pin is a moment. Drag it to the right year. These start at typical places; move them to yours.");
  const fig = $("div", "tlfig");
  fig.style.height = "300px";
  b.append(fig);
  const draw1 = () => {
    const W = fig.clientWidth || 360, Hh = 300, m = 22, [a, z] = yearSpan2(), X = (y) => m + (y - a) / (z - a) * (W - 2 * m), mid = 150;
    const lanes = [-1, 1, -2, 2];
    const lane = [-58, 58, -112, 112];
    let h = "";
    h += '<line x1="' + m + '" x2="' + (W - m) + '" y1="' + mid + '" y2="' + mid + '" stroke="#3a414c" stroke-width="3"/>';
    for (let y = Math.ceil(a); y <= z; y++) {
      if ((y - Math.ceil(a)) % (W < 520 ? 3 : 2)) continue;
      h += '<text class="ax" x="' + X(y) + '" y="' + (mid + 6) + '" dy="14" text-anchor="middle" stroke-width="0">' + y + "</text>";
    }
    tlSorted().forEach((p, i) => {
      const x = X(p.y), dy = lane[i % 4], col = p.kind === "try" ? "#4ade80" : p.kind === "now" ? "#ffffff" : "#ff6b35", ty = mid + dy, anchor = x < W * 0.22 ? "start" : x > W * 0.78 ? "end" : "middle";
      h += '<line x1="' + x + '" x2="' + x + '" y1="' + mid + '" y2="' + (ty + (dy < 0 ? 6 : -14)) + '" stroke="' + col + '" stroke-width="1.5" opacity=".7"/>';
      h += '<text x="' + x + '" y="' + ty + '" text-anchor="' + anchor + '"' + (p.id === tlSel ? ' style="fill:#ffd9c9"' : "") + ">" + esc(short(p.label, W < 520 ? 18 : 28)) + "</text>";
      h += '<text class="ax" x="' + x + '" y="' + ty + '" dy="' + (dy < 0 ? -15 : 15) + '" text-anchor="' + anchor + '">' + Math.floor(p.y) + "</text>";
      h += '<g class="hit" data-id="' + esc(p.id) + '"><circle cx="' + x + '" cy="' + mid + '" r="20" fill="transparent"/><circle cx="' + x + '" cy="' + mid + '" r="' + (p.id === tlSel ? 10 : 8) + '" fill="' + col + '" stroke="#121212" stroke-width="3"/></g>';
    });
    fig.innerHTML = '<svg viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="Your timeline: pins on a line">' + h + "</svg>";
  };
  draw1();
  dragFig2(fig, (px) => {
    const W = fig.clientWidth, m = 22, [a, z] = yearSpan2();
    return Math.max(a, Math.min(z, a + (px - m) / (W - 2 * m) * (z - a)));
  }, null, draw1);
  tlEditor2(b, draw1);
} };
SCR.lineB = { title: () => "Timeline, look B: the curve", render(b) {
  tlHead2(b, "B", "How much you used, over the years. Drag a point sideways for the year, up or down for how much. Green points are tries to stop.");
  const fig = $("div", "tlfig");
  fig.style.height = "340px";
  b.append(fig);
  const geo = () => {
    const W = fig.clientWidth || 360;
    return { W, Hh: 340, l: 16, r: 16, t: 34, bt: 76 };
  };
  const draw22 = () => {
    const g = geo(), [a, z] = yearSpan2(), X = (y) => g.l + (y - a) / (z - a) * (g.W - g.l - g.r), Y = (u) => g.t + (10 - u) / 10 * (g.Hh - g.t - g.bt);
    const P = tlSorted();
    let h = "";
    h += '<text class="ax" x="' + g.l + '" y="' + (g.t - 14) + '">a lot</text><text class="ax" x="' + g.l + '" y="' + (Y(0) - 7) + '">none</text>';
    h += '<line x1="' + g.l + '" x2="' + (g.W - g.r) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="#3a414c" stroke-width="2"/>';
    for (let y = Math.ceil(a); y <= z; y++) {
      if ((y - Math.ceil(a)) % (g.W < 520 ? 3 : 2)) continue;
      h += '<text class="ax" x="' + X(y) + '" y="' + (Y(0) + 17) + '" text-anchor="middle">' + y + "</text>";
    }
    const pts = P.map((p) => [X(p.y), Y(p.use)]);
    let d = "M" + pts[0][0] + "," + pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]), cl = (v) => Math.max(lo, Math.min(hi, v));
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, cl(p1[1] + (p2[1] - p0[1]) / 6)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, cl(p2[1] - (p3[1] - p1[1]) / 6)];
      d += " C" + c1[0] + "," + c1[1] + " " + c2[0] + "," + c2[1] + " " + p2[0] + "," + p2[1];
    }
    h += '<path d="' + d + " L" + pts[pts.length - 1][0] + "," + Y(0) + " L" + pts[0][0] + "," + Y(0) + 'Z" fill="rgba(255,107,53,.16)"/><path d="' + d + '" stroke="#ff6b35" stroke-width="3" fill="none"/>';
    P.forEach((p, i) => {
      const x = pts[i][0], y = pts[i][1], col = p.kind === "try" ? "#4ade80" : p.kind === "now" ? "#ffffff" : "#ff6b35", up = p.kind === "try" ? -1 : i % 2 ? 1 : -1, anchor = x < g.W * 0.22 ? "start" : x > g.W * 0.78 ? "end" : "middle";
      const tn = P.slice(0, i).filter((q) => q.kind === "try").length;
      const ty = p.kind === "try" ? Y(0) + 36 + tn % 2 * 18 : Math.max(14, Math.min(Y(0) - 14, y + up * 20));
      h += '<text x="' + x + '" y="' + ty + '" text-anchor="' + anchor + '"' + (p.id === tlSel ? ' style="fill:#ffd9c9"' : "") + ">" + esc(short(p.label, g.W < 520 ? 17 : 26)) + "</text>";
      h += '<g class="hit" data-id="' + esc(p.id) + '"><circle cx="' + x + '" cy="' + y + '" r="20" fill="transparent"/><circle cx="' + x + '" cy="' + y + '" r="' + (p.id === tlSel ? 10 : 8) + '" fill="' + col + '" stroke="#121212" stroke-width="3"/></g>';
    });
    fig.innerHTML = '<svg viewBox="0 0 ' + g.W + " " + g.Hh + '" role="img" aria-label="Your timeline: how much you used over the years">' + h + "</svg>";
  };
  draw22();
  dragFig2(fig, (px) => {
    const g = geo(), [a, z] = yearSpan2();
    return Math.max(a, Math.min(z, a + (px - g.l) / (g.W - g.l - g.r) * (z - a)));
  }, (py) => {
    const g = geo();
    return 10 - (py - g.t) / (g.Hh - g.t - g.bt) * 10;
  }, draw22);
  tlEditor2(b, draw22);
} };
SCR.lineC = { title: () => "Timeline, look C: your story path", render(b) {
  tlHead2(b, "C", "Your moments, top to bottom. Move a moment with the arrows, and say how it felt then.");
  const w = $("div", "vt");
  tlSorted().forEach((p) => {
    const c = $("div", "vc" + (p.kind === "try" ? " try" : p.kind === "now" ? " now" : ""));
    c.append($("span", "yr", String(Math.floor(p.y))));
    const i = $("input");
    i.type = "text";
    i.value = p.label;
    i.setAttribute("aria-label", "Name of this moment");
    i.addEventListener("change", () => {
      p.label = i.value;
      save2();
    });
    const r = $("div", "vr");
    if (p.kind !== "now") {
      const up = $("button", "", "▲");
      up.type = "button";
      up.setAttribute("aria-label", "One year earlier");
      up.onclick = () => {
        p.y -= 1;
        save2();
        draw2();
      };
      const dn = $("button", "", "▼");
      dn.type = "button";
      dn.setAttribute("aria-label", "One year later");
      dn.onclick = () => {
        p.y = Math.min(2026.9, p.y + 1);
        save2();
        draw2();
      };
      r.append(up, dn);
    }
    const md = $("div", "mood");
    [["good", "Felt good"], ["mixed", "Mixed"], ["bad", "Felt bad"]].forEach((m) => {
      const bt = $("button", "", m[1]);
      bt.type = "button";
      bt.setAttribute("aria-pressed", String(p.mood === m[0]));
      bt.onclick = () => {
        p.mood = p.mood === m[0] ? "" : m[0];
        save2();
        draw2();
      };
      md.append(bt);
    });
    r.append(md);
    c.append(i, r);
    w.append(c);
  });
  b.append(w);
  const add = $("button", "ghost", "+ Add a moment");
  add.type = "button";
  add.onclick = () => {
    S.tl.push({ id: "m" + Date.now().toString(36), label: "New moment", y: 2022, kind: "event", use: 5, mood: "" });
    save2();
    draw2();
  };
  b.append(add);
} };
SCR.tries = { title: () => "Your tries to stop", render(b) {
  b.append($("p", "kick", "Your timeline"), $("h2", "", "Your tries to stop"), $("p", "lead", "The green points on your timeline. A rough guess is fine; every field is optional."));
  const T = tlSorted().filter((p) => p.kind === "try");
  T.forEach((p) => {
    const st = S.tries[p.id] || (S.tries[p.id] = { len: "", why: "", ends: [], helped: [] });
    const box = $("div", "box");
    box.append($("h3", "", p.label + " · " + Math.floor(p.y)));
    const f1 = $("div", "field");
    f1.append($("label", "", "How long did it last?"), chips2(D.lens, st.len, (v) => {
      st.len = v;
      save2();
      draw2();
    }));
    box.append(f1);
    box.append(field2("What pulled you back? In your words first.", "", st.why, (v) => {
      st.why = v;
    }, { area: true, id: "why-" + p.id, ph: "e.g. a night out, someone offered me one" }));
    box.append(chips2(D.live.endings.map((e) => ({ id: e.id, label: e.label })), st.ends, (v) => {
      st.ends = st.ends.includes(v) ? st.ends.filter((x) => x !== v) : st.ends.concat(v);
      save2();
      draw2();
    }, true));
    const f3 = $("div", "field");
    f3.append($("label", "", "What helped, even for a while?"), chips2(D.live.helped.filter((e) => fitLine2(e.label)).map((e) => ({ id: e.id, label: e.label })), st.helped, (v) => {
      st.helped = st.helped.includes(v) ? st.helped.filter((x) => x !== v) : st.helped.concat(v);
      save2();
      draw2();
    }, true));
    box.append(f3);
    b.append(box);
  });
  const r = $("div", "box soft");
  r.append($("h3", "", "Many tries are common"), $("p", "", D.live.many), $("p", "small", "An average across many people, not a forecast for you."));
  b.append(r);
} };
SCR.hope = { title: () => "How people quit", render(b) {
  b.append($("p", "kick", "How people quit"), $("h2", "", D.how.title), $("p", "lead", D.how.lead));
  let w = $("div", "hope");
  D.how.cards.forEach((c) => {
    if (c.h) {
      if (w.childNodes.length) b.append(w);
      b.append($("h3", "", c.h));
      w = $("div", "hope");
      return;
    }
    const d = $("div", "hc");
    d.append($("span", "hn", c.big), $("p", "", c.head));
    w.append(d);
  });
  b.append(w);
} };
const dstr = (d) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
SCR.date = { title: () => "Your quit date", render(b) {
  b.append($("p", "kick", "Your plan"), $("h2", "", "Your quit date"));
  const f0 = $("div", "field");
  f0.append($("label", "", "What do you want?"), chips2([{ id: "stop", label: "Stop for good" }, { id: "break", label: "A break first, to test it" }, { id: "notyet", label: "Not ready yet" }], S.goal, (v) => {
    S.goal = v;
    save2();
    draw2();
  }));
  b.append(f0);
  if (!S.goal) return;
  if (S.goal === "notyet") {
    b.append($("p", "lead", D.date.notyet));
    waiting2(b);
    return;
  }
  const f1 = $("div", "field");
  f1.append($("label", "", "When is day 1?"), chips2([{ id: "1", label: "Tomorrow" }, { id: "3", label: "In 3 days" }, { id: "mon", label: "Next Monday" }, { id: "14", label: "In 2 weeks" }, { id: "own", label: "Pick a date" }], S.when, (v) => {
    S.when = v;
    save2();
    draw2();
  }));
  if (S.when === "own") {
    const i = $("input");
    i.type = "date";
    i.id = "qdate";
    i.min = isoDay(TODAY);
    i.value = S.dateOwn || "";
    i.addEventListener("change", () => {
      S.dateOwn = i.value;
      save2();
      draw2();
    });
    f1.append(i);
  }
  b.append(f1);
  if (S.when === "own" && S.dateOwn && !ownOk()) {
    const e = $("p", "err", "That day has passed. Pick today or a later day.");
    e.setAttribute("role", "alert");
    b.append(e);
    return;
  }
  if (!S.when || S.when === "own" && !S.dateOwn) return;
  const q = quitDate2();
  const days = Math.round((q - TODAY) / 864e5);
  const box = $("div", "box");
  box.append($("p", "big", dstr(q)), $("p", "lead", (days === 1 ? "1 day" : days + " days") + " to get ready. " + D.date.soonLine));
  b.append(box);
  const fx = $("div", "xf");
  fx.append($("small", "", "A fact"), $("span", "", D.date.fact.text));
  b.append(fx);
  if (D.date.more && D.date.more.length) {
    const m = $("div", "box soft");
    m.append($("h3", "", "Around your date"));
    const ul = $("ul");
    ul.style.margin = "0";
    ul.style.paddingLeft = "20px";
    D.date.more.forEach((x) => ul.append($("li", "", x)));
    m.append(ul);
    b.append(m);
  }
}, next: () => S.goal === "notyet" ? "Next" : "Next: get ready", ok: () => S.goal === "notyet" || !!S.goal && !!S.when && (S.when !== "own" || ownOk()) };
SCR.prep = { title: () => "Until day 1", render(b) {
  const q = quitDate2();
  b.append($("p", "kick", "Your plan"), $("h2", "", "Until day 1"));
  if (!q) {
    b.append($("p", "lead", "Pick your day 1 first."));
    const g = $("button", "ghost", "Pick a quit date");
    g.type = "button";
    g.onclick = () => jump2("date");
    b.append(g);
    return;
  }
  const days = Math.max(1, Math.round((q - TODAY) / 864e5));
  b.append($("p", "lead", "A few small jobs each day, so day 1 isn't a surprise. Tick them as you go."));
  const w = $("div", "days");
  D.date.prep.forEach((d) => {
    const off = d.day;
    if (off < 0 && -off > days) return;
    const when = new Date(q);
    when.setDate(q.getDate() + (off < 0 ? off : off - 1));
    const r = $("div", "day");
    const dn = $("div", "dn", d.name);
    dn.append($("small", "", when.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })));
    r.append(dn);
    const ul = $("ul");
    d.tasks.forEach((t, i) => {
      const k = d.day + ":" + i;
      const li = $("li");
      const c = $("button", "", "✓");
      c.type = "button";
      c.setAttribute("aria-label", "Done");
      c.setAttribute("aria-pressed", String(!!S.checks[k]));
      c.onclick = () => {
        S.checks[k] = !S.checks[k];
        save2();
        draw2();
      };
      li.append(c, $("span", "", t));
      ul.append(li);
    });
    r.append(ul);
    w.append(r);
  });
  b.append(w);
  const tb = $("div", "box soft");
  tb.append($("h3", "", "Tell someone"), $("p", "small", "Change the words if you like."));
  if (S.tellMsg == null || !S.tellEdited) S.tellMsg = D.date.tell.replace("{date}", q.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }));
  const ta = $("textarea");
  ta.id = "tell";
  ta.value = S.tellMsg;
  ta.setAttribute("aria-label", "Message to send");
  ta.addEventListener("input", () => {
    S.tellMsg = ta.value;
    S.tellEdited = true;
    save2();
  });
  const a = $("a", "ghost", "Open in messages");
  a.href = "sms:?&body=" + encodeURIComponent(S.tellMsg);
  a.style.display = "inline-flex";
  a.style.alignItems = "center";
  a.style.justifySelf = "start";
  a.style.textDecoration = "none";
  tb.append(ta, a);
  b.append(tb);
} };
const lc1 = (t) => /^I\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
SCR.feel = { title: () => "What you'll feel, and when", render(b) {
  const F = (D.feel2 || {})[S.add];
  const dn = dayNo();
  b.append($("p", "kick", "Your plan"), $("h2", "", "What you'll feel, and when"));
  const link = (F2, id) => {
    const r = F2.refs[id];
    const a = $("a", "fr", r.short);
    a.href = r.link;
    a.target = "_blank";
    a.rel = "noopener";
    return a;
  };
  const cites = (F2, ids) => {
    const p = $("p", "fcite", "Sources: ");
    ids.forEach((id, i) => {
      if (i) p.append(" · ");
      p.append(link(F2, id));
    });
    return p;
  };
  if (FIT_TOP.withdrawal[S.add] && F && F.safety) {
    const w = $("div", "xl");
    w.append($("b", "", FIT_TOP.withdrawal[S.add]), cites(F, F.safety.refs));
    b.append(w);
  }
  if (!F || !F.groups.length) {
    b.append($("p", "lead", F ? F.who : "No study has followed this week by week yet."));
    return;
  }
  const G = F.groups;
  let at = Math.min(S.feelTab || 0, G.length - 1);
  const tabs = $("div", "ft");
  tabs.setAttribute("role", "tablist");
  const pan = $("div", "box fg");
  const claim = (c) => {
    const d = $("div", "fc");
    d.append($("p", "", c.text), cites(F, c.refs));
    return d;
  };
  const paint = () => {
    pan.replaceChildren();
    [...tabs.children].forEach((t, i) => {
      t.classList.toggle("on", i === at);
      t.setAttribute("aria-selected", i === at ? "true" : "false");
    });
    const g = G[at];
    pan.append($("b", "fh", g.title));
    if (g.weeks) {
      const wk = $("div", "wk");
      g.weeks.forEach((v, w) => {
        const i = $("i");
        if (v == null) i.className = "nd";
        else if (v) i.style.background = "rgba(163,171,184," + (0.1 + v * 0.2) + ")";
        if (dn && Math.ceil(dn / 7) === w + 1) i.classList.add("cur");
        wk.append(i);
      });
      const lab = $("div", "wkl");
      ["Wk 1", "Wk 2", "Wk 3", "Wk 4", "Wk 5", "Wk 6"].forEach((x) => lab.append($("span", "", x)));
      pan.append(wk, lab);
    }
    pan.append($("p", "fchips", g.feelings.join(", ")));
    pan.append(claim(g.claims[0]));
    const more = $("details", "fmore");
    more.append($("summary", "", "More findings, what helps, the studies"));
    g.claims.slice(1).forEach((c) => more.append(claim(c)));
    const helps = (g.helps || []).filter((h) => !h.prods || h.prods.some((p) => (S.prods || []).includes(p)));
    if (helps.length) {
      const hb = $("div", "fhelp");
      hb.append($("b", "", "What helps"));
      helps.forEach((h) => {
        const d = $("div", "fc");
        d.append($("p", "", h.text));
        if (h.refs) d.append(cites(F, h.refs));
        hb.append(d);
      });
      more.append(hb);
    }
    const ids = [...new Set(g.claims.flatMap((c) => c.refs).concat(helps.flatMap((h) => h.refs || [])))];
    const st = $("div", "fhelp");
    st.append($("b", "", "The studies (" + ids.length + ")"));
    ids.forEach((id) => {
      const r = F.refs[id];
      const d = $("div", "fc");
      const a = $("a", "fr", r.cite);
      a.href = r.link;
      a.target = "_blank";
      a.rel = "noopener";
      d.append(a, $("p", "small", r.says));
      st.append(d);
    });
    st.append($("p", "small", "Who was studied: " + F.who));
    if (g.weeks && g.weeks.includes(null)) st.append($("p", "small", "Striped weeks: no study measured them."));
    more.append(st);
    pan.append(more);
  };
  if (G.length > 1) G.forEach((g, i) => {
    const t = $("button", "", g.when);
    t.type = "button";
    t.setAttribute("role", "tab");
    t.onclick = () => {
      at = i;
      S.feelTab = i;
      paint();
    };
    tabs.append(t);
  });
  if (G.length > 1) b.append(tabs);
  b.append(pan, $("p", "small fwho", F.short));
  paint();
} };
SCR.hub = { title: () => "Every day: your home screen", render(b) {
  const d = perDay2();
  const dn = dayNo();
  const clean = dn ? dn - 1 : 11;
  b.append($("p", "kick", dn ? "Day " + dn : "Day 12"), $("h2", "", "Your quit, today"));
  if (!dn) {
    b.append($("p", "note", "Example: what it looks like 12 days in, with one slip. Your own days start when you tap Start day 1."));
    const sd = $("button", "ghost", "Start day 1");
    sd.type = "button";
    sd.onclick = () => switchTool2("day1");
    b.append(sd);
  }
  const t = $("div", "hubtop");
  [[clean + "", dn ? "clean days so far" : "clean days of 12"], [A().kind === "time" ? Math.round(hoursDay() * clean) + " h" : usd(d * clean), A().kind === "time" ? "time back" : "kept"], [dn ? String(S.crav || 0) : "5", "cravings ridden out"]].forEach((x) => {
    const s = $("div", "stat");
    s.append($("b", "", x[0]), $("span", "", x[1]));
    t.append(s);
  });
  b.append(t);
  const xp = $("div", "xp");
  const lvl = Math.floor(S.loops / 10) + 1;
  xp.append($("span", "small", "Habit loops rewired"), $("span", "n", String(S.loops)), $("p", "lead", "Every craving you ride out, every swap you use, every check-in rewires one loop."));
  const bar = $("div", "xpbar");
  const fi = $("i");
  fi.style.width = S.loops % 10 * 10 + "%";
  bar.append(fi);
  xp.append(bar, $("p", "small", "Level " + lvl + ". " + (10 - S.loops % 10) + " more to level " + (lvl + 1) + "."));
  b.append(xp);
  const st = $("div", "strip");
  for (let i = 0; i < 14; i++) {
    const c = $("i", dn ? dn - 13 + i >= 1 && i < 13 ? "c" : "" : i < 12 ? i === 6 ? "s" : "c" : "");
    if (dn ? i === 13 : i === 11) c.classList.add("t");
    st.append(c);
  }
  b.append($("p", "small", dn ? "Your last two weeks: green clean, white outline today" : "Your last two weeks: green clean, red the slip, white outline today"), st);
  const a4 = $("div", "acts4");
  [["Craving now?", "Help in one tap", "sos", true], ["Check in", "Morning promise, evening result", "checkin"], [toolById("slip").name, toolById("slip").line.replace(/\.$/, ""), "slip"], ["Today's lesson", (dayNo() ? "Day " + dayNo() : "Before day 1") + ", two minutes", "lesson"]].forEach((x) => {
    const bt = $("button", x[3] ? "hot" : "");
    bt.type = "button";
    bt.append($("span", "", x[0]), $("small", "", x[1]));
    bt.onclick = () => jump2(x[2]);
    a4.append(bt);
  });
  b.append(a4);
  changeAmounts2(b);
} };
let ring = null;
SCR.sos = { title: () => "Craving now?", render(b) {
  b.append($("h2", "", "Craving now?"), $("p", "lead", "Give it ten minutes. Pick anything below while the clock runs."));
  const rg = $("div", "ring");
  const inner = $("div");
  const tb = $("b", "", "10:00");
  inner.append(tb, $("small", "", "until it eases"));
  rg.append(inner);
  b.append(rg);
  let left = 600;
  clearInterval(ring);
  const tick = () => {
    tb.textContent = Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0");
    rg.style.setProperty("--p", left / 6 + "%");
  };
  ring = setInterval(() => {
    if (!document.body.contains(tb)) {
      clearInterval(ring);
      return;
    }
    left = Math.max(0, left - 1);
    tick();
    if (!left) {
      clearInterval(ring);
      go2(1);
    }
  }, 1e3);
  tick();
  const sh = $("div", "shelf");
  const info = $("div", "box soft");
  info.hidden = true;
  D.sos.tiles.forEach((t) => {
    const bt = $("button", t.new ? "new" : "");
    bt.type = "button";
    const nm = $("span", "", t.name);
    if (t.new) nm.append($("span", "tag", "New"));
    bt.append(nm, $("small", "", t.line));
    bt.onclick = () => {
      info.hidden = false;
      info.replaceChildren($("h3", "", t.name), $("p", "", t.what));
      if (t.name === "What is it telling you?") tellingInfo2(info);
      info.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    sh.append(bt);
  });
  b.append(sh, info);
  const su = D.sos.setup;
  const sb = $("div", "box soft");
  const sh3 = $("h3", "", su.title);
  sh3.append($("span", "tag", "New"));
  sb.append(sh3, $("p", "small", su.line));
  const ul = $("ul");
  ul.style.margin = "0";
  ul.style.paddingLeft = "20px";
  su.items.filter((x) => fitLine2(x)).forEach((x) => ul.append($("li", "", x)));
  sb.append(ul);
  b.append(sb);
  const sk = $("button", "ghost rv-only", "Skip to the 10-minute mark (review only)");
  sk.type = "button";
  sk.onclick = () => go2(1);
  b.append(sk);
}, next: () => "I'm through it" };
SCR.sosmore = { title: () => "Ten minutes: how is it now?", render(b) {
  b.append($("h2", "", "Ten minutes. How is it now?"));
  const ans = $("div", "acts4");
  const ok = $("button", "hot");
  ok.type = "button";
  ok.append($("span", "", "Gone, or almost"), $("small", "", "Saved as a craving ridden out"));
  const msg = $("p", "kick");
  msg.hidden = true;
  ok.onclick = () => {
    S.loops += 1;
    S.crav = (S.crav || 0) + 1;
    commit2();
    msg.hidden = false;
    msg.textContent = "Loop rewired: " + S.loops + ". That's one more time it didn't win.";
  };
  const used = $("button");
  used.type = "button";
  used.append($("span", "", "I used"), $("small", "", toolById("slip").name));
  used.onclick = () => jump2("slip");
  ans.append(ok, used);
  b.append(ans, msg);
  b.append($("h3", "", D.sos.moreTitle), $("p", "lead", D.sos.moreLead));
  const l = $("div", "ladder2");
  D.sos.more.filter((m) => !(/^If you use gum/.test(m.t) && (S.add !== "nicotine" || window.Decide && Decide.gumCut() || S.aids.length && !S.aids.includes("gum")))).forEach((m, i) => {
    const r = $("div", "lv");
    r.append($("i", "", String(i + 1)));
    const p = $("p", "", m.t);
    p.append($("small", "", S.add === "nicotine" ? m.how : m.how.replace(/ In the US: 1-800-QUIT-NOW\.$/, "")));
    r.append(p);
    l.append(r);
  });
  b.append(l);
} };
SCR.checkin = { title: () => "Daily check-in", render(b) {
  b.append($("p", "kick", "Morning check-in" + (dayNo() ? " · Day " + dayNo() : "")), $("h2", "", "Your promise for today"));
  b.append(field2("One line, in your words", "", S.checkin.promise, (v) => {
    S.checkin.promise = v;
  }, { id: "promise", ph: "Today I won't " + (A().kind === "money" ? "use" : VERB[S.add] || "do it") + ", even after lunch." }));
  const f = $("div", "field");
  f.append($("label", "", "How hard do you think today will be?"), chips2([1, 2, 3, 4, 5].map((n) => ({ id: n, label: ["", "Easy", "Fine", "Medium", "Hard", "Very hard"][n] })), S.checkin.hard, (v) => {
    S.checkin.hard = v;
    save2();
    draw2();
  }));
  b.append(f);
  b.append($("p", "small", "This evening it asks how it went, and puts your guess next to the real day. Each check-in rewires one loop."));
}, next: () => "Save (+1 loop)", onNext: () => {
  S.loops += 1;
} };
SCR.slip = { title: () => toolById("slip").name, render(b) {
  b.append($("h2", "", toolById("slip").name), $("p", "lead", "Three quick questions. What you find here is how the next one gets stopped."));
  const f1 = $("div", "field");
  f1.append($("label", "", "When?"), chips2([{ id: "today", label: "Today" }, { id: "yest", label: "Yesterday" }, { id: "earlier", label: "Earlier" }], S.slip.when, (v) => {
    S.slip.when = v;
    save2();
    draw2();
  }));
  b.append(f1);
  const f2 = $("div", "field");
  f2.append($("label", "", "What was going on?"), chips2(D.live.risky.map((r) => ({ id: r.id, label: r.label })), S.slip.where, (v) => {
    S.slip.where = v;
    save2();
    draw2();
  }));
  b.append(f2);
  const voices = pickList().map((id) => ({ id: "c:" + id, label: xWord2() + xHelps() + card(id).y })).concat(obFor().filter((o) => S.opicks.includes(o.id) || o.id === "justone").map((o) => ({ id: "o:" + o.id, label: o.says })));
  const f3 = $("div", "field");
  f3.append($("label", "", "What did the voice in your head say?"), chips2(voices.concat([{ id: "x:other", label: "Something else" }]), S.slip.voice, (v) => {
    S.slip.voice = v;
    save2();
    draw2();
  }));
  b.append(f3);
}, next: () => "See what it tells you" };
SCR.slipdone = { title: () => "What the slip tells you", render(b) {
  const r = D.live.risky.find((x) => x.id === S.slip.where);
  const v = S.slip.voice;
  b.append($("h2", "", "Saved. Your " + (dayNo() > 1 ? dayNo() - 1 + " " : "") + "clean days stay yours."), $("p", "lead", "A slip ends a run, not the quit. Here's what it showed you."));
  if (r) {
    const x = $("div", "it");
    const h = $("div", "if");
    h.append(document.createTextNode("If "), $("span", "", r.label.toLowerCase()), document.createTextNode(", then I…"));
    x.append($("span", "from", "Added to your if-then plan"), h);
    const ms = (D.live.momentSwaps.find((m) => m.momentId === r.id) || { cards: [] }).cards;
    x.append(chips2(ms.map((t) => ({ id: t, label: t })), S.it["s-" + r.id], (t) => {
      S.it["s-" + r.id] = t;
      save2();
      draw2();
    }));
    b.append(x);
  }
  if (v && v[0] !== "x") {
    const [k, id] = v.split(":");
    const t = (k === "c" ? card(id).punch : ob(id).punch) || "";
    const bx = $("div", "box");
    bx.append($("small", "small", "The voice said: " + (k === "c" ? xWord2() + xHelps() + card(id).y : ob(id).says)), $("p", "punch", t));
    if (k === "o" && id === "justone") {
      para2(bx, window.Decide && Decide.ans(id) || ob(id).core);
    } else {
      const rb = $("button", "ghost", "Read that answer again");
      rb.type = "button";
      rb.onclick = () => jump2((k === "c" ? "ans:" : "oans:") + id);
      bx.append(rb);
    }
    b.append(bx);
  }
  b.append($("p", "small", "Your record counts the slip day as not clean, with one line saying so. The days before it all count."));
} };
SCR.lesson = { title: () => "Today's lesson", render(b) {
  const dn = dayNo(), q = quitDate2();
  let day = null, kick = "";
  if (dn) {
    day = Math.min(dn, 14);
    kick = "Today's lesson · Day " + day + (dn > 14 ? " (the lessons end at day 14)" : "");
  } else if (q) {
    const dd = Math.round((q - TODAY) / 864e5);
    if (dd >= 1 && dd <= 3) {
      day = -dd;
      kick = "Today's lesson · " + dd + (dd === 1 ? " day" : " days") + " before day 1";
    }
  }
  if (day == null) {
    day = -3;
    kick = "Preview · the first lesson, 3 days before day 1";
  }
  const l = D.live.lessons.find((x) => x.day === day) || D.live.lesson;
  b.append($("p", "kick", kick), $("h2", "", l.title), $("p", "", l.body));
  const t = $("div", "xt");
  t.append($("small", "", "Do this"), $("span", "", l.exercise));
  b.append(t);
} };
const dayNo = () => {
  if (!S.start) return 0;
  return Math.max(1, Math.round((TODAY - /* @__PURE__ */ new Date(S.start + "T00:00")) / 864e5) + 1);
};
SCR.tried = { title: () => "Have you tried to stop before?", render(b) {
  b.append($("p", "kick", "Your timeline"), $("h2", "", "Have you tried to stop before?"), $("p", "lead", "No right answer. If this is your first time, we skip the timeline and the tries."));
  b.append(chips2([{ id: "yes", label: "Yes, at least once" }, { id: "no", label: "No, this is my first time" }], S.tried, (v) => {
    S.tried = v;
    save2();
    draw2();
  }));
}, ok: () => !!S.tried };
SCR.ifmoments = { title: () => "When do you use it?", render(b) {
  b.append($("p", "kick", "Your plan"), $("h2", "", "When do you usually use " + A().it + "?"), $("p", "lead", "Tap every moment that fits. Each one becomes an if-then on the next screen. Skip it if none fit."));
  b.append(chips2(D.live.risky.map((m) => ({ id: m.id, label: m.label })), S.moments, (v) => {
    S.moments = S.moments.includes(v) ? S.moments.filter((x) => x !== v) : S.moments.concat(v);
    save2();
    draw2();
  }, true));
} };
SCR.besides = { title: () => "What helps besides apps", render(b) {
  const P = D.plan2.besides;
  b.append($("p", "kick", "Get help"), $("h2", "", P.title), $("p", "lead", P.lead));
  P.cards.forEach((c) => {
    const bx = $("div", "box");
    bx.append($("h3", "", c.h), $("p", "", c.p));
    (c.lines || []).forEach((l2) => bx.append($("p", "small", l2)));
    if (c.big) {
      const hc = $("div", "hc");
      hc.append($("span", "hn", c.big), $("p", "", c.head));
      bx.append(hc);
    }
    b.append(bx);
  });
  const l = $("div", "box soft");
  l.append($("h3", "", "Free links"));
  P.links.forEach((k) => {
    const a = $("a", "", k.t);
    a.href = k.u;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.style.display = "block";
    a.style.margin = "6px 0";
    l.append(a);
  });
  b.append(l);
} };
SCR.day1 = { title: () => "Start day 1", render(b) {
  const q = quitDate2(), dn = dayNo();
  if (dn) {
    b.append($("p", "kick", "Your quit"), $("h2", "", "You're on day " + dn), $("p", "lead", "Day 1 was " + dstr(/* @__PURE__ */ new Date(S.start + "T00:00")) + ". Your record, check-ins and lessons count from there."));
    const c = $("button", "ghost", "Wrong day? Clear it");
    c.type = "button";
    c.onclick = () => {
      S.start = "";
      commit2();
      draw2();
    };
    b.append(c);
    return;
  }
  b.append($("p", "kick", "Your plan"), $("h2", "", "Start day 1"));
  const days = q ? Math.round((q - TODAY) / 864e5) : null;
  const dbox = $("div", "box");
  if (q) dbox.append($("p", "big", dstr(q)));
  if (q) b.append(dbox, $("p", "lead", days > 0 ? "Day 1 is in " + days + (days === 1 ? " day" : " days") + ". Come back on the day, or start today if you're ready." : "Today is the day. Tap when you really start."));
  else b.append($("p", "lead", "Tap when you really start. You can pick a planned date first in Your decision and quit date."));
  const go1 = $("button", days > 0 ? "ghost" : "hot", days > 0 ? "Start today instead" : "I'm starting today");
  go1.type = "button";
  go1.onclick = () => {
    S.start = isoDay(TODAY);
    if (q && days > 0) {
      S.when = "own";
      S.dateOwn = S.start;
    }
    commit2();
    draw2();
  };
  b.append(go1);
  b.append($("p", "small", "Until you tap, the screens that count days show an example."));
}, ok: () => !!S.start, next: () => "Done" };
SCR.checkinpm = { title: () => "Evening check-in", render(b) {
  const names = ["", "Easy", "Fine", "Medium", "Hard", "Very hard"], g = S.checkin.hard;
  b.append($("p", "kick", "Evening check-in" + (dayNo() ? " · Day " + dayNo() : "")), $("h2", "", "How did today go?"));
  if (g) b.append($("p", "lead", "This morning you guessed: " + names[g] + "."));
  const f1 = $("div", "field");
  f1.append($("label", "", "How hard was it, really?"), chips2([1, 2, 3, 4, 5].map((n) => ({ id: n, label: names[n] })), S.pm.hard, (v) => {
    S.pm.hard = v;
    save2();
    draw2();
  }));
  b.append(f1);
  const f2 = $("div", "field");
  f2.append($("label", "", "Did you use today?"), chips2([{ id: "no", label: "No" }, { id: "yes", label: "Yes" }], S.pm.used, (v) => {
    S.pm.used = v;
    save2();
    draw2();
  }));
  b.append(f2);
  if (S.pm.used === "yes") {
    const sl = $("button", "ghost", "Save it: " + toolById("slip").name);
    sl.type = "button";
    sl.onclick = () => switchTool2("slip");
    b.append(sl);
  }
  if (g && S.pm.hard) b.append($("p", "small", S.pm.hard < g ? "Easier than you thought." : S.pm.hard > g ? "Harder than you thought. Worth a line in your if-then plan." : "Just as you guessed."));
}, next: () => "Save (+1 loop)", onNext: () => {
  S.loops += 1;
}, ok: () => !!S.pm.hard && !!S.pm.used };
let DB = null;
const MARKS = {};
const sentences = (text) => text.split(/\n{2,}/).map((p) => p.split(/(?<=[.!?…][”"’)]?)\s+(?=[“"‘(A-Z0-9])/));
const ansFor = (r) => r.ans.filter((a) => !a.about || !a.about.length || a.about.includes(S.add));
const deckAt = (id) => Math.max(0, Math.min(S.deck[id] || 0, 9999));
async function toggleMark(k, i) {
  const set = MARKS[k] = MARKS[k] || /* @__PURE__ */ new Set();
  const was = set.has(i);
  was ? set.delete(i) : set.add(i);
  paintMarks2();
  if (!DB) return;
  try {
    await DB.doc("marks/" + k).set({ s: [...set].sort((a, b) => a - b), at: Date.now() });
  } catch (e) {
    was ? set.add(i) : set.delete(i);
    paintMarks2();
    const n = document.getElementById("dbnote");
    n.hidden = false;
    n.textContent = "A mark did not save. Try again.";
  }
}
const deckLabel = (id) => {
  const r = D.r2[id];
  if (!r) return "Next";
  const n = deckCards2(r).length;
  const cur = Math.min(deckAt(id), n - 1);
  return cur === 0 ? "First answer →" : cur < n - 2 ? "Next answer →" : cur === n - 2 ? "See what you kept →" : "Done, next belief";
};
const app = document.getElementById("app");
let shownAt = 0, shownKey = "";
let lastDrawn = null;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const rv = document.getElementById("rv");
const rvin = document.getElementById("rvin");
const rvbar = document.getElementById("rvbar");
rvbar.addEventListener("click", () => {
  rv.classList.toggle("open");
  rvbar.setAttribute("aria-expanded", String(rv.classList.contains("open")));
});
const NKP = {};
const nkKey = (k) => k.replace(/[^a-zA-Z0-9_-]/g, "-");
document.getElementById("restart").addEventListener("click", restart2);
const dev = document.getElementById("dev");
document.querySelectorAll("#seg button").forEach((b) => b.addEventListener("click", () => setView2(b.dataset.v)));
let rw = 0;
const ro = new ResizeObserver(() => {
  const w = app.clientWidth;
  if (Math.abs(w - rw) > 20) {
    rw = w;
    const k = S.at.split(":")[0];
    if (k === "lineA" || k === "lineB") draw2();
  }
});
ro.observe(app);
const WHY = D.why;
if (!S.why || typeof S.why !== "object") S.why = {};
if (typeof S.whyOwn !== "string") S.whyOwn = "";
if (!S.pf) S.pf = { often: null, mins: null };
const whyPool = (add) => WHY.pools[add || S.add] || WHY.pools.other;
const whyFit = (L) => {
  if (S.add === "weed") return L.filter((o) => o[0] !== "allday" || (S.prods || []).includes("pen"));
  if (S.add !== "nicotine" || !S.prods.length) return L;
  const P = S.prods, only = (...a) => P.every((x) => a.includes(x));
  const show = { smell: !only("vape", "pouches"), fit: P.some((x) => x === "cigarettes" || x === "roll"), stress: only("vape", "pouches"), hide: only("vape") };
  const words = { stress: only("vape") ? "Calm my head and my heart" : "Less anxiety", hide: "Stop vaping in secret" };
  return whyPool().filter((o) => o[0] in show ? show[o[0]] : L.includes(o)).map((o) => o[0] in words ? [o[0], words[o[0]], o[2], o[3]] : o);
};
const whyDraft = () => {
  const k = window.Decide && Decide.why(S.add);
  return whyFit(k ? whyPool().filter((o) => k.includes(o[0])) : whyPool().filter((o) => o[3]));
};
const whyPicked = () => S.why[S.add] || [];
SCR.why = { title: () => "Why do you want to quit?", render(b) {
  b.append($("h2", "", "Why do you want to quit " + A().it + "?"));
  const c = $("div", "chips why-tiles");
  whyDraft().forEach((o) => {
    const on = whyPicked().includes(o[0]);
    const bt = $("button", "chip wt");
    bt.type = "button";
    bt.setAttribute("aria-pressed", String(on));
    bt.innerHTML = Anim2.whyIcon(o[0]);
    bt.append($("span", "", o[1]));
    bt.onclick = () => {
      if (!S.add) return;
      const L = whyPicked().slice();
      const k = L.indexOf(o[0]);
      if (k >= 0) L.splice(k, 1);
      else L.push(o[0]);
      S.why[S.add] = L;
      save2();
      bt.setAttribute("aria-pressed", String(k < 0));
      Anim2.reason(bt, o[0], k < 0);
    };
    c.append(bt);
  });
  b.append(c);
  b.append(field2("In your own words (optional)", "", S.whyOwn, (v) => {
    S.whyOwn = v;
  }, { area: true, id: "why-own", ph: "e.g. " + ({ nicotine: "I'm tired of needing it every hour", alcohol: "I want to wake up clear-headed", weed: "I want to wake up clear-headed", porn: "I want to feel proud of myself again", gambling: "I want to stop lying about money", gaming: "I want my weekends back", phone: "I want to read before bed again" }[S.add] || "I want to feel in charge of my days") }));
}, next: () => "Next" };
const PF_OFTEN = [{ id: "2d", label: "More than once a day", perDay: 2 }, { id: "1d", label: "Once a day", perDay: 1 }, { id: "fw", label: "A few times a week", perDay: 3 / 7 }, { id: "1w", label: "Once a week", perDay: 1 / 7 }, { id: "lw", label: "Less than once a week", perDay: 0.5 / 7 }];
const PF_MINS = [{ id: "5", label: "1–5 minutes", m: 3 }, { id: "10", label: "5–10 minutes", m: 7.5 }, { id: "20", label: "10–20 minutes", m: 15 }, { id: "30", label: "20–30 minutes", m: 25 }, { id: "45", label: "30–60 minutes", m: 45 }, { id: "60", label: "More than an hour", m: 90 }];
const baseAmount = SCR.amount.render;
SCR.amount.render = amountRender2;
const baseOk = SCR.amount.ok;
SCR.amount.ok = () => S.add === "porn" ? pfHours2() != null : baseOk();
SCR.amount.next = () => SCR.amount.ok() ? "Next" : S.add === "porn" ? "Pick how often and how long" : "Fill in how much";
SCR.qamt = Object.assign({}, SCR.amount, { render: amountRender2 });
const baseCost = SCR.cost.render;
SCR.cost.render = costRender2;
SCR.qcost = Object.assign({}, SCR.cost, { render: costRender2, next: () => "See your tools" });
[["sos", "Remember why"], ["slipdone", "Why you started this"]].forEach(([k, t]) => {
  const r0 = SCR[k].render;
  SCR[k].render = (b, a) => {
    r0(b, a);
    const r = reasonsBox2(t);
    if (!r) return;
    const lead = b.querySelector(".lead");
    if (lead && lead.nextSibling) b.insertBefore(r, lead.nextSibling);
    else b.append(r);
  };
});
D.review.why = Object.assign({ short: "Why", name: "Why do you want to quit?", ask: "Which reasons should be tiles? 👍 the ones to keep, for each addiction. Tiles shown now are my draft pick.", changed: [{ you: 'it would fit right after the user has chosen what they want to quit (+ the sub category if applicable) ... Do any of these real apps ask "why" the users are quitting, because that would be the only thing i feel like should possibly come before the price computation', where: "2 Dec, in chat", did: 'New screen right after "what you use", before the price. Tiles plus your own words, nothing required. Your reasons come back on the cost result, on "Craving now?" and after a slip.' }], opts: [["Mine:", ``]] }, D.review.why || {});
D.review.qamt = Object.assign({}, D.review.amount || {}, { short: "How much", name: "How much (start)", ask: "Same screen as in the cost tool, now asked once at the start. Porn now asks how often and how long, in bands.", changed: [{ you: "this should already have been estimated elsewhere in our flow", where: "1 Dec, Your quit date", did: "Asked at the start now, right after Why. The cost tool, the record and the quit date reuse it." }, { you: "2 vapes a day is not realistic ... I need to be able to input a number, i.e. just write it ... let users write for instance 0.8 vapes ... Never anything preselected", where: "2 Dec, in chat", did: "Every box starts empty and you type the number (24, 0.8 or 0,8 all work; − and + still there). Nothing is pre-picked, not even a day or a week. Made-up example prices are gone: an empty price uses the sourced US average, and only cigarettes, vapes and pouches have one, so the others ask for your price. A reload shows only the steps you finished with Next." }, { you: 'I dont like how the "cigaretess" word now looks, or that the numbers are not prefilled ... let there be a prefilled number too', where: "2 Dec, evening", did: "Numbers start filled again (1 vape a week now, not 2; 4 cans of pouches a week; 2 cigars a week; the rest as before) and you can still type over them, decimals too. No word inside the box any more. The day/week pick is filled with the number." }], opts: [["Mine:", ""]] });
D.review.qcost = Object.assign({}, D.review.cost || {}, { short: "Big number", name: "What it costs you (start)", ask: "The big number right after the amount, like Clear30, Reframe, CURE and Opal do. Then the menu.", changed: [] });
