// Look C, "Awayu" (phase 2): the three main screens at the four sizes the
// brief names (393x852, 320x568, 844x390 and 1440x900). Each case checks the
// screen is drawn in the cloth's materials, that nothing runs sideways, that no
// word is cut inside its box, and that what matters is clear of the bottom bar.

const assert = require("node:assert/strict");
const { WITH_PLAN, NOON10, makeBackend, open, until, text } = require("./helpers.cjs");

// Seven day patterns over the fixture trip's first week, at Peru places, and the belt's own.
const PLACES = ["Miraflores", "Barranco", "Centro", "Cusco", "Sacred Valley", "Machu Picchu", "Lima"];
const DEFS = [
  ...PLACES.map((place, i) => ({ id: "c" + (i + 1), date: "2027-04-" + String(8 + i).padStart(2, "0"), name_ja: "", name_en: place, place, motif: "", ink: ["shu", "ai", "matsu"][i % 3], shape: "round" })),
  { id: "iss", date: "", name_ja: "", name_en: "Issued", place: "", motif: "crest", ink: "shu", shape: "round" },
];

const SIZES = [
  { name: "393x852", viewport: { width: 393, height: 852 } },
  { name: "320x568", viewport: { width: 320, height: 568 } },
  { name: "844x390", viewport: { width: 844, height: 390 } },
  { name: "1440x900", viewport: { width: 1440, height: 900 }, mobile: false },
];

// No sideways scroll on the page or in the screens.
const noSideways = (page) => page.evaluate(() => {
  const out = [];
  if (document.documentElement.scrollWidth > innerWidth) out.push("page " + document.documentElement.scrollWidth);
  for (const v of document.querySelectorAll(".view.is-active")) if (v.scrollWidth > v.clientWidth + 1) out.push(v.id + " " + v.scrollWidth);
  return out;
});

// Text cut inside its own box (wider than the box, with the overflow hidden).
const cutText = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)]
  .filter((n) => n.getClientRects().length && n.scrollWidth > n.clientWidth + 1)
  .map((n) => n.textContent.trim()), sel);

const cases = [];
for (const size of SIZES) {
  cases.push({
    name: "Days at " + size.name + ": today as a cloth",
    viewport: size.viewport,
    mobile: size.mobile,
    async run({ page }) {
      await open(page, { seed: WITH_PLAN, nowMs: NOON10, tab: "days" });
      await until(() => page.evaluate(() => document.querySelectorAll("#rail .tk").length === 11), "the checks draw");
      const t = '#rail .pg[data-date="2027-04-10"] .tk';
      await until(async () => (await text(page, t + " .gc-t")) !== null, "today's cloth");
      assert.match(await text(page, t + " .gc-t"), /^Sat Apr 10/);
      // The cloth's black field, its yellow rule and the woven band across its head.
      const look = await page.evaluate((sel) => {
        const tk = document.querySelector(sel);
        const cs = (el) => getComputedStyle(el);
        return {
          paper: cs(tk).backgroundColor,
          rule: cs(tk.querySelector(".tk-perf")).borderTopColor,
          band: cs(tk).backgroundImage,
          // The indigo ground: on the phone, or held sideways on the page around it.
          ground: [document.getElementById("phone"), document.documentElement].map((n) => cs(n).backgroundColor).find((c) => c !== "rgba(0, 0, 0, 0)"),
          body: cs(document.body).fontFamily,
        };
      }, t);
      assert.equal(look.paper, "rgb(23, 17, 15)");
      assert.equal(look.rule, "rgb(233, 179, 32)");
      assert.ok(look.band.includes("data:image/svg+xml"), "the head band: " + look.band.slice(0, 80));
      assert.equal(look.ground, "rgb(24, 34, 80)");
      assert.match(look.body, /^"?Rubik/);
      assert.deepEqual(await noSideways(page), []);
      assert.deepEqual(await cutText(page, t + " .gc-t, " + t + " .tk-route"), [], "the heading is not cut");
      // The top line: the date of the day in view, large, then its count.
      assert.equal(await text(page, ".bar-d"), "Sat Apr 10");
    },
  });
}

for (const size of SIZES) {
  cases.push({
    name: "Money at " + size.name + ": everything paid by day as a black card, its settling at its foot",
    viewport: size.viewport,
    mobile: size.mobile,
    async run({ page }) {
      await open(page, { seed: WITH_PLAN, nowMs: NOON10, tab: "money" });
      await until(() => page.evaluate(() => !!document.querySelector("#slip .s-row") && !!document.querySelector("#rc .rc-row")), "the tab draws");
      await until(async () => (await text(page, "#rc .gc-t")) === "Everything paid, by day", "the list's heading");
      assert.equal(await page.locator("#rc .gc-box").count(), 0);
      assert.equal(await text(page, "#vMoney .money-bar"), "Money");
      // The list comes first and the settling is its foot, on the same black field.
      const order = await page.evaluate(() => {
        const rc = document.getElementById("rc").getBoundingClientRect();
        const slip = document.getElementById("slip").getBoundingClientRect();
        return { joined: Math.abs(slip.top - rc.bottom) < 1, paper: getComputedStyle(document.getElementById("slip")).backgroundColor };
      });
      assert.equal(order.joined, true, "the slip continues the tab");
      assert.equal(order.paper, "rgb(23, 17, 15)");
      assert.equal(await text(page, "#slip .ghost"), "Settle");
      assert.deepEqual(await noSideways(page), []);
      assert.deepEqual(await cutText(page, "#rc .rc-amt, #slip .s-amt"), [], "no figure is cut");
    },
  });
}

for (const size of SIZES) {
  cases.push({
    name: "the belt at " + size.name + ": a row a day, each with its pattern or bare threads",
    viewport: size.viewport,
    mobile: size.mobile,
    async run({ page }) {
      const backend = makeBackend(WITH_PLAN, { now: NOON10 });
      for (const d of DEFS) backend.fake.tables.StampDefs.push({ ...d });
      await open(page, { backend, nowMs: NOON10, tab: "days" });
      await until(() => page.evaluate(() => { const b = document.getElementById("stampBtn"); return b && !b.hidden; }), "the belt pill");
      await page.click("#stampBtn");
      await until(() => page.evaluate(() => {
        const b = document.getElementById("book");
        return b.classList.contains("is-open") && Math.abs(b.getBoundingClientRect().bottom - document.getElementById("phone").getBoundingClientRect().bottom) < 1;
      }), "the belt opens");
      assert.equal(await text(page, ".bk-title"), "The belt");
      assert.equal(await page.locator("#bookMap, #bookLeg").count(), 0);
      const rows = await page.evaluate(() => {
        const g = document.getElementById("bookGrid").getBoundingClientRect();
        return [...document.querySelectorAll("#bookGrid .bk-cell")].map((w) => {
          const r = w.getBoundingClientRect();
          return { id: w.dataset.def, top: r.top, bottom: r.bottom, inside: r.left >= g.left - 1 && r.right <= g.right + 1 };
        });
      });
      assert.equal(rows.length, 8);
      rows.forEach((r, i) => { assert.ok(r.inside, "inside the belt: " + JSON.stringify(r)); if (i) assert.ok(r.top >= rows[i - 1].bottom - 1, r.id + " is below the row before"); });
      // Today's row says to weave it in; nothing is woven yet, so every well is bare threads.
      assert.equal(await text(page, '#bookGrid .bk-cell[data-def="c3"] .bk-cap span'), "Weave it in today");
      assert.equal(await text(page, '#bookGrid .bk-cell[data-def="c3"] .bk-cap b'), "Centro");
      assert.deepEqual(await noSideways(page), []);
      assert.equal(await page.evaluate(() => document.getElementById("bookScroll").scrollWidth <= document.getElementById("bookScroll").clientWidth + 1), true);
      // A tap on today's row weaves it in: its well gains a pattern and the row says when.
      await page.click('#bookGrid .bk-cell[data-def="c3"]');
      await until(() => page.evaluate(() => !!document.querySelector('#bookGrid .bk-cell[data-def="c3"] .bk-well[class*="m-"]')), "woven in");
      assert.match(await text(page, '#bookGrid .bk-cell[data-def="c3"] .bk-cap span'), /^Woven in \d\d:\d\d/);
    },
  });
}

cases.push({
  name: "settling the last debt closes it with the band, and Undo opens it again",
  async run({ page }) {
    await open(page, { seed: WITH_PLAN, nowMs: NOON10, tab: "money" });
    await until(() => page.evaluate(() => !!document.querySelector("#slip .spot[data-key]")), "an open debt");
    const spiked = () => page.evaluate(() => document.getElementById("rc").classList.contains("is-spiked"));
    assert.equal(await spiked(), false);
    assert.equal(await page.locator("#slip .s-row.is-paid").count(), 0, "no settled band yet");
    for (;;) {
      const key = await page.evaluate(() => { const b = document.querySelector("#slip .spot[data-key]"); return b ? b.dataset.key : null; });
      if (!key) break;
      const sel = '#slip .spot[data-key="' + key + '"]';
      await page.click(sel);
      await until(() => page.evaluate((s) => !!document.querySelector(s + ".is-armed"), sel), "armed");
      await page.click(sel);
      await until(() => page.evaluate((s) => !document.querySelector(s), sel), "stamped");
    }
    await until(spiked, "everything is settled");
    const band = await page.evaluate(() => { const s = document.querySelector("#slip .s-row.is-paid .stamp"); const c = getComputedStyle(s); return { text: s.textContent, img: c.backgroundImage, h: s.getBoundingClientRect().height }; });
    assert.equal(band.text, "Settled");
    assert.ok(band.img.includes("data:image/svg+xml"), "the woven band");
    assert.equal(band.h, 78, "72 px of band and two 3 px lines");
    await page.click("#ubarU");
    await until(async () => !(await spiked()), "Undo opens the debt again");
    assert.equal(await page.locator("#slip .spot[data-key]").count() > 0, true, "the debt is open again");
  },
});

module.exports = cases;
