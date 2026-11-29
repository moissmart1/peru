// The look's ornaments (css/base.css): the zigzag band and the diamond band are
// flat vector tiles inline as data: URIs; the striped edge is a gradient. Each
// tile is a plain SVG with a viewBox, no picture inside it (<image>) and no
// words (<text>): pattern only, sharp at any size, and nothing to fetch.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const css = fs.readFileSync(new URL("../css/base.css", import.meta.url), "utf8");
const tile = (name) => {
  const m = new RegExp("--" + name + ':url\\("data:image/svg\\+xml,([^"]+)"\\);').exec(css);
  assert.ok(m, "--" + name + " is an inline SVG");
  return decodeURIComponent(m[1]);
};

for (const name of ["m-qenqo", "m-dia"]) {
  test(name + ": a flat SVG tile with a viewBox, no <image>, no <text>, no outside reference", () => {
    const svg = tile(name);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24">/);
    assert.match(svg, /<\/svg>$/);
    assert.doesNotMatch(svg, /<image\b/i);
    assert.doesNotMatch(svg, /<text\b/i);
    assert.doesNotMatch(svg, /<(script|foreignObject|use)\b/i);
    assert.doesNotMatch(svg, /href=|url\(/i, "nothing fetched");
    // Only the look's dyes and fleece.
    const colours = new Set(svg.match(/#[0-9A-F]{6}/gi).map((c) => c.toUpperCase()));
    for (const c of colours) assert.ok(["#8E1F2F", "#1F3354", "#D3A234", "#F7F1E3"].includes(c), c);
  });
}

test("--lista: the striped edge, 13px of crimson, gold and indigo stripes", () => {
  assert.ok(css.includes("--lista:linear-gradient(180deg,#8E1F2F 0 3px,#D3A234 3px 5px,#1F3354 5px 8px,#D3A234 8px 10px,#8E1F2F 10px 13px);"));
});

test("no pixel bands are left anywhere in the stylesheets", () => {
  const dir = new URL("../css/", import.meta.url);
  for (const f of fs.readdirSync(dir)) {
    const s = fs.readFileSync(new URL(f, dir), "utf8");
    assert.doesNotMatch(s, /--band-|--top-dia|--foot-zig|--top-zig|--edge-dia|image-rendering:\s*pixelated|crispEdges/, f);
  }
  assert.equal(fs.existsSync(new URL("bands.css", dir)), false);
});
