// Draws the Home Screen icons in look C, "Awayu": an indigo ground, a black
// field in the middle (74 % of the icon, 66 % at 512 so it is safe as a
// maskable icon), and across the field's middle one diamond band, its tile
// drawn a fifth of the field wide (five diamonds across) with an undyed line
// above and below. Nothing else: no letters, no tilt, no shadow. The tile is
// made by the same function as css/bands.css (scripts/make-bands.mjs).
// Writes icons/icon-180.png (iOS), icons/icon-192.png and icons/icon-512.png.
// None has any transparency.
//
// Run once with: node scripts/make-icons.cjs   (needs local Chrome)

const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { chromium } = require("playwright-core");

const ROOT = path.join(__dirname, "..");
const GROUND = "#182250";
const FIELD = "#17110F";
const UNDYED = "#F3EBDD";
// size -> how wide the field is, as a share of the icon
const ICONS = [
  { size: 180, file: "icon-180.png", share: 0.74 },
  { size: 192, file: "icon-192.png", share: 0.74 },
  { size: 512, file: "icon-512.png", share: 0.66 },
];

function page(svgUrl, tw, th, size, share) {
  const w = Math.round(size * share);
  const u = w / 100; // one hundredth of the field's width
  const line = Math.max(1, Math.round(u * 2));
  return `<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;width:${size}px;height:${size}px;overflow:hidden;background:${GROUND}}
body{display:grid;place-items:center}
.f{width:${w}px;height:${w}px;background:${FIELD};display:grid;align-content:center}
.l{height:${line}px;background:${UNDYED}}
.b{height:${th}px;background:url("${svgUrl}") 0 0/${tw}px ${th}px repeat-x;image-rendering:pixelated}
</style></head><body><div class="f"><div class="l"></div><div class="b"></div><div class="l"></div></div></body></html>`;
}

async function main() {
  const { TILES, tileSvg } = await import(pathToFileURL(path.join(ROOT, "scripts", "make-bands.mjs")).href);
  const svg = "data:image/svg+xml," + encodeURIComponent(tileSvg(TILES.dia));
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    fs.mkdirSync(path.join(ROOT, "icons"), { recursive: true });
    for (const icon of ICONS) {
      const ctx = await browser.newContext({ viewport: { width: icon.size, height: icon.size }, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      const w = Math.round(icon.size * icon.share);
      const tw = Math.round(w / 5); // five diamonds across the field
      const th = Math.round((tw * 9) / 10); // the tile is 10 by 9 cells
      await p.setContent(page(svg, tw, th, icon.size, icon.share), { waitUntil: "load" });
      await p.screenshot({ path: path.join(ROOT, "icons", icon.file), omitBackground: false });
      await ctx.close();
      console.log("wrote icons/" + icon.file);
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
