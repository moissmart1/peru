// The look's colour pairs, read from the :root tokens in css/base.css, against
// the contrast floor of the look brief: what is read at a glance is at least
// 7:1 (WCAG) and APCA Lc 75 on its surface; secondary text at least 4.5:1;
// lines that mean something at least 3:1. The functions are the ones the
// pictures were checked with (WCAG 2 ratio and APCA 0.0.98G-4g).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../css/base.css", import.meta.url), "utf8");
const root = css.slice(css.indexOf(":root{"), css.indexOf("}", css.indexOf(":root{")));
const token = (name) => {
  const m = new RegExp("--" + name + ":\\s*(#[0-9A-Fa-f]{6})\\b").exec(root);
  assert.ok(m, "--" + name + " is a six-digit colour in :root");
  return m[1];
};

const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const lum = (h) => { const c = rgb(h).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const wcag = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const Y = (h) => { const [r, g, b] = rgb(h).map((v) => (v / 255) ** 2.4); const y = 0.2126729 * r + 0.7151522 * g + 0.072175 * b; return y < 0.022 ? y + (0.022 - y) ** 1.414 : y; };
const apca = (t, b) => {
  const yt = Y(t), yb = Y(b);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  let s;
  if (yb > yt) { s = (yb ** 0.56 - yt ** 0.57) * 1.14; return s < 0.1 ? 0 : (s - 0.027) * 100; }
  s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return s > -0.1 ? 0 : -(s + 0.027) * 100;
};

// [what, text token, surface token, WCAG floor, APCA floor]
const GLANCE = [
  ["body: ink on a card", "print", "stock", 7, 75],
  ["ink on the ground", "print", "ground", 7, 75],
  ["ink on darker fleece (a past day, a day's heading)", "print", "stock-mark", 7, 75],
  ["the next stop: fleece on crimson", "stock", "crimson", 7, 75],
  ["the bottom bar: fleece words on dark brown", "ground", "print", 7, 75],
  ["Settle: fleece on crimson", "stock", "cochineal", 7, 75],
  ["the main key: its words on its ink", "act-ink", "act", 7, 75],
];
const SECONDARY = [
  ["secondary on a card", "print2", "stock", 4.5],
  ["secondary on the ground", "print2", "ground", 4.5],
  ["Booked: green on a card", "chillca", "stock", 4.5],
  ["a warning: crimson on a card", "warn", "stock", 4.5],
  ["secondary on darker fleece (a past day, a heading row)", "print2", "stock-mark", 4.5],
  ["a sheet's key: its small words on the key", "key-ink", "key", 4.5],
];
const LINES = [["a cell line on a card", "fawn", "stock", 3], ["a cell line on the ground", "fawn", "ground", 3]];

test("what is read at a glance is at least 7:1 and APCA Lc 75", () => {
  for (const [what, t, b, w, a] of GLANCE) {
    const r = wcag(token(t), token(b)), lc = Math.abs(apca(token(t), token(b)));
    assert.ok(r >= w, what + ": " + r.toFixed(2));
    assert.ok(lc >= a, what + ": Lc " + lc.toFixed(0));
  }
});

test("secondary text is at least 4.5:1, lines that mean something at least 3:1", () => {
  for (const [what, t, b, w] of [...SECONDARY, ...LINES]) {
    const r = wcag(token(t), token(b));
    assert.ok(r >= w, what + ": " + r.toFixed(2));
  }
});

test("the figures the brief gives for Manta", () => {
  assert.equal(wcag(token("print"), token("stock")).toFixed(1), "14.8");
  assert.equal(wcag(token("stock"), token("crimson")).toFixed(1), "7.8");
  assert.equal(wcag(token("chillca"), token("stock")).toFixed(1), "6.6");
  assert.equal(wcag(token("ground"), token("print")).toFixed(1), "12.6");
});
