/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// The belt (the keepsake, look C "Awayu"), without a screen: the eleven
// patterns of its rows, and when each day's pattern is open. Pure: no DOM,
// safe to import in Node.
//
// Which day gets which name and place is data in the Sheet (the StampDefs tab,
// arriving on load as stampDefs); the ink, motif and shape columns are still
// read but not drawn: each day's pattern comes from its number (MOTIFS).
//
// A definition: { id, date, name_ja, name_en, place, motif, ink, shape }.
// date is YYYY-MM-DD, or "" for the belt's own pattern (open from the start
// until the last day's pattern closes).
//
// When a pattern is open is decided in the trip's time (Lima, fixed UTC−5:
// js/trip.js), never in the phone's own zone, and by the same numbers as the
// backend's stampWindow (backend/Pure.js): 00:00 on its date until 03:00 the
// next day, 27 hours.

import { TRIP_UTC_OFFSET_MS } from "./trip.js";
import { tripDate, tripClock } from "./time.js";

const OPEN_MS = 27 * 3600000;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const has = (o, k) => typeof k === "string" && Object.prototype.hasOwnProperty.call(o, k);

// The eleven patterns of the belt, one per day by day number (1-based, round again
// after eleven): each is a band in css/bands.css (--band-<name>), tested there.
export const MOTIFS = ["chev", "step", "chk", "zig2", "sun", "chak", "rain", "lake", "dune", "sea", "home"];

// ---- dates and the trip's time ----

const validDay = (s) => {
  const m = typeof s === "string" ? DAY_RE.exec(s) : null;
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
};
const dayStart = (s) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10))) - TRIP_UTC_OFFSET_MS;
const dateOf = (def) => (def && typeof def.date === "string" ? def.date : "");

// The trip's calendar day and clock time of a moment (js/time.js).
export { tripDate, tripClock };

// "Dec 13", "Sat Dec 12", "Sat", "12" and "12.13" (M.D) of a YYYY-MM-DD.
export const monthDay = (s) => MON[Number(s.slice(5, 7)) - 1] + " " + Number(s.slice(8, 10));
export const weekdayOf = (s) => WD[new Date(Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)))).getUTCDay()];
export const dayNumber = (s) => String(Number(s.slice(8, 10)));

// ---- the definitions ----

// The definitions the belt can use, in belt order: the day patterns by date,
// then the belt's own. One with no id, an id seen already, or a date that is
// neither a day nor empty is left out.
export function usableDefs(defs) {
  const seen = new Set();
  const out = [];
  for (const d of Array.isArray(defs) ? defs : []) {
    if (!d || typeof d !== "object" || typeof d.id !== "string" || d.id === "" || seen.has(d.id)) continue;
    const date = dateOf(d);
    if (date !== "" && !validDay(date)) continue;
    seen.add(d.id);
    out.push(d);
  }
  const days = out.filter((d) => dateOf(d) !== "").sort((a, b) => (dateOf(a) < dateOf(b) ? -1 : dateOf(a) > dateOf(b) ? 1 : 0));
  return days.concat(out.filter((d) => dateOf(d) === ""));
}

// When a pattern can be woven in, in epoch ms: { opens, closes }. The same
// numbers as the backend's stampWindow.
export function windowOf(def, defs) {
  const date = dateOf(def);
  if (date === "") {
    let latest = null;
    for (const d of Array.isArray(defs) ? defs : []) {
      const x = dateOf(d);
      if (x === "" || !validDay(x)) continue;
      const c = dayStart(x) + OPEN_MS;
      if (latest === null || c > latest) latest = c;
    }
    return { opens: 0, closes: latest === null ? Infinity : latest };
  }
  if (!validDay(date)) return { opens: Infinity, closes: -Infinity };
  const opens = dayStart(date);
  return { opens, closes: opens + OPEN_MS };
}

const holds = (mine, id) => {
  if (!mine) return false;
  if (mine instanceof Set) return mine.has(id);
  if (Array.isArray(mine)) return mine.some((x) => x === id || (x && x.def === id));
  return has(mine, id);
};

// "have" (this person has woven it in), "open" (it can be woven in now), "soon"
// (not yet) or "missed" (its window has closed and it was never pressed).
export function stateOf(def, defs, mine, nowMs) {
  if (holds(mine, def && def.id)) return "have";
  const w = windowOf(def, defs);
  if (nowMs < w.opens) return "soon";
  if (nowMs >= w.closes) return "missed";
  return "open";
}

export const countText = (n, total) => n + " of " + total;

// "2026.12.10 → 12.20": the first and last day's dates ("" with none).
export function spanText(defs) {
  const days = usableDefs(defs).filter((d) => dateOf(d) !== "").map(dateOf);
  if (!days.length) return "";
  const a = days[0];
  const b = days[days.length - 1];
  return a.slice(0, 4) + "." + a.slice(5, 7) + "." + a.slice(8, 10) + (a === b ? "" : " → " + b.slice(5, 7) + "." + b.slice(8, 10));
}

// The refusal line under the belt for a pattern that cannot be woven in.
export function lockedLine(def, state) {
  const date = dateOf(def);
  if (date === "") return "The belt has closed.";
  return state === "missed" ? monthDay(date) + " has closed." : monthDay(date) + " opens on the day.";
}

// What the Days screen shows of the belt, from the store's state and the real
// time: { total, n, openToday } where total is the patterns the belt has (0:
// nothing to show), n how many of them this person has, and openToday the
// date of today's pattern when it is open and not woven in yet (else "").
// Today is the trip's calendar day, whatever zone the phone is in.
export function summary(s, nowMs) {
  const defs = usableDefs(s && s.stampDefs);
  const mine = new Set();
  for (const x of Array.isArray(s && s.stamps) ? s.stamps : []) if (x && x.who === s.me && !x.gone) mine.add(x.def);
  const today = tripDate(nowMs);
  const day = defs.find((d) => dateOf(d) === today);
  return {
    total: defs.length,
    n: defs.filter((d) => mine.has(d.id)).length,
    openToday: day && stateOf(day, defs, mine, nowMs) === "open" ? today : "",
  };
}
