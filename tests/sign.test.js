// The sign's markup (js/views/sign.js), with a very small stand-in for the DOM.
import test from "node:test";
import assert from "node:assert/strict";

function node(tag) {
  const n = { tag, attrs: {}, kids: [], cls: "" };
  n.setAttribute = (k, v) => { n.attrs[k] = String(v); };
  n.append = (...k) => { for (const x of k) n.kids.push(x); };
  n.appendChild = (x) => { n.kids.push(x); return x; };
  Object.defineProperty(n, "className", { get: () => n.cls, set: (v) => { n.cls = v; } });
  Object.defineProperty(n, "textContent", { set: (v) => { n.kids = [String(v)]; }, get: () => n.kids.map((k) => (typeof k === "string" ? k : k.textContent)).join("") });
  n.classList = { add: (...c) => { n.cls = (n.cls ? n.cls + " " : "") + c.join(" "); } };
  return n;
}
const html = (n) => (typeof n === "string" ? n : "<" + n.tag + (n.cls ? ' class="' + n.cls + '"' : "") + Object.entries(n.attrs).map(([k, v]) => " " + k + '="' + v + '"').join("") + ">" + n.kids.map(html).join("") + "</" + n.tag + ">");

globalThis.document = { createElement: (t) => node(t), createElementNS: (_ns, t) => node(t), createTextNode: (t) => String(t) };
const { bladeEl, plainBlade, nearestEl } = await import("../js/views/sign.js");

test("bladeEl: metres, kilometres, here, and past 3 km", () => {
  assert.equal(html(bladeEl({ num: "450", unit: "m", dir: "N", here: false, far: false })), '<span class="g-bl" role="img" aria-label="450 metres north"><b>450</b>M<i>N</i></span>');
  assert.equal(html(bladeEl({ num: "1.0", unit: "km", dir: "S", here: false, far: false })), '<span class="g-bl" role="img" aria-label="1.0 kilometres south"><b>1.0</b>KM<i>S</i></span>');
  assert.equal(html(bladeEl({ num: "2.9", unit: "km", dir: "E", here: false, far: false })), '<span class="g-bl" role="img" aria-label="2.9 kilometres east"><b>2.9</b>KM<i>E</i></span>');
  assert.equal(html(bladeEl({ num: "80", unit: "m", dir: "W", here: true, far: false })), '<span class="g-bl pl" role="img" aria-label="Right here">HERE</span>');
  assert.equal(html(bladeEl({ num: "3.1", unit: "km", dir: "W", here: false, far: true })), '<span class="g-bl far" role="img" aria-label="west"><i>W</i></span>');
});

test("plainBlade: words on a sign, hidden from a screen reader", () => {
  assert.equal(html(plainBlade("FROM HERE")), '<span class="g-bl pl" aria-hidden="true">FROM HERE</span>');
  assert.equal(html(plainBlade("NO CORNER YET", { off: true })), '<span class="g-bl pl off" aria-hidden="true">NO CORNER YET</span>');
});

test("nearestEl: the Nearest flag", () => {
  const s = nearestEl();
  assert.equal(s.tag, "svg");
  assert.equal(s.attrs["aria-label"], "Nearest");
  assert.equal(s.attrs.role, "img");
  assert.equal(s.attrs.viewBox, "0 0 96 24");
  assert.equal(s.attrs.class, "g-ow");
  assert.equal(s.textContent, "Nearest");
  // A rect and the word, inked by css/where.css from the look's tokens: no colour and no
  // style attribute here (the CSP allows no inline style); no arrow path.
  const kinds = s.kids.map((k) => k.tag);
  assert.deepEqual(kinds, ["rect", "text"]);
  for (const k of s.kids) for (const a of ["fill", "style", "font-family"]) assert.equal(k.attrs[a], undefined, k.tag + " " + a);
  assert.equal(s.kids.some((k) => k.tag === "path"), false);
});
