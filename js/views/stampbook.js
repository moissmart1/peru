/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// The belt (the keepsake): one row a day, each a woven pattern
// that each person weaves in by hand. A panel over the app like History: opened
// from the Days screen (the belt pill on its top line, or the line on today's
// cloth), closed by Done, the scrim or Escape. The rules for when a pattern can
// be woven in and the data are the stamp book's, unchanged.
//
// mountStampBook(root, store, { now, where }) -> { open(), close(restoreFocus), isOpen() }
// - Each row is the button: Day n, its date, its place, then its altitude (only
//   when the day has one) and its state. Not yet woven, the row shows a plain
//   cell; woven in, its pattern (js/stampbook.js MOTIFS: the zigzag and the
//   diamond band in turn), the day of the month on it in a fleece square.
// - In the place: woven in with a usable position (js/where.js) within 1.6 km,
//   straight line, of that day's place or of one of that day's stops on the
//   map (js/plan.js inPlace), the press carries here: true and nothing else
//   about where; the row says "on the spot". No position, or elsewhere: nothing
//   said. A press is never held up or refused because of a position.
// - root is the phone. now() is the real time (the phone's clock; a press is
//   judged by it, so the demo clock is never used here).
// - A pattern is open, not yet open, closed or held: js/stampbook.js stateOf, in
//   Lima time whatever zone the phone is in. Tapping an open row weaves it in
//   (store.pressStamp: shown at once, kept on the phone until the backend has
//   it); a woven one is held up large; a row that is not open says so in one
//   line under the belt and shakes a little. Nothing is sent for those.
// - The landing is the app's own: the pattern fades in and the thud sounds once
//   the store has taken the press. Under prefers-reduced-motion it just appears.
// - Every name, place and person's name goes in with textContent.
// - Redrawn only where something changed: a row is replaced when its own state
//   or pattern did, so a press landing keeps its landing and a person holding a
//   pattern up is left alone.

import { MOTIFS, countText, lockedLine, monthDay, stateOf, tripClock, tripDate, usableDefs, weekdayOf } from "../stampbook.js";
import { altText } from "../format.js";
import { calm } from "../fx.js";
import { thud, primeSound } from "../sound.js";
import { fillSeal } from "../picture.js";
import { inPlace } from "../plan.js";

const RULE = "One pattern a day, woven in on the day, where you are.";
const STAMPED = "Woven in.";
const LOOK_BACK = "Tap to put it back";
// How often an open belt asks again which patterns are open (the clock moves on).
const LOOK_MS = 20000;
// A second tap this soon after a press is the same tap again, not a wish to hold the new pattern up.
const SETTLE_MS = 700;

const MARKUP = `
<div class="bk-top"><span class="bk-title">The belt</span><span class="bk-n" id="bookN"></span><button type="button" id="bookDone">Done</button></div>
<div class="bk-scroll" id="bookScroll" tabindex="-1">
  <div class="bk-grid" id="bookGrid"></div>
  <p class="bk-say" id="bookSay" role="status" aria-live="polite"></p>
  <p class="bk-rule">${RULE}</p>
  <div class="bk-today" id="bookToday">
    <div class="bk-th" id="bookTH"></div>
    <div class="bk-who" id="bookWho"></div>
  </div>
</div>`;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

const list = (v) => (Array.isArray(v) ? v : []);
const isoMs = (iso) => Date.parse(iso);

export function mountStampBook(root, store, { now = () => Date.now(), where = null } = {}) {
  const scrim = el("div", "scrim");
  scrim.id = "bookScrim";
  scrim.hidden = true;
  const panel = el("div", "bk");
  panel.id = "book";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", "The belt");
  panel.inert = true;
  panel.innerHTML = MARKUP;
  root.append(scrim, panel);

  const $ = (id) => panel.querySelector("#" + id);
  const grid = $("bookGrid");
  const say = $("bookSay");
  const done = $("bookDone");
  const scroll = $("bookScroll");

  let opened = false;
  let hitId = null; // the row whose pattern is landing right now (drawn once with its fade)
  let landed = { id: null, at: 0 }; // the last row pressed, and when
  let held = null; // the def id of the pattern held up
  let look = null; // the held-up overlay
  let timer = null;
  const sigs = new Map(); // def id -> what its row was drawn from

  // ---- what the book shows ----

  function model(s) {
    const defs = usableDefs(s.stampDefs);
    const mine = new Map();
    for (const x of list(s.stamps)) if (x && x.who === s.me && !x.gone) mine.set(x.def, x);
    const t = now();
    return { s, defs, mine, t, state: (d) => stateOf(d, defs, mine.has(d.id) ? [d.id] : [], t) };
  }

  // The pattern a day weaves: one per day number, the belt's own is the diamond.
  const motifOf = (d, n) => (d.date ? MOTIFS[(n - 1) % MOTIFS.length] : "dia");

  function label(d, st, here = false) {
    const date = d.date ? monthDay(d.date) : "";
    if (!d.date) return st === "have" ? "The belt’s own pattern, woven in. Hold it up." : st === "open" ? "Weave in the belt’s own pattern" : "The belt’s own pattern, not woven";
    if (st === "have") return date + ", " + (d.name_en || d.place || "pattern") + ", woven in" + (here ? ", on the spot" : "") + ". Hold it up.";
    if (st === "open") return "Weave in the pattern for " + date;
    return st === "soon" ? date + ", not woven yet" : date + ", not woven";
  }

  // One row of the belt: its pattern (or bare warp threads), then three lines.
  function cellEl(d, st, stamp, hit, n, alt) {
    const b = el("button", "bk-cell is-" + st);
    b.type = "button";
    b.dataset.def = d.id;
    const marked = st === "have" && !!stamp && stamp.here === true && !!d.date;
    b.setAttribute("aria-label", label(d, st, marked));
    const well = el("span", "bk-well" + (st === "have" ? " m-" + motifOf(d, n) : ""));
    // The day of the month, in a fleece square on the cell (css/stampbook.css).
    if (d.date) well.dataset.n = String(Number(d.date.slice(8, 10)));
    if (st === "have" && hit && !calm()) well.classList.add("is-new");
    const cap = el("span", "bk-cap");
    const small = d.date ? "Day " + n + " · " + weekdayOf(d.date) + " " + monthDay(d.date) : "The belt’s own";
    const place = d.date ? d.place || d.name_en || monthDay(d.date) : "PERU 2027";
    const at = stamp ? isoMs(stamp.at) : NaN;
    const status = [alt, st === "have" ? "Woven in" + (isFinite(at) ? " " + tripClock(at) : "") + (marked ? " · on the spot" : "") : st === "open" ? "Weave it in today" : st === "soon" ? "not woven yet" : "not woven"].filter(Boolean).join(" · ");
    cap.append(el("small", "", small), el("b", "", place), el("span", "", status));
    b.append(well, cap);
    return b;
  }

  function drawGrid(m) {
    const want = [];
    const days = m.defs.filter((d) => d.date);
    // The belt's own pattern first, then the days in order.
    const order = [...m.defs.filter((d) => !d.date), ...days];
    for (const d of order) {
      const n = days.indexOf(d) + 1;
      const st = m.state(d);
      const stamp = m.mine.get(d.id) || null;
      const row = d.date ? list(m.s.days).find((x) => x && x.date === d.date) : null;
      const alt = row ? altText(row.alt_m) : "";
      // Everything the row prints: its state, its pattern and the definition. Not whether
      // the press is still on its way: the drawing is the same.
      const sig = JSON.stringify([st, stamp ? [stamp.at, stamp.here === true] : null, d.date, d.name_en, d.place, n, alt]);
      let node = grid.querySelector('.bk-cell[data-def="' + CSS.escape(d.id) + '"]');
      if (node && sigs.get(d.id) === sig) {
        want.push(node);
        continue;
      }
      const hit = d.id === hitId;
      if (hit) hitId = null;
      const fresh = cellEl(d, st, stamp, hit, n, alt);
      const hadFocus = node && node === document.activeElement;
      sigs.set(d.id, sig);
      if (node) node.replaceWith(fresh);
      node = fresh;
      if (hadFocus) fresh.focus({ preventScroll: true });
      want.push(node);
    }
    want.forEach((node, i) => {
      if (grid.children[i] !== node) grid.insertBefore(node, grid.children[i] || null);
    });
    while (grid.children.length > want.length) grid.lastElementChild.remove();
    for (const id of [...sigs.keys()]) if (!m.defs.some((d) => d.id === id)) sigs.delete(id);
  }

  function drawToday(m) {
    const issue = m.defs.find((d) => !d.date) || null;
    const today = tripDate(m.t);
    const day = m.defs.find((d) => d.date === today) || null;
    const d = day || issue;
    const row = $("bookToday");
    row.hidden = !d;
    if (!d) return;
    const head = $("bookTH");
    head.replaceChildren(day ? "Today" : "The belt’s own pattern");
    const people = list(m.s.people);
    const who = $("bookWho");
    const nodes = people.map((p) => {
      const x = list(m.s.stamps).find((st) => st && st.def === d.id && st.who === p.name && !st.gone);
      const item = el("div", "bk-p" + (x ? " is-in" : ""));
      const seal = el("i", "bk-seal");
      fillSeal(seal, p, p.name);
      const text = el("span");
      text.append(el("b", "", p.name === m.s.me ? "You" : p.name), el("i", "", x && isFinite(isoMs(x.at)) ? tripClock(isoMs(x.at)) : "not yet"));
      item.append(seal, text);
      return item;
    });
    who.replaceChildren(...nodes);
  }

  function render(s) {
    if (!opened) return;
    const m = model(s);
    drawGrid(m);
    $("bookN").textContent = countText(m.mine.size, m.defs.length);
    drawToday(m);
    // A held pattern that is no longer mine (lifted from History on another phone) is put back.
    if (held && !m.mine.has(held)) closeLook(false);
  }

  // ---- acting ----

  function press(d) {
    primeSound();
    hitId = d.id;
    // In the place? Only a yes goes with the press, never where.
    const day = d.date ? (store.state.days || []).find((x) => x && x.date === d.date) : null;
    const here = !!(where && day && inPlace(day, store.state.stops || [], where.current()));
    const token = store.pressStamp(d.id, { here });
    if (!token) {
      hitId = null;
      return;
    }
    // The store has taken the press: now the thud.
    landed = { id: d.id, at: now() };
    say.textContent = STAMPED;
    thud();
  }

  function refuse(cell, d, st) {
    say.textContent = lockedLine(d, st);
    if (calm()) return;
    cell.classList.remove("nope");
    void cell.offsetWidth; // play the shake again
    cell.classList.add("nope");
  }

  function openLook(d, stamp) {
    closeLook(false);
    held = d.id;
    const b = el("button", "bk-look");
    b.type = "button";
    b.setAttribute("aria-label", "Put the pattern back");
    const card = el("span", "bk-card");
    const days = list(store.state.days).filter((x) => x && x.date);
    const n = days.findIndex((x) => x.date === d.date) + 1;
    card.append(el("span", "bk-well m-" + motifOf(d, n || 1)));
    const t = el("span", "bk-lt");
    t.append(d.name_en || d.place || (d.date ? "Pattern" : "PERU"));
    if (d.place) t.append(el("i", "", d.place));
    const at = isoMs(stamp.at);
    const day = d.date || (isFinite(at) ? tripDate(at) : "");
    const when = (day ? weekdayOf(day) + " " + monthDay(day) : "") + (isFinite(at) ? (day ? " · " : "") + "woven in " + tripClock(at) : "");
    if (when) t.append(el("i", "", when));
    if (stamp.here === true && d.date) t.append(el("i", "bk-in", "woven in " + (d.place || "the day’s place")));
    card.append(t);
    b.append(card, el("span", "bk-lx", LOOK_BACK));
    b.addEventListener("click", () => closeLook(true));
    panel.append(b);
    look = b;
    // The rest of the belt is not for reading while a pattern is held.
    scroll.inert = true;
    done.inert = true;
    b.focus({ preventScroll: true });
  }

  function closeLook(restoreFocus) {
    if (!look) return false;
    const id = held;
    look.remove();
    look = null;
    held = null;
    scroll.inert = false;
    done.inert = false;
    if (restoreFocus) {
      const cell = grid.querySelector('.bk-cell[data-def="' + CSS.escape(id) + '"]');
      if (cell) cell.focus({ preventScroll: true });
    }
    return true;
  }

  function tap(ev) {
    const cell = ev.target.closest(".bk-cell");
    if (!cell) return;
    const m = model(store.state);
    const d = m.defs.find((x) => x.id === cell.dataset.def);
    if (!d) return;
    const st = m.state(d);
    if (st === "have") {
      if (landed.id === d.id && now() - landed.at < SETTLE_MS) return;
      const stamp = m.mine.get(d.id);
      if (stamp) openLook(d, stamp);
    } else if (st === "open") press(d);
    else refuse(cell, d, st);
  }
  grid.addEventListener("click", tap);

  // ---- opening and closing ----

  function open() {
    if (opened) return;
    opened = true;
    say.textContent = "";
    render(store.state);
    panel.classList.add("is-open");
    panel.inert = false;
    scrim.hidden = false;
    root.classList.add("book-open");
    scroll.scrollTop = 0;
    done.focus({ preventScroll: true });
    clearInterval(timer);
    timer = setInterval(() => render(store.state), LOOK_MS);
  }

  // restoreFocus: give focus back to the Days belt button.
  function close(restoreFocus = true) {
    if (!opened) return;
    closeLook(false);
    opened = false;
    clearInterval(timer);
    timer = null;
    panel.classList.remove("is-open");
    panel.inert = true;
    scrim.hidden = true;
    root.classList.remove("book-open");
    if (panel.contains(document.activeElement)) document.activeElement.blur();
    if (restoreFocus === true) {
      const btn = document.getElementById("stampBtn");
      if (btn && !btn.hidden) btn.focus({ preventScroll: true });
    }
  }

  done.addEventListener("click", () => close());
  scrim.addEventListener("click", () => close());
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || !opened) return;
    // A held pattern is put back first.
    if (!closeLook(true)) close();
  });
  store.subscribe(render);

  return { open, close: (restoreFocus) => close(restoreFocus), isOpen: () => opened };
}
