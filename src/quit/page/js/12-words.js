/* eslint-disable */
/*
 * ONE PLACE FOR THE WORDS OF EACH ADDICTION (the check of every addiction, 30 Dec 2026).
 *
 * A drinker drinks, a gambler bets, someone on pouches uses pouches: "Did you use today?" fits only some of them. Any
 * screen that says what he does asks here:
 *   QuitWords.now()    "drink", "vape", "watch porn"          "Did you ___ today?", "Today I won't ___"
 *   QuitWords.past()   "drank", "vaped", "watched porn"       "Today: you ___"
 *   QuitWords.none()   "no drinking", "no porn"               "Today: ___"
 *   QuitWords.even()   the hard moment in the check-in's example, one that fits him
 *   QuitWords.many()   true when his word is more than one thing ("Nicotine pouches help me", "Energy drinks help me")
 * "Something else" can be named (S.otherName, asked on the screen after the pick); without a name it stays "it".
 */
const QuitWords = (() => {
  const SMOKED = ["cigarettes", "roll", "cigar"];
  const W = {
    smoke: ["smoke", "smoked", "no smoking", "even after lunch"],
    vape: ["vape", "vaped", "no vaping", "even after lunch"],
    pouches: ["use a pouch", "used a pouch", "no pouches", "even after lunch"],
    nicotine: ["use nicotine", "used nicotine", "no nicotine", "even after lunch"],
    alcohol: ["drink", "drank", "no drinking", "even after work"],
    weed: ["use weed", "used weed", "no weed", "even before bed"],
    porn: ["watch porn", "watched porn", "no porn", "even late at night"],
    gambling: ["gamble", "gambled", "no gambling", "even if there's a match on"],
    gaming: ["game", "gamed", "no gaming", "even if my friends are on"],
    phone: ["scroll", "scrolled", "no scrolling", "even in bed"],
    other: ["do it", "did it", "you didn't do it", "even on a bad day"],
  };
  const kind = () => {
    if (S.add !== "nicotine") return W[S.add] ? S.add : "other";
    const p = S.prods || [];
    if (p.length && p.every((x) => SMOKED.includes(x))) return "smoke";
    if (p.length === 1 && (p[0] === "vape" || p[0] === "pouches")) return p[0];
    return "nicotine";
  };
  const name = () => (S.add === "other" && typeof S.otherName === "string" ? S.otherName.replace(/\s+/g, " ").trim().slice(0, 30) : "");
  const many = () => {
    if (xWord2() === "Nicotine pouches") return true;
    const n = name().toLowerCase();
    return /^(?!\S+ing\b).*[^sui]s$/.test(n);
  };
  return { now: () => W[kind()][0], past: () => W[kind()][1], none: () => W[kind()][2], even: () => W[kind()][3], name, many };
})();
window.QuitWords = QuitWords;
