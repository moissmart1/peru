// css/bands.css is written by scripts/make-bands.mjs; this keeps the two in step.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { ROOT, buildBands, TILES, SIZES } from "../scripts/make-bands.mjs";

const file = fs.readFileSync(path.join(ROOT, "css", "bands.css"), "utf8");

test("bands.css is exactly what the generator writes", () => {
  assert.equal(file, buildBands(), "bands changed: run node scripts/make-bands.mjs");
});

test("there are exactly 14 --band-* properties, each a data:image/svg+xml url", () => {
  const props = [...file.matchAll(/--band-([a-z0-9]+):(url\("data:image\/svg\+xml,[^"]+"\));/g)];
  assert.equal(props.length, 14);
  assert.equal(Object.keys(TILES).length, 14);
  assert.deepEqual(Object.keys(SIZES).sort(), Object.keys(TILES).sort());
  assert.equal((file.match(/--band-[a-z0-9]+:/g) || []).length, 14);
});

test("the generator is deterministic", () => {
  assert.equal(buildBands(), buildBands());
});

test("the three layer lists and pixelated rendering are there", () => {
  for (const v of ["--top-dia", "--foot-zig", "--top-zig", "--edge-dia"]) assert.ok(file.includes(v + ":"), v);
  assert.match(file, /\[data-band\],\.band\{image-rendering:pixelated\}/);
});
