// Draws the Home Screen icons from scripts/icon.svg (the Machu Picchu mark in
// the Manta colours). The SVG has an opaque full-bleed ground, so no PNG has
// any transparency. The mark sits inside the middle 80 % circle, so
// icon-512.png also serves as the maskable icon.
// Writes icons/icon-180.png (iOS), icons/icon-192.png and icons/icon-512.png.
//
// Run with: node scripts/make-icons.cjs   (needs local Chrome)

const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright-core");

const ROOT = path.join(__dirname, "..");
const SIZES = [180, 192, 512];

async function main() {
  const svg = fs.readFileSync(path.join(ROOT, "scripts", "icon.svg"), "utf8");
  const src = "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    fs.mkdirSync(path.join(ROOT, "icons"), { recursive: true });
    for (const size of SIZES) {
      const ctx = await browser.newContext({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      await p.setContent(
        `<!doctype html><html><body style="margin:0;background:#fff;overflow:hidden">` +
          `<img src="${src}" style="display:block;width:${size}px;height:${size}px"></body></html>`,
        { waitUntil: "load" }
      );
      await p.screenshot({ path: path.join(ROOT, "icons", `icon-${size}.png`), omitBackground: false });
      await ctx.close();
      console.log(`wrote icons/icon-${size}.png`);
    }
  } finally {
    await browser.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
