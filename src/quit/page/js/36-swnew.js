/* eslint-disable */
(() => {
  const M = window.MV;
  if (!M || !window.MapVars) return;
  const { btn, svgEl: svgEl2, ADDS } = M;
  const NAMES = ADDS.map((a) => a[0]);
  const TID = (el) => {
    el.setAttribute("data-testid", "addiction-btn");
    return el;
  };
  const X = (c) => c.x = c.x || {};
  const pick = (c, t) => {
    const a = ADDS.find((z) => z[0] === t);
    if (!a) return;
    c.st.tile = a[0];
    c.st.it = a[1];
  };
  const KEYS = { Nicotine: "vape snus juul zyn pouch cigarette cigar smoke smoking tobacco nic", Alcohol: "beer wine vodka whisky drink drinking booze", Weed: "joint cannabis edible thc dab pot marijuana", Porn: "porn adult", Gaming: "game games gaming steam xbox playstation", Phone: "phone scroll scrolling tiktok instagram social", Gambling: "bet betting casino poker slots gamble" };
  function pop(c, title, kids, onClose) {
    const s = $("div", "mv-sheet");
    s.setAttribute("role", "dialog");
    s.setAttribute("data-testid", "popup");
    if (title) s.append($("b", "", title));
    kids.forEach((k) => s.append(k));
    const x = btn("mv-x", "Close", "", () => {
      onClose ? onClose() : X(c).pop = null;
      c.repaint();
    });
    x.setAttribute("data-testid", "popup-close");
    s.append(x);
    c.ph.append(s);
    return s;
  }
  const chipsOf = (c, cur, fn) => {
    const g = $("div", "mv-chips");
    NAMES.forEach((t) => g.append(btn("mv-c" + (cur === t ? " on" : ""), t, "", () => fn(t))));
    return g;
  };
  function confirm(c, msg, yes) {
    const x = X(c);
    x.pop = "confirm";
    return pop(c, msg, [btn("mv-item", "Yes, start over", "", () => {
      X(c).pop = null;
      c.st.tile = "Nicotine";
      c.st.it = "nicotine";
      x.open = false;
      x.roll = null;
      x.edit = false;
      c.repaint();
    }), $("p", "mv-note", "In the real flow this goes back to the first screen and clears the answers.")]);
  }
  const startOver = (c) => btn("mv-item mv-danger", "↺ Start over", "", () => {
    const x = X(c);
    x.pop = "confirm";
    x.open = false;
    x.edit = false;
    x.card = null;
    c.repaint();
  });
  const maybeConfirm = (c) => {
    if (X(c).pop === "confirm") confirm(c, "Start over? Your answers will be cleared.");
  };
  const later = (t) => $("p", "mv-note", t);
  const NEW = [{ n: 11, name: "Split-flap title", family: "the label is the button (it changes in place)", how: 'The word "nicotine" sits in small dark tiles like an airport board, with a tiny "change" under it. Tap it: the tiles become a slot you roll up or down inside the bar, from "Start over" at the top to "+ add a second" at the bottom. Stop on one and tap Switch.', pro: 'The most seamless one: the title stays the title, it just turns. Matches your idea that "Quit nicotine" itself becomes the button.', con: 'Rolling a slot in a 44 px bar is fiddly; little room for "more later" (only things you can put on the roll). A second reviewer found it similar to 2 and 4 (all three pick from a list inside the title); here the word itself turns and nothing opens.', go(c) {
    const x = X(c);
    const roll = ["Start over", ...NAMES, "+ add a second"];
    c.br.replaceChildren(document.createTextNode("10K Days Club · Quit "));
    const w = btn("sf-word", [$("span", "sf-tiles", ""), $("small", "sf-chg", "change")], "Quit " + c.st.it + ". Change", () => {
      x.i = x.i == null ? roll.indexOf(c.st.tile) : null;
      c.repaint();
    });
    const tiles = w.querySelector(".sf-tiles");
    c.st.it.split("").forEach((ch) => tiles.append($("span", "sf-t", ch)));
    TID(w);
    c.br.append(w);
    if (x.i != null) {
      const cur = roll[x.i];
      const g = $("div", "sf-pop");
      g.setAttribute("data-testid", "popup");
      const r = $("div", "sf-roll");
      r.append($("span", "", "Quit"), btn("sf-up", "▲", "Previous", () => {
        x.i = (x.i + roll.length - 1) % roll.length;
        c.repaint();
      }), $("span", "sf-cur" + (x.i === 0 ? " red" : ""), cur), btn("sf-dn", "▼", "Next", () => {
        x.i = (x.i + 1) % roll.length;
        c.repaint();
      }), btn("sf-go", "Switch", "", () => {
        if (x.i === 0) {
          X(c).pop = "confirm";
          x.i = null;
          c.repaint();
          return;
        }
        if (x.i === roll.length - 1) {
          x.i = null;
          X(c).pop = "second";
          c.repaint();
          return;
        }
        pick(c, cur);
        x.i = null;
        c.repaint();
      }));
      const k = btn("mv-x", "Close", "", () => {
        x.i = null;
        c.repaint();
      });
      k.setAttribute("data-testid", "popup-close");
      g.append(r, k);
      c.h.append(g);
    }
    maybeConfirm(c);
    if (x.pop === "second") pop(c, "Add a second quit", [later("Opens the same list. Two quits at once comes later."), chipsOf(c, null, (t) => {
      x.pop = null;
      c.repaint();
    })]);
  } }, { n: 12, name: "The title pulls down like a blind", family: "the label is the button (it opens one big panel)", how: `The bar reads "Quit nicotine ⌄ change". Tap it and a blind rolls down: "You're quitting nicotine" in big letters, the options, "+ Quit a second thing", rows for later (Settings, Account, Units), and "Start over" last, under a line. Tap the title again to roll it up.`, pro: 'Says "change" in words, shows what you quit big, and has the most room for the future.', con: 'The word "change" adds about 55 px to the bar; on a very small phone the brand name may need to shorten.', go(c) {
    const x = X(c);
    const b = btn("mv-brandbtn bl-brand", [document.createTextNode("10K Days Club · "), $("b", "", "Quit " + c.st.it), $("span", "bl-chg", "⌄ change")], "Change what you're quitting", () => {
      x.open = !x.open;
      c.repaint();
    });
    TID(b);
    c.br.replaceWith(b);
    if (x.open) {
      const p = $("div", "bl-blind");
      p.setAttribute("data-testid", "popup");
      p.append($("h3", "", "You're quitting " + c.st.it), chipsOf(c, c.st.tile, (t) => {
        pick(c, t);
        x.open = false;
        c.repaint();
      }), btn("mv-item", "+ Quit a second thing", "", () => {
        x.open = false;
        X(c).pop = "second";
        c.repaint();
      }), $("p", "mv-note", "Later: Settings · Account · Units (€ / imperial)"), $("hr"), startOver(c), (() => {
        const k = btn("mv-x", "Close", "", () => {
          x.open = false;
          c.repaint();
        });
        k.setAttribute("data-testid", "popup-close");
        return k;
      })());
      c.h.append(p);
    }
    maybeConfirm(c);
    if (x.pop === "second") pop(c, "Add a second quit", [later("Two quits at once comes later."), chipsOf(c, null, () => {
      x.pop = null;
      c.repaint();
    })]);
  } }, { n: 13, name: "Fill in the blank", family: "you type what you want", how: '"nicotine" sits on a dotted underline like a blank in a form. Tap it: "Quit ____" with a cursor; the options filter as you type ("vape", "beer", "slots" find the right one). Empty it and a line offers "Start over".', pro: "Very fast for people who know what they want, and it understands their own words.", con: "A dotted underline is a quiet sign; a keyboard pops up for a choice of only seven.", go(c) {
    const x = X(c);
    c.br.replaceChildren(document.createTextNode("10K Days Club · Quit "));
    const w = btn("bl-blank", [document.createTextNode(c.st.it), $("small", "sf-chg", "change")], "Change what you're quitting", () => {
      x.edit = !x.edit;
      x.q = "";
      c.repaint();
    });
    TID(w);
    c.br.append(w);
    if (x.edit) {
      const L = $("div", "bl-list");
      L.setAttribute("data-testid", "popup");
      const q = (x.q || "").trim().toLowerCase();
      const i = $("input", "bl-in");
      i.type = "text";
      i.value = x.q || "";
      i.placeholder = "Quit ______ (type here)";
      i.setAttribute("aria-label", "What do you want to quit?");
      L.append(i);
      const hits = NAMES.filter((t) => !q || t.toLowerCase().includes(q) || KEYS[t].split(" ").some((k) => k.startsWith(q) || q.startsWith(k)));
      hits.forEach((t) => L.append(btn("mv-item", t, "", () => {
        pick(c, t);
        x.edit = false;
        c.repaint();
      })));
      if (!hits.length) L.append($("p", "mv-note", "Nothing matches. Try another word."));
      if (!q) L.append($("p", "mv-note", "Leave it empty to start over:"), startOver(c));
      const cl = btn("mv-x", "Close", "", () => {
        x.edit = false;
        c.repaint();
      });
      cl.setAttribute("data-testid", "popup-close");
      L.append(cl);
      c.h.append(L);
      i.addEventListener("input", () => {
        x.q = i.value;
        const pos = i.selectionStart;
        c.repaint();
        const n = c.h.querySelector("input");
        if (n) {
          n.focus();
          n.setSelectionRange(pos, pos);
        }
      });
      i.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && hits[0]) {
          pick(c, hits[0]);
          x.edit = false;
          c.repaint();
        }
      });
    }
    maybeConfirm(c);
  } }, { n: 14, name: "Swipe the title like cards", family: "gesture", how: 'Three tiny dots under "Quit nicotine". Swipe the title sideways: the next card slides in ("Quit alcohol? Switch / Cancel"). The last card is "Start over". A plain tap opens the full list (the fallback).', pro: "Shines the day someone quits two things: switching is one swipe.", con: "People who quit one thing rarely switch; a swipe can fire by accident, so it must always ask first.", go(c) {
    const x = X(c);
    const cards = NAMES.filter((t) => t !== c.st.tile).concat("Start over");
    const b = btn("mv-brandbtn sw-card", [document.createTextNode("10K Days Club · "), $("b", "", "Quit " + c.st.it), $("span", "sw-dots", "● ○ ○ · swipe or tap to change")], "Change what you're quitting. Swipe or tap", () => {
      x.pop = x.pop === "list" ? null : "list";
      c.repaint();
    });
    TID(b);
    c.br.replaceWith(b);
    let sx = null;
    b.addEventListener("pointerdown", (e) => {
      sx = e.clientX;
    });
    b.addEventListener("pointerup", (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx;
      sx = null;
      if (Math.abs(dx) > 28) {
        x.k = ((x.k == null ? -1 : x.k) + (dx < 0 ? 1 : cards.length - 1)) % cards.length;
        x.pop = "card";
        e.preventDefault();
        b.dataset.swiped = "1";
        c.repaint();
      }
    });
    b.addEventListener("click", (e) => {
      if (b.dataset.swiped) {
        e.stopImmediatePropagation();
        delete b.dataset.swiped;
      }
    }, true);
    b.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        x.k = ((x.k == null ? -1 : x.k) + (e.key === "ArrowRight" ? 1 : cards.length - 1)) % cards.length;
        x.pop = "card";
        c.repaint();
      }
    });
    if (x.pop === "card") {
      const t = cards[x.k];
      const cd = $("div", "sw-cardx");
      cd.setAttribute("data-testid", "popup");
      cd.append($("b", "", t === "Start over" ? "Start over ↺" : "Quit " + (ADDS.find((z) => z[0] === t) || [0, t])[1] + "?"), btn("mv-item", t === "Start over" ? "Start over…" : "Switch", "", () => {
        if (t === "Start over") {
          x.pop = "confirm";
        } else {
          pick(c, t);
          x.pop = null;
        }
        c.repaint();
      }), (() => {
        const k = btn("mv-x", "Cancel", "", () => {
          x.pop = null;
          c.repaint();
        });
        k.setAttribute("data-testid", "popup-close");
        return k;
      })(), $("p", "mv-note", "Swipe again for the next card."));
      c.h.append(cd);
    }
    if (x.pop === "list") pop(c, "What are you quitting?", [chipsOf(c, c.st.tile, (t) => {
      pick(c, t);
      x.pop = null;
      c.repaint();
    }), btn("mv-item", "+ Add a second quit", "", () => {
      x.pop = null;
      c.repaint();
    }), startOver(c)]);
    maybeConfirm(c);
  } }, { n: 15, name: "Weapon wheel", family: "a game control (tap, or hold and slide)", how: 'Tap "Quit nicotine": a half circle of seven round icons fans out under the bar, the current one glowing, "change" in the middle. Tap one to switch. In the middle: ↺ Start over, which you hold for 2 seconds so it cannot happen by accident.', pro: "Fits the warrior and levels. Hold-to-reset is safe without a popup. Feels like a game, not a form.", con: "Seven icons in a half circle on a phone are tight, and not every man plays games with weapon wheels: the tap path must work alone. A second reviewer found 5 and 7 similar to 2 (one panel of icons with reset and extras); what differs is how you open it and the hold-to-reset.", go(c) {
    const x = X(c);
    const b = btn("mv-brandbtn", [document.createTextNode("10K Days Club · "), $("b", "", "Quit " + c.st.it), $("span", "ww-dot", "· change")], "Change what you're quitting", () => {
      x.open = !x.open;
      c.repaint();
    });
    TID(b);
    c.br.replaceWith(b);
    if (x.open) {
      const w = $("div", "ww");
      w.setAttribute("data-testid", "popup");
      const R = 118, cx = 170, cy = 112;
      NAMES.forEach((t2, i) => {
        const a = Math.PI - Math.PI * (i + 0.5) / NAMES.length;
        const e = btn("ww-i" + (t2 === c.st.tile ? " on" : ""), [$("b", "", t2[0]), $("small", "", t2)], "Quit " + t2, () => {
          pick(c, t2);
          x.open = false;
          c.repaint();
        });
        e.style.left = cx + R * Math.cos(a) - 27 + "px";
        e.style.top = cy - R * Math.sin(a) * 0.82 - 27 + "px";
        w.append(e);
      });
      const mid = btn("ww-mid", [$("span", "", "↺"), $("small", "", "hold 2s: start over")], "Hold to start over", () => {
      });
      let t = null;
      const arm = () => {
        mid.classList.add("fill");
        t = setTimeout(() => {
          x.open = false;
          x.pop = "confirm";
          c.repaint();
        }, 2e3);
      };
      const disarm = () => {
        clearTimeout(t);
        mid.classList.remove("fill");
      };
      mid.addEventListener("pointerdown", arm);
      ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => mid.addEventListener(ev, disarm));
      w.append(mid);
      w.append($("span", "ww-chg", "change"));
      const k = btn("mv-x ww-x", "Close", "", () => {
        x.open = false;
        c.repaint();
      });
      k.setAttribute("data-testid", "popup-close");
      w.append(k);
      c.h.append(w);
    }
    maybeConfirm(c);
  } }, { n: 16, name: "Back to the signpost", family: "in the scene, not the bar", how: 'The bar stays as it is. In the scene a small signpost stands far left with a word "change" on it. Tap it: seven arrows light up like on the first screen; tap one and the warrior walks off that way. A small sign at the foot: "Start the journey over".', pro: "Frees the top bar fully and tells a story: go back to the crossing. Uses a picture you already know from the first screen.", con: "Only works on screens that show the scene; on a text screen the signpost is not there.", go(c) {
    const x = X(c);
    if (c.stage === "tool") {
      c.body.append(later("No signpost on a text screen: the scene is not there. This idea only works on the map and story screens."));
      return;
    }
    const sp = btn("sp-post", [svgEl2('<svg viewBox="0 0 40 58" width="38" height="56" aria-hidden="true"><path d="M20 58V6" stroke="currentColor" stroke-width="3" fill="none"/><path d="M20 8h16l4 5-4 5H20z" fill="var(--accent)" stroke="var(--accent)"/><path d="M20 24H6l-4 5 4 5h14z" fill="#2a1a13" stroke="currentColor" stroke-width="1.5"/></svg>'), $("small", "", "change")], "Signpost: change what you're quitting", () => {
      x.open = !x.open;
      c.repaint();
    });
    TID(sp);
    (c.stage === "map" ? c.body : c.body.querySelector(".mv-scene")).append(sp);
    if (x.open) {
      const ar = NAMES.map((t) => btn("sp-arrow" + (t === c.st.tile ? " on" : ""), t, "", () => {
        pick(c, t);
        x.open = false;
        c.repaint();
      }));
      pop(c, "Which way?", [(() => {
        const g = $("div", "sp-arrows");
        g.append(...ar);
        return g;
      })(), btn("mv-item", "Start the journey over", "", () => {
        x.open = false;
        X(c).pop = "confirm";
        c.repaint();
      })], () => {
        x.open = false;
        c.repaint();
      });
    }
    maybeConfirm(c);
  } }, { n: 17, name: "The warrior's shield", family: "identity (what you carry)", how: '"Quit nicotine" leaves the bar (it shows only "10K Days Club"). Under it the level row reads "Lv 1 Warrior · vs nicotine" with a shield. Tap the shield: an armory slides up with your shield on top, the other six on a rack, and "New warrior (start over)" at the bottom.', pro: "What you quit becomes part of who you are; changing it feels like a choice, not a settings form. Saves room in the bar.", con: 'A shield swap is light-hearted; it may feel odd right after a relapse. The icon is tiny, the words "vs nicotine" do the telling. A second reviewer found it similar to 2, 5 and 6 (a themed picker); what differs is that what you fight is part of the warrior.', go(c) {
    const x = X(c);
    c.br.replaceChildren(document.createTextNode("10K Days Club"));
    const row = btn("sh-row", [svgEl2('<svg viewBox="0 0 24 28" width="20" height="24" aria-hidden="true"><path d="M12 2l9 3v8c0 6-4 10-9 13C7 23 3 19 3 13V5z" fill="var(--soft)" stroke="var(--accent)" stroke-width="2"/><text x="12" y="17" text-anchor="middle" font-size="10" font-weight="800" fill="var(--accent)">' + c.st.tile[0] + "</text></svg>"), $("span", "", "Lv 1 Warrior · "), $("b", "", "vs " + c.st.it), $("small", "sf-chg", " · change")], "Change what you're fighting", () => {
      x.open = !x.open;
      c.repaint();
    });
    TID(row);
    c.h.append(row);
    if (x.open) {
      const rack = $("div", "sh-rack");
      NAMES.forEach((t) => rack.append(btn("sh-i" + (t === c.st.tile ? " on" : ""), [$("b", "", t[0]), $("small", "", t)], "Fight " + t, () => {
        pick(c, t);
        x.open = false;
        c.repaint();
      })));
      pop(c, "Armory · change the enemy", [rack, btn("mv-item mv-danger", "New warrior (start over)", "", () => {
        x.open = false;
        X(c).pop = "confirm";
        c.repaint();
      }), later("Later: a second hand for a second quit, settings, account.")], () => {
        x.open = false;
        c.repaint();
      });
    }
    maybeConfirm(c);
  } }, { n: 18, name: "Breadcrumb trail", family: "where you are, step by step", how: 'The bar reads "10K Days Club › Nicotine › Menu". Every part is a step back. Tap "Nicotine": back to "What do you want to quit?" with nicotine ticked. Tap "10K Days Club": the start page with Start over / Keep going.', pro: 'Nothing new to learn: it is how websites and files work. Answers "where am I?" and "how do I go back to the choice?" at once.', con: 'It says "go back", not "change". Three parts at 390 px need short names. Switching must keep the answers still usable.', go(c) {
    const x = X(c);
    c.bk && c.bk.remove();
    const last = c.stage === "tool" ? "Beliefs" : c.stage === "scene" ? "Why" : "Menu";
    const t = $("span", "bc");
    const a = btn("bc-b", "10K Days Club", "Start page", () => {
      x.pop = "home";
      c.repaint();
    });
    const n = btn("bc-b bc-now", [document.createTextNode(c.st.tile), $("small", "sf-chg", "change")], "Quit " + c.st.tile + ". Change", () => {
      x.pop = x.pop === "list" ? null : "list";
      c.repaint();
    });
    TID(n);
    t.append(a, $("i", "", "›"), n, $("i", "", "›"), $("span", "bc-last", last));
    c.br.replaceChildren(t);
    if (x.pop === "list") pop(c, "What do you want to quit?", [chipsOf(c, c.st.tile, (z) => {
      pick(c, z);
      x.pop = null;
      c.repaint();
    }), later("Your answers stay where the new choice can use them.")], () => {
      x.pop = null;
      c.repaint();
    });
    if (x.pop === "home") pop(c, "10K Days Club", [btn("mv-item", "Keep going", "", () => {
      x.pop = null;
      c.repaint();
    }), startOver(c), later("Later: settings, account, a second quit.")], () => {
      x.pop = null;
      c.repaint();
    });
    maybeConfirm(c);
  } }, { n: 19, name: "The app asks you", family: "the app offers it at the right moment", how: 'The bar stays plain. At the right moments a small card appears: "Still working on nicotine? Keep going · Change · Add one more": after a slip, after 7 days, at the end of each tool. Tapping the title opens the same card any time. Start over is a small link under it.', pro: 'Most people never have to look for "change": it comes to them when it matters.', con: "Badly chosen moments feel like nagging; and the always-there route (tap the title) is hidden.", go(c) {
    const x = X(c);
    const b = btn("mv-brandbtn", [document.createTextNode("10K Days Club · "), $("b", "", "Quit " + c.st.it), $("small", "sf-chg", " · change")], "Change what you're quitting", () => {
      x.card = x.card ? null : "any time";
      c.repaint();
    });
    TID(b);
    c.br.replaceWith(b);
    const m = $("div", "ak-m");
    m.append($("small", "", "Moments the card shows up:"));
    ["After a slip", "After 7 days", "End of a tool"].forEach((t) => m.append(btn("ak-chip" + (x.card === t ? " on" : ""), t, "", () => {
      x.card = x.card === t ? null : t;
      x.list = false;
      c.repaint();
    })));
    c.body.append(m);
    if (x.card) {
      const cd = $("div", "ak-card");
      cd.setAttribute("data-testid", "popup");
      cd.append($("small", "", "Shown: " + x.card), $("b", "", "Still working on " + c.st.it + "?"));
      if (x.list) cd.append(chipsOf(c, c.st.tile, (t) => {
        pick(c, t);
        x.list = false;
        x.card = null;
        c.repaint();
      }));
      else cd.append(btn("mv-item", "Keep going", "", () => {
        x.card = null;
        c.repaint();
      }), btn("mv-item", "Change", "", () => {
        x.list = true;
        c.repaint();
      }), btn("mv-item", "Add one more", "", () => {
        x.card = null;
        X(c).pop = "second";
        c.repaint();
      }));
      cd.append(btn("mv-link", "Start over", "", () => {
        x.pop = "confirm";
        x.card = null;
        c.repaint();
      }));
      const k = btn("mv-x", "Close", "", () => {
        x.card = null;
        x.list = false;
        c.repaint();
      });
      k.setAttribute("data-testid", "popup-close");
      cd.append(k);
      c.body.append(cd);
    }
    maybeConfirm(c);
    if (x.pop === "second") pop(c, "Add a second quit", [later("Two quits at once comes later."), chipsOf(c, null, () => {
      x.pop = null;
      c.repaint();
    })]);
  } }, { n: 20, name: "Long-press the app icon", family: "outside the app, on the phone's home screen", how: `The control lives on the phone's home screen, not in the app: press and hold the 10K Days Club icon and the phone's own small menu offers "Quitting: nicotine", "Change what I quit", "Add a second quit", "Start over". (Here a tap works too.)`, pro: 'Takes no room in the app, and can later be a fast "log a craving" shortcut.', con: "Few people long-press icons, so it can only be an extra route; it exists only once the app is installed, not on the website.", go(c) {
    const x = X(c);
    c.ph.classList.add("hs");
    c.ph.replaceChildren();
    const hs = $("div", "hs-screen");
    const g = $("div", "hs-grid");
    ["Maps", "Mail", "Camera", "Music", "Notes", "Clock", "Photos", "Wallet"].forEach((t2) => g.append($("div", "hs-ic", t2)));
    const ic = btn("hs-ic hs-us", [$("b", "", "10K"), $("small", "", "Days Club")], "10K Days Club app icon. Press and hold", () => {
      if (c.fastTap) {
        c.fastTap = false;
        return;
      }
      x.open = !x.open;
      c.repaint();
    });
    TID(ic);
    let t = null;
    ic.addEventListener("pointerdown", () => {
      t = setTimeout(() => {
        x.open = true;
        c.fastTap = true;
        c.repaint();
      }, 450);
    });
    ["pointerup", "pointerleave"].forEach((ev) => ic.addEventListener(ev, () => clearTimeout(t)));
    g.append(ic);
    hs.append(g, $("p", "mv-note", "Press and hold the 10K icon (a tap works here)."));
    if (x.open) {
      const m = $("div", "hs-menu");
      m.setAttribute("data-testid", "popup");
      m.append($("b", "", "Quitting: " + c.st.it), btn("mv-item", "Change what I quit", "", () => {
        x.open = false;
        x.pop = "list";
        c.repaint();
      }), btn("mv-item", "Add a second quit", "", () => {
        x.open = false;
        X(c).pop = "second";
        c.repaint();
      }), startOver(c));
      const k = btn("mv-x", "Close", "", () => {
        x.open = false;
        c.repaint();
      });
      k.setAttribute("data-testid", "popup-close");
      m.append(k);
      hs.append(m);
    }
    c.ph.append(hs);
    if (x.pop === "list") pop(c, "What are you quitting?", [chipsOf(c, c.st.tile, (z) => {
      pick(c, z);
      x.pop = null;
      c.repaint();
    }), later("The app opens at this picker.")], () => {
      x.pop = null;
      c.repaint();
    });
    if (x.pop === "second") pop(c, "Add a second quit", [later("Opens the app at the picker. Two quits at once comes later."), chipsOf(c, null, () => {
      x.pop = null;
      c.repaint();
    })]);
    maybeConfirm(c);
  } }];
  NEW.forEach((v) => {
    const g = v.go;
    v.go = function(c) {
      const x = X(c);
      if (x.pop && (x.open || x.edit || x.i != null || x.card)) x.pop = null;
      return g.call(this, c);
    };
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const ph = document.activeElement && document.activeElement.closest(".mv-ph") || null;
    const x = ph && ph.querySelector('[data-testid="popup-close"]');
    if (x) x.click();
  });
  NEW.forEach((v) => M.SW.push(v));
  MapVars.render();
})();
