/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// The small flat flag ("blade"): printed wherever the app used the
// phone's position, and nowhere else. One place makes every sign. Nothing
// here reads a position: it is given a fromHere() answer (js/plan.js).

const NS = "http://www.w3.org/2000/svg";
const WORD = { N: "north", S: "south", E: "east", W: "west" };

function span(cls, text) {
  const s = document.createElement("span");
  s.className = cls;
  if (text !== undefined) s.textContent = text;
  return s;
}

// from: a fromHere() answer ({ here, far, num, unit, dir }).
export function bladeEl(from) {
  const dir = from.dir;
  const word = WORD[dir] || "";
  if (from.here) {
    const s = span("g-bl pl", "HERE");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Right here");
    return s;
  }
  const letter = document.createElement("i");
  letter.textContent = dir;
  if (from.far) {
    const s = span("g-bl far");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", word);
    s.append(letter);
    return s;
  }
  const s = span("g-bl");
  s.setAttribute("role", "img");
  s.setAttribute("aria-label", from.num + (from.unit === "km" ? " kilometres " : " metres ") + word);
  const n = document.createElement("b");
  n.textContent = String(from.num);
  s.append(n, document.createTextNode(from.unit === "km" ? "KM" : "M"), letter);
  return s;
}

// A sign that only decorates words already beside it.
export function plainBlade(text, { off = false } = {}) {
  const s = span("g-bl pl" + (off ? " off" : ""), text);
  s.setAttribute("aria-hidden", "true");
  return s;
}

// The Nearest flag.
export function nearestEl() {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "g-ow");
  svg.setAttribute("viewBox", "0 0 96 24");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Nearest");
  const make = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };
  // Inked by css/where.css from the look's tokens (an ink flag with fleece words, as .g-bl):
  // no colour is written here (and no style attribute: the CSP allows none).
  const text = make("text", { x: "48", y: "16.5", "text-anchor": "middle", "font-size": "12.5", "font-weight": "700" });
  text.textContent = "Nearest";
  svg.append(make("rect", { width: "96", height: "24" }), text);
  return svg;
}
