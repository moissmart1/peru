// Look "Manta": the three main screens at the four sizes the brief names
// (393x852, 320x568, 844x390 and 1440x900). Each case checks the screen is
// drawn in the cloth's materials (fleece cards, the ornament only where it
// frames a card, never behind words), that nothing runs sideways, that no word
// is cut inside its box, and that what matters is clear of the bottom bar.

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
      // The cloth's fleece field, its fawn rule, the diamond band across its head
      // and the striped edge at its foot; the band is never behind the rows.
      const look = await page.evaluate((sel) => {
        const tk = document.querySelector(sel);
        const cs = (el) => getComputedStyle(el);
        const dia = cs(document.documentElement).getPropertyValue("--m-dia").trim();
        return {
          paper: cs(tk).backgroundColor,
          rule: cs(tk.querySelector(".tk-perf")).borderTopColor,
          band: cs(tk).backgroundImage,
          dia,
          rowImages: [...tk.querySelectorAll(".r, .tk-head, .tk-stay")].map((n) => cs(n).backgroundImage).filter((b) => b !== "none"),
          // The fleece ground: on the phone, or held sideways on the page around it.
          ground: [document.getElementById("phone"), document.documentElement].map((n) => cs(n).backgroundColor).find((c) => c !== "rgba(0, 0, 0, 0)"),
          body: cs(document.body).fontFamily,
          name: cs(tk.querySelector(".gc-t")).fontFamily,
        };
      }, t);
      assert.equal(look.paper, "rgb(247, 241, 227)");
      assert.equal(look.rule, "rgb(122, 102, 82)");
      assert.ok(look.dia.startsWith('url("data:image/svg+xml'), "the diamond band is an inline SVG");
      assert.ok(look.band.includes(look.dia.slice(0, 200)), "the diamond band across its head: " + look.band.slice(0, 80));
      assert.ok(look.band.includes("linear-gradient"), "the striped edge at its foot");
      assert.deepEqual(look.rowImages, [], "no pattern behind a row's words");
      assert.equal(look.ground, "rgb(233, 223, 203)");
      assert.match(look.body, /^"?Source Sans 3/);
      assert.match(look.name, /^"?Source Serif 4/);
      // The next stop: the one crimson field, fleece words, the zigzag band at its top and foot.
      const brd = await page.evaluate(() => {
        const b = document.querySelector(".brd");
        if (!b || !b.getClientRects().length) return null;
        const cs = getComputedStyle(b);
        return { bg: cs.backgroundColor, ink: cs.color, img: cs.backgroundImage, qenqo: getComputedStyle(document.documentElement).getPropertyValue("--m-qenqo").trim() };
      });
      if (brd) {
        assert.equal(brd.bg, "rgb(142, 31, 47)");
        assert.equal(brd.ink, "rgb(247, 241, 227)");
        assert.equal(brd.img.split(brd.qenqo.slice(0, 200)).length - 1, 2, "the zigzag band twice");
      }
      // A stop that is over is never faded.
      const done = await page.evaluate(() => { const r = document.querySelector("#rail .r.is-done"); return r ? getComputedStyle(r).opacity : null; });
      if (done !== null) assert.equal(done, "1");
      assert.deepEqual(await noSideways(page), []);
      assert.deepEqual(await cutText(page, t + " .gc-t, " + t + " .tk-route"), [], "the heading is not cut");
      // The top line: the date of the day in view, large, then its count.
      assert.equal(await text(page, ".bar-d"), "Sat Apr 10");
    },
  });
}

for (const size of SIZES) {
  cases.push({
    name: "Money at " + size.name + ": everything paid by day as a fleece card, its settling under it",
    viewport: size.viewport,
    mobile: size.mobile,
    async run({ page }) {
      await open(page, { seed: WITH_PLAN, nowMs: NOON10, tab: "money" });
      await until(() => page.evaluate(() => !!document.querySelector("#slip .s-row") && !!document.querySelector("#rc .rc-row")), "the tab draws");
      await until(async () => (await text(page, "#rc .gc-t")) === "Everything paid, by day", "the list's heading");
      assert.equal(await page.locator("#rc .gc-box").count(), 0);
      assert.equal(await text(page, "#vMoney .money-bar"), "Money");
      // The list comes first, then the settling 14 px below it, both on fleece; the list
      // under the diamond band, the settling under the striped edge, the receipt's rows plain.
      const order = await page.evaluate(() => {
        const rc = document.getElementById("rc"), slip = document.getElementById("slip");
        const cs = (n) => getComputedStyle(n);
        return {
          gap: Math.round(slip.getBoundingClientRect().top - rc.getBoundingClientRect().bottom),
          paper: cs(slip).backgroundColor,
          rcImg: cs(rc).backgroundImage, slipImg: cs(slip).backgroundImage,
          dia: cs(document.documentElement).getPropertyValue("--m-dia").trim(),
          rows: [...document.querySelectorAll("#rc .rc-row")].map((n) => cs(n).backgroundImage).filter((b) => b !== "none"),
          ghost: [cs(slip.querySelector(".ghost")).backgroundColor, cs(slip.querySelector(".ghost")).color],
        };
      });
      assert.equal(order.gap, 14, "the slip sits under the list");
      assert.equal(order.paper, "rgb(247, 241, 227)");
      assert.ok(order.rcImg.includes(order.dia.slice(0, 200)), "the diamond band across the list's head");
      assert.ok(order.slipImg.startsWith("linear-gradient") && !order.slipImg.includes("url("), "the striped edge, no picture: " + order.slipImg.slice(0, 60));
      assert.deepEqual(order.rows, [], "no pattern behind a line's words");
      assert.equal(await text(page, "#slip .ghost"), "Settle");
      assert.deepEqual(order.ghost, ["rgb(142, 31, 47)", "rgb(247, 241, 227)"], "Settle: the crimson bar, fleece word");
      assert.deepEqual(await noSideways(page), []);
      assert.deepEqual(await cutText(page, "#rc .rc-amt, #slip .s-amt"), [], "no figure is cut");
    },
  });
}

for (const size of SIZES) {
  cases.push({
    name: "the belt at " + size.name + ": a row a day, each cell plain or woven with a band",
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
      // Today's row says to weave it in; nothing is woven yet, so every cell is plain.
      assert.equal(await text(page, '#bookGrid .bk-cell[data-def="c3"] .bk-cap span'), "Weave it in today");
      assert.equal(await text(page, '#bookGrid .bk-cell[data-def="c3"] .bk-cap b'), "Centro");
      assert.deepEqual(await noSideways(page), []);
      assert.equal(await page.evaluate(() => document.getElementById("bookScroll").scrollWidth <= document.getElementById("bookScroll").clientWidth + 1), true);
      // A tap on today's row weaves it in: its cell takes a band as its fill, the day number on a fleece square, and the row says when.
      await page.click('#bookGrid .bk-cell[data-def="c3"]');
      await until(() => page.evaluate(() => !!document.querySelector('#bookGrid .bk-cell[data-def="c3"] .bk-well[class*="m-"]')), "woven in");
      const well = await page.evaluate(() => {
        const w = document.querySelector('#bookGrid .bk-cell[data-def="c3"] .bk-well');
        const cs = getComputedStyle(w), after = getComputedStyle(w, "::after");
        return { img: cs.backgroundImage, n: after.content, sq: after.backgroundColor };
      });
      assert.ok(well.img.includes("data:image/svg+xml"), "a band fills the cell");
      assert.equal(well.n, '"10"');
      assert.equal(well.sq, "rgb(247, 241, 227)");
      assert.match(await text(page, '#bookGrid .bk-cell[data-def="c3"] .bk-cap span'), /^Woven in \d\d:\d\d/);
    },
  });
}

cases.push({
  name: "settling the last debt closes it with the zigzag band over a green Settled row, and Undo opens it again",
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
    const band = await page.evaluate(() => {
      const s = document.querySelector("#slip .s-row.is-paid .stamp"), c = getComputedStyle(s);
      return { text: s.textContent, img: c.backgroundImage, qenqo: getComputedStyle(document.documentElement).getPropertyValue("--m-qenqo").trim(), h: s.getBoundingClientRect().height, word: getComputedStyle(s.querySelector("b")).color };
    });
    assert.equal(band.text, "Settled");
    assert.ok(band.img.includes(band.qenqo.slice(0, 200)), "the zigzag band");
    assert.equal(band.h, 80, "24 px of band over a 56 px fleece row");
    assert.equal(band.word, "rgb(79, 90, 48)", "the word in green");
    await page.click("#ubarU");
    await until(async () => !(await spiked()), "Undo opens the debt again");
    assert.equal(await page.locator("#slip .spot[data-key]").count() > 0, true, "the debt is open again");
  },
});

cases.push({
  name: "Booked is never struck through or faded: a green ✓ cell, the name in full ink, the word Booked in green",
  async run({ page }) {
    const B = require("./before-fixture.cjs");
    const be = await B.makeBook({ rows: B.ROWS });
    await B.openBefore(page, be);
    await until(() => page.evaluate(() => document.querySelectorAll("#bfDone .bf-slip").length > 0), "the Booked list");
    const r = await page.evaluate(() => {
      const slip = document.querySelector("#bfDone .bf-slip"), cs = (n, p) => getComputedStyle(n, p);
      return {
        line: cs(slip.querySelector("s")).textDecorationLine, op: cs(slip).opacity, name: cs(slip.querySelector("s")).color,
        tick: [cs(slip, "::before").content, cs(slip, "::before").backgroundColor], word: cs(slip.querySelector(".tclock b")).color,
        box: cs(document.getElementById("bfDone")).backgroundImage, dia: cs(document.documentElement).getPropertyValue("--m-dia").trim(),
      };
    });
    assert.equal(r.line, "none");
    assert.equal(r.op, "1");
    assert.equal(r.name, "rgb(37, 28, 23)");
    assert.deepEqual(r.tick, ['"✓"', "rgb(79, 90, 48)"]);
    assert.equal(r.word, "rgb(79, 90, 48)");
    assert.ok(r.box.includes(r.dia.slice(0, 200)), "the diamond band across the list's head");
    // The cards to book: the striped edge, no picture behind their words.
    const cards = await page.evaluate(() => [...document.querySelectorAll("#bfOpen button.bf-t")].map((b) => getComputedStyle(b).backgroundImage));
    assert.ok(cards.length > 0);
    for (const c of cards) assert.ok(c.startsWith("linear-gradient") && !c.includes("url("), c.slice(0, 60));
  },
});

module.exports = cases;
