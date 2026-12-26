/* eslint-disable */
/*
 * THE BOOK, IMPOSSIBLE TO MISS (his ask, 26 Dec: "we need to make the book more obvious", and "send the book to them on
 * email with their answers").
 *
 * Before, the book flew into the bag behind the save sheet and the level-up scene: nobody saw it. Now, once those
 * scenes are over, "Your book is ready" covers the map once: read it, get it by email (free account), or go on. Going
 * on shows the book fly into the bag, as before. The book's button in the top bar (42-snapshots.js) opens it
 * from then on, and the open book has an email button. After the first read, a person who has saved nothing is offered to keep it (the save sheet).
 *
 * The email itself: public/quit-save.js asks /api/quit/book, with the book from `QuitSave.book` below.
 */
{
  const css = `
.bk-ov{position:fixed;inset:0;z-index:70;background:rgba(6,7,10,.86);display:grid;place-items:center;padding:14px;overflow:auto}
.bk-card{width:100%;max-width:400px;background:#1d2129;border:2px solid var(--accent);border-radius:22px;padding:20px 18px 12px;text-align:center;box-shadow:0 0 60px rgba(255,107,53,.35);color:var(--ink);box-sizing:border-box}
.bk-pic{width:min(190px,24vh);margin:0 auto 12px;filter:drop-shadow(0 0 26px rgba(255,179,71,.75))}
.bk-pic svg{width:100%;display:block}
.bk-card h2{margin:0 0 6px;font-size:27px;line-height:1.15}
.bk-card h2:focus{outline:none}
.bk-card .bk-name{margin:0;font-size:17px;font-weight:700}
.bk-card .bk-sub{margin:4px 0 16px;color:var(--muted);font-size:15px;line-height:1.4}
.bk-card button{width:100%;font:700 16px var(--f);cursor:pointer;border-radius:13px;min-height:50px;display:block}
.bk-read{border:0;background:var(--accent);color:#121212}
.bk-mail{margin-top:10px;background:transparent;border:1.5px solid var(--accent);color:var(--ink);padding:6px 10px}
.bk-mail small{display:block;font-weight:500;font-size:13px;color:var(--muted)}
.bk-on{border:0;background:transparent;color:var(--muted);font-weight:600!important;font-size:15px!important;min-height:46px!important;margin-top:2px}
.bk-note{margin:12px 0 0;font-size:14px;color:var(--ok,#4ade80)}
.bk-card button:focus-visible,.bk-send:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.b7-jhd .bk-send{margin-left:auto;min-height:44px;padding:6px 13px;border-radius:999px;border:1.5px solid var(--accent);background:transparent;color:var(--ink);font:700 14px var(--f);cursor:pointer;white-space:nowrap}
.bk-send[disabled]{opacity:.7;cursor:default}
@media (max-height:600px){.bk-card{padding:12px 16px 6px}.bk-pic{width:96px;margin-bottom:6px}.bk-card h2{font-size:23px}.bk-card .bk-sub{margin-bottom:10px;font-size:14px}.bk-card button{min-height:46px}}
@media (prefers-reduced-motion:no-preference){.bk-ov{animation:bkin .25s}.bk-pic{animation:bkpop .7s cubic-bezier(.3,1.6,.6,1)}}
@keyframes bkin{from{opacity:0}}
@keyframes bkpop{from{transform:scale(.2) rotate(-14deg);opacity:0}}
`;
  const tag = document.createElement("style");
  tag.id = "bk-css";
  tag.textContent = css;
  document.head.appendChild(tag);

  // Once per tab. The tests about other screens set it to keep this one away.
  const SHOWN = "quit-offer";
  const shown = () => {
    try {
      return !!sessionStorage.getItem(SHOWN);
    } catch (e) {
      return false;
    }
  };
  const save = () => window.QuitSave || null;
  const name = () => "What " + A().it + " really gives you";
  const stats = () => bookStats2(bookParts2());
  const hasBook = () => bookParts2().length > 0 || noList2().length > 0;

  /** The book as the server reads it (src/quit/bookMail.ts): every belief once, a paragraph the book already used left out, as on the page. */
  const bookData = () => {
    if (!S.add || !journalReady2() || !hasBook()) return null;
    const used = new Set();
    const paras = (t) => asParas(t).map((p) => p.trim()).filter((p) => !used.has(p) && used.add(p));
    return {
      title: name(),
      chapters: bookParts2().map((c) => ({ name: c.name, items: c.items.map((it) => ({ q: it.q, n: it.n || 0, text: paras(it.text) })) })),
      no: noList2().map((x) => ({ q: x.q, n: x.n, text: asParas(x.t).map((p) => p.trim()) })),
    };
  };
  if (save()) save().book = bookData;

  let card = null, offerAfter = false;
  const close = () => {
    if (!card) return;
    card.remove();
    card = null;
    document.removeEventListener("keydown", onKey, true);
  };
  const fly = bookArrives2;
  const goOn = () => {
    close();
    fly();
  };
  const onKey = (e) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    goOn();
  };

  const showReady = () => {
    try {
      sessionStorage.setItem(SHOWN, "1");
    } catch (e) {
      // storage blocked: it may show once more
    }
    const st = stats(), Q = save();
    const badge = document.querySelector(".r5-badge");
    if (badge) badge.hidden = false;
    card = $("div", "bk-ov");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "bk-title");
    card.setAttribute("data-testid", "book-ready");
    const box = $("div", "bk-card");
    const pic = $("div", "bk-pic");
    pic.innerHTML = BOOK_SVG;
    const h = $("h2", "", "Your book is ready");
    h.id = "bk-title";
    h.tabIndex = -1;
    box.append(pic, h, $("p", "bk-name", name()), $("p", "bk-sub", st.beliefs ? "Made from your answers. It takes on the " + plural(st.beliefs, "belief") + " you hold, in about " + plural(st.min, "minute") + "." : "Made from your answers."));
    const read = $("button", "bk-read", "Read it now");
    read.type = "button";
    read.onclick = () => {
      close();
      offerAfter = !!Q && Q.unsaved();
      openJournal2();
    };
    box.append(read);
    if (Q && Q.unsaved()) {
      const m = $("button", "bk-mail", Q.mailsBook() ? "Email it to me" : "Save it");
      m.type = "button";
      m.append($("small", "", "With a free account"));
      m.onclick = () => {
        close();
        Q.signUp();
      };
      box.append(m);
    } else if (Q && Q.canMailBook()) {
      const note = $("p", "bk-note");
      note.setAttribute("role", "status");
      box.append(note);
      Q.mailBook(false).then((ok) => {
        if (ok) note.textContent = "It is in your email too.";
      });
    }
    const on = $("button", "bk-on", "Continue");
    on.type = "button";
    on.onclick = goOn;
    box.append(on);
    card.append(box);
    document.body.append(card);
    document.addEventListener("keydown", onKey, true);
    h.focus({ preventScroll: true });
  };

  /** The book has arrived: wait until the level-up scene and any sheet have been gone for a moment, then show it. */
  bookArrives2 = () => {
    if (shown()) {
      fly();
      if (save()) save().mailBook(false);
      return;
    }
    let quiet = 0;
    const t = setInterval(() => {
      if (S.at !== "menu") return clearInterval(t); // he went on by himself; the top bar's button still holds the book
      quiet = document.querySelector(".hx-ov,.qs-sheet,.b7-jov,.r5-bagov") ? 0 : quiet + 1;
      if (quiet < 4) return;
      clearInterval(t);
      showReady();
    }, 250);
  };

  const openBefore = openJournal2;
  openJournal2 = function() {
    openBefore.apply(this, arguments);
    const hd = document.querySelector(".b7-jov .b7-jhd"), Q = save();
    if (!hd || !Q || !Q.mailsBook() || !(Q.canMailBook() || Q.unsaved())) return;
    const b = $("button", "bk-send", "Email it to me");
    b.type = "button";
    b.setAttribute("data-testid", "book-email");
    b.onclick = () => {
      if (!Q.canMailBook()) return Q.signUp();
      b.disabled = true;
      b.textContent = "Sending…";
      Q.mailBook(true).then((ok) => {
        b.textContent = ok ? "Sent ✓" : "Not sent. Try again";
        b.disabled = ok;
      });
    };
    hd.append(b);
  };
  const closeBefore = closeJournal2;
  closeJournal2 = function() {
    closeBefore.apply(this, arguments);
    if (offerAfter && save() && save().unsaved()) save().offer();
    offerAfter = false;
  };
}
