// Writes css/bands.css: the woven bands of look C ("Awayu"). Fourteen tiny pixel
// tiles (three house patterns' worth plus eleven day patterns for the belt), each
// one SVG in a data: URL, made once here and never drawn at run time.
//
//   node scripts/make-bands.mjs
//
// Deterministic: the same output every run (tests/bands.test.js compares it to
// the committed file). Generic diamonds, zigzags and checks only; no figures.

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const K = "#17110F", R = "#A5182D", Y = "#E9B320", G = "#2E7C55", P = "#DE4A7E", W = "#F3EBDD", I = "#182250", O = "#E06A1B", T = "#2B8FA8";
const ab = Math.abs;

// name: [w, h, f(x, y), palette]
export const TILES = {
  zig: [8, 4, (x, y) => (y + ab(x - 4)) % 4, [R, Y, K, W]],
  dia: [10, 9, (x, y) => { const d = ab(x - 4.5) + ab(y - 4); return d < 1 ? 0 : d < 3 ? 1 : d < 5 ? 2 : d < 7 ? 3 : 4; }, [W, P, K, Y, G]],
  big: [14, 18, (x, y) => { const d = ab(x - 6.5) + ab(y - 8.5); return Math.floor(d / 2) % 6; }, [W, P, K, Y, G, I]],
  chev: [4, 8, (x, y) => (x + ab(y - 4)) % 4, [I, W, P, K]],
  step: [8, 8, (x, y) => ((x >> 1) + (y >> 1)) % 4, [G, Y, K, K]],
  chk: [4, 4, (x, y) => ((x >> 1) + (y >> 1)) % 2, [P, W]],
  zig2: [8, 6, (x, y) => Math.floor(((y + ab(x - 4)) % 6) / 2), [K, G, W]],
  sun: [11, 10, (x, y) => { const d = ab(x - 5) + ab(y - 4.5); return d < 2 ? 0 : d < 4 ? 1 : d < 6 ? 2 : 3; }, [Y, R, W, K]],
  chak: [11, 10, (x, y) => { const a = ab(x - 5), b = ab(y - 4.5), m = Math.max(a, b), s = Math.min(a, b); return m < 1.6 ? 0 : (s < 1.6 || m < 3.6) ? 1 : 2; }, [K, W, R]],
  rain: [14, 1, (x) => x >> 1, [R, O, Y, W, T, G, P]],
  lake: [11, 10, (x, y) => { const d = ab(x - 5) + ab(y - 4.5); return d < 3 ? 0 : d < 5 ? 1 : 2; }, [T, W, I]],
  dune: [8, 4, (x, y) => (y + ab(x - 4)) % 4, [Y, O, Y, K]],
  sea: [8, 4, (x, y) => (y + Math.round(1.5 * Math.sin(x * Math.PI / 4)) + 8) % 4, [I, T, W, T]],
  home: [4, 8, (x, y) => (x + ab(y - 4)) % 4, [R, W, K, Y]],
};

// Where each tile is drawn, in CSS pixels (width, height of one repeat).
export const SIZES = {
  zig: [24, 12], dia: [20, 18], big: [56, 72], chev: [12, 24], step: [24, 24], chk: [12, 12], zig2: [24, 18],
  sun: [33, 30], chak: [33, 30], rain: [42, 3], lake: [33, 30], dune: [24, 12], sea: [24, 12], home: [12, 24],
};

export function tileSvg([w, h, f, pal]) {
  let rects = "";
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const c = pal[f(x, y) % pal.length];
      let n = 1;
      while (x + n < w && pal[f(x + n, y) % pal.length] === c) n++;
      rects += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${c}"/>`;
      x += n;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects}</svg>`;
}

const HAND = `
[data-band],.band{image-rendering:pixelated}
:root{
  /* a head band: 2px line, 18px of dia, 2px line = 22px. Lines take the field's own text colour. */
  --top-dia:linear-gradient(var(--print),var(--print)) 0 0/100% 2px no-repeat,
            linear-gradient(var(--print),var(--print)) 0 20px/100% 2px no-repeat,
            var(--band-dia) 0 2px/20px 18px repeat-x;
  /* a foot band: 2px yellow, 12px of zig, 2px yellow = 16px, at the bottom */
  --foot-zig:linear-gradient(var(--print2),var(--print2)) 0 100%/100% 2px no-repeat,
             linear-gradient(var(--print2),var(--print2)) 0 calc(100% - 14px)/100% 2px no-repeat,
             var(--band-zig) 0 calc(100% - 2px)/24px 12px repeat-x;
  /* the same zig at the top (the board only) */
  --top-zig:linear-gradient(var(--print2),var(--print2)) 0 0/100% 2px no-repeat,
            linear-gradient(var(--print2),var(--print2)) 0 14px/100% 2px no-repeat,
            var(--band-zig) 0 2px/24px 12px repeat-x;
  /* a ticket's edge: 20px of dia down the left, then a 2px line */
  --edge-dia:linear-gradient(var(--print),var(--print)) 20px 0/2px 100% no-repeat,
             var(--band-dia) 0 0/20px 18px repeat-y;
}
`;

export function buildBands() {
  let out = "/* Awayu: the woven bands. Written by scripts/make-bands.mjs; do not edit the generated block by hand. */\n:root{\n";
  for (const [name, tile] of Object.entries(TILES)) {
    out += `  --band-${name}:url("data:image/svg+xml,${encodeURIComponent(tileSvg(tile))}");\n`;
  }
  out += "}\n" + HAND;
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(join(ROOT, "css", "bands.css"), buildBands());
  console.log("css/bands.css written");
}
