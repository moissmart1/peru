/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// Small effects, in look "Manta"'s materials: cards lie flat with no shadow
// (--lift keeps its two layers, both transparent), the ornaments frame cards
// and are never behind a row's words, the current day's cell is crimson, the
// register's display is a plain white field, keys are flat and travel, a
// settled mark that has just landed fades in, cloths are ruled, and nothing
// costs scrolling (no backdrop filter, no CSS filter inside a list).
// Every item and name here is made up.

const assert = require("node:assert/strict");
const { SEED, WITH_PLAN, NOON10, makeBackend, open, advance, until, visible } = require("./helpers.cjs");

// 13:20 on Sat Apr 10 in Lima, Day 3 of the trip.
const DAY3 = NOON10;

// The Days screen over a plan. No planner is linked here: no Before tab.
async function daysReady(page) {
  const backend = makeBackend(WITH_PLAN, { now: DAY3 });
  await open(page, { backend, nowMs: DAY3, tab: "days" });
  await until(() => page.evaluate(() => document.querySelectorAll("#rail .tk").length > 0), "the tickets draw");
  assert.equal(await page.locator("#beforeBtn").isHidden(), true, "no Before tab");
  return backend;
}

async function moneyReady(page, opts = {}) {
  const backend = await open(page, { seed: SEED, nowMs: NOON10, ...opts });
  await until(() => page.evaluate(() => document.querySelectorAll("#rc .rc-row").length > 0), "the receipt draws");
  await until(() => page.evaluate(() => document.querySelectorAll("#slip .spot").length > 0), "the slip draws");
  return backend;
}

// How many layers a computed box-shadow has: every layer has exactly one colour, and a computed colour is rgb( or rgba(.
const TRANSPARENT = "rgba(0, 0, 0, 0) 0px 0px 0px 0px, rgba(0, 0, 0, 0) 0px 0px 0px 0px";
// The look's ornament variables, as the page computes them.
const ornament = (page, name) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim().slice(0, 200), name);
const noPattern = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((n) => getComputedStyle(n).backgroundImage).filter((b) => b.includes("url(")), sel);
const layers = (v) => (String(v).match(/rgba?\(/g) || []).length;
const style = (page, sel, pseudo = null) => page.evaluate(([s, p]) => {
  const c = getComputedStyle(document.querySelector(s), p);
  return { shadow: c.boxShadow, bg: c.backgroundImage, filter: c.filter, backdrop: c.backdropFilter, content: c.content, width: c.width, pos: c.position, anim: c.animationName, transform: c.transform };
}, [sel, pseudo]);

module.exports = [
  {
    name: "cards lie flat: a cloth has no shadow under it, the diamond band frames its head, no grain and no pattern behind a row; the day stubs too",
    async run({ page }) {
      await daysReady(page);
      const tk = await style(page, "#rail .tk");
      assert.equal(layers(tk.shadow), 2, "check: " + tk.shadow);
      assert.equal(tk.shadow, TRANSPARENT, "no shadow under a card");
      assert.ok(tk.bg.includes(await ornament(page, "--m-dia")), "the diamond band across its head");
      assert.doesNotMatch(tk.bg.replace(/url\("data:image\/svg\+xml[^"]*"\)/g, ""), /url\(/, "no grain on the cloth: its bands are the only images");
      assert.deepEqual(await noPattern(page, "#rail .r"), [], "no pattern behind a stop");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("#rail .tk")).backgroundColor), "rgb(247, 241, 227)");
      // The fan motion is gone: nothing moves as the cloths scroll past.
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector("#rail .tk")).animationName), "none");
      // The all-days stubs.
      await page.click("#dayCount");
      await until(() => visible(page, ".ad-row"), "the all-days list shows");
      const ad = await style(page, ".ad-row");
      assert.equal(layers(ad.shadow), 2, "day stub: " + ad.shadow);
      assert.equal(ad.shadow, TRANSPARENT);
      assert.doesNotMatch(ad.bg, /url\(/);
    },
  },
  {
    name: "the list (under the diamond band), its settling (under the striped edge) and the History list are fleece cards lying flat",
    async run({ page }) {
      await moneyReady(page);
      const paper = (sel) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).backgroundColor, sel);
      const slip = await style(page, ".slip");
      assert.equal(layers(slip.shadow), 2, "settling: " + slip.shadow);
      assert.equal(slip.shadow, TRANSPARENT);
      assert.equal(await paper(".slip"), "rgb(247, 241, 227)");
      assert.ok(slip.bg.startsWith("linear-gradient") && !slip.bg.includes("url("), "the striped edge, no picture: " + slip.bg.slice(0, 60));
      const rc = await style(page, ".rc");
      assert.equal(await paper(".rc"), "rgb(247, 241, 227)");
      assert.ok(rc.bg.includes(await ornament(page, "--m-dia")), "the diamond band: " + rc.bg.slice(0, 60));
      assert.deepEqual(await noPattern(page, "#rc .rc-row"), [], "no pattern behind a line");
      // No serrated edges.
      for (const p of ["::before", "::after"]) assert.equal((await style(page, ".rc", p)).content, "none", "no serration " + p);
      // History tape.
      await page.click("#youBtn");
      await until(() => visible(page, "#setHist"), "Settings opens");
      await page.click("#setHist");
      await until(() => visible(page, "#tape"), "the tape shows");
      const tape = await style(page, "#tape");
      assert.equal(layers(tape.shadow), 2, "tape: " + tape.shadow);
      assert.equal(await paper("#tape"), "rgb(247, 241, 227)");
      assert.doesNotMatch(tape.bg, /url\(/, "the tape carries no pattern");
    },
  },
  {
    name: "no ornament behind words: a Booked line and the ticket's code carry no pattern, while their frames do",
    async run({ page, newPhone }) {
      const B = require("./before-fixture.cjs");
      await B.openBefore(page, await B.makeBook());
      assert.ok(await page.locator("#bfDone .bf-slip").count() > 0, "Booked lines to look at");
      assert.deepEqual(await noPattern(page, "#bfDone .bf-slip"), [], "no pattern behind a Booked line");
      assert.ok((await style(page, "#bfDone")).bg.includes(await ornament(page, "--m-dia")), "the diamond band frames the Booked list");
      const T = require("./tix-fixture.cjs");
      const other = await newPhone();
      const backend = await T.ticketed({ kinds: ["hawks"] });
      await T.ready(other, { backend });
      await T.showTicket(other, T.S.hawks);
      assert.ok(await other.locator("#tix .stub-code").count() > 0, "a code to look at");
      assert.deepEqual(await noPattern(other, "#tix .stub-code"), [], "nothing touches the code's white");
      assert.deepEqual(await noPattern(other, "#tix .stub-code *"), []);
      assert.ok((await style(other, "#tix .pp-pg:not([hidden]) .me")).bg.includes(await ornament(other, "--m-qenqo")), "the zigzag band frames the ticket");
    },
  },
  {
    name: "the hotel card is a fleece field under the striped edge, with its weight",
    async run({ page }) {
      await daysReady(page);
      await page.click("#rail .tk-stay");
      await until(() => page.evaluate(() => document.getElementById("stay").classList.contains("is-open")), "the hotel card opens");
      // Open, it casts only the upward shadow of an open sheet (the transition takes 0.5 s).
      await until(async () => layers((await style(page, "#stay")).shadow) >= 1, "the hotel card's upward shadow");
      const s = await style(page, "#stay");
      assert.ok(layers(s.shadow) >= 1, "hotel card: " + s.shadow);
      assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("stay")).backgroundColor), "rgb(247, 241, 227)");
      assert.ok(s.bg.startsWith("linear-gradient") && !s.bg.includes("url("), "the striped edge only: " + s.bg.slice(0, 60));
    },
  },
  {
    name: "the ground is flat fleece behind the screens, with no dot grid anywhere, and does not scroll",
    async run({ page }) {
      await moneyReady(page);
      const phone = await style(page, "#phone");
      assert.doesNotMatch(phone.bg, /radial-gradient/, "the phone has no dot grid");
      assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("phone")).backgroundColor), "rgb(233, 223, 203)", "the ground is undyed fleece");
      for (const sel of ["#vMoney", "#vDays", ".slip"]) {
        const s = await style(page, sel);
        assert.doesNotMatch(s.bg, /radial-gradient/, sel + " has no dot grid of its own, so it does not scroll");
      }
      // A sheet is opaque ground: no dot grid over it either.
      const sheet = await page.evaluate(() => getComputedStyle(document.querySelector(".sheet")).backgroundImage);
      assert.doesNotMatch(sheet, /radial-gradient/);
    },
  },
  {
    name: "each day is a square cell holding its day of the month: today crimson with a fleece figure, a used day darker fleece, the rest plain; no cell has a shadow",
    async run({ page }) {
      await daysReady(page);
      const sq = await page.evaluate(() => [...document.querySelectorAll("#pager .sq")].map((b) => { const c = getComputedStyle(b); const n = getComputedStyle(b, "::before"); const r = b.getBoundingClientRect(); return [b.classList.contains("is-cur"), b.classList.contains("is-done"), c.backgroundColor, n.color, c.boxShadow, n.content, b.dataset.n, Math.round(r.width) === Math.round(r.height)]; }));
      assert.ok(sq.length >= 3);
      assert.equal(sq.filter((s) => s[0]).length, 1, "one current cell");
      for (const [cur, done, bg, ink, own, content, n, square] of sq) {
        assert.equal(own, "none");
        assert.equal(content, '"' + n + '"', "the cell holds its day of the month");
        assert.ok(square, "a square cell");
        if (cur) assert.deepEqual([bg, ink], ["rgb(142, 31, 47)", "rgb(247, 241, 227)"]);
        else if (done) assert.equal(bg, "rgb(220, 207, 180)");
        else assert.equal(bg, "rgb(247, 241, 227)");
      }
      assert.deepEqual(sq.slice(0, 3).map((s) => s[6]), ["8", "9", "10"]);
    },
  },
  {
    name: "the register's display: a white field with a fawn line and no sheen, and the amount in ink Source Sans 3",
    async run({ page }) {
      await moneyReady(page);
      await page.click("#ring");
      await until(() => page.evaluate(() => document.getElementById("reg").classList.contains("is-open")), "the register opens");
      const lcd = await style(page, ".lcd");
      assert.equal(lcd.shadow, "rgb(122, 102, 82) 0px 0px 0px 1.5px inset", "a fawn line, nothing more: " + lcd.shadow);
      assert.doesNotMatch(lcd.bg, /gradient/, "no sheen");
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector(".lcd")).backgroundColor), "rgb(255, 255, 255)");
      const amt = await page.evaluate(() => { const c = getComputedStyle(document.getElementById("xAmt")); return [c.textShadow, c.fontFamily]; });
      assert.equal(amt[0], "none", "no shadow on the amount: " + amt[0]);
      assert.match(amt[1], /^"?Source Sans 3/, amt[1]);
    },
  },
  {
    name: "keys are flat and move down 1.5 px when pressed, without moving their neighbours; the main key is the ink key",
    async run({ page }) {
      await moneyReady(page);
      await page.click("#ring");
      await until(() => page.evaluate(() => document.getElementById("reg").classList.contains("is-open")), "the register opens");
      await until(() => page.evaluate(() => getComputedStyle(document.getElementById("reg")).transform === "none" || /matrix\(1, 0, 0, 1, 0, 0\)/.test(getComputedStyle(document.getElementById("reg")).transform)), "the register has settled");
      const rects = () => page.evaluate(() => [...document.querySelectorAll("#pad .key")].map((k) => { const r = k.getBoundingClientRect(); return [Math.round(r.x * 10) / 10, Math.round(r.y * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; }));
      const key = await style(page, '.key[data-k="5"]');
      assert.doesNotMatch(key.shadow, /inset/, "no bevel: " + key.shadow);
      assert.equal(key.transform, "none");
      const go = await style(page, "#kGo");
      assert.doesNotMatch(go.shadow, /inset/, "main key is flat: " + go.shadow);
      assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById("kGo")).backgroundColor), "rgb(37, 28, 23)", "the main key is ink");
      const chip = await style(page, "#xQuick .chip");
      assert.doesNotMatch(chip.shadow, /inset/, "chip: " + chip.shadow);
      const before = await rects();
      const box = await (await page.$('.key[data-k="5"]')).boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await until(async () => (await style(page, '.key[data-k="5"]')).transform === "matrix(1, 0, 0, 1, 0, 1.5)", "the key moves down 1.5 px");
      const during = await rects();
      before.forEach((r, i) => {
        if (i !== 5) assert.deepEqual(during[i], r, "a neighbour did not move (key " + i + ")");
      });
      await page.mouse.up();
    },
  },
  {
    name: "a settled mark that has just landed fades in (nothing moves, nothing is wet); one drawn on load never does",
    async run({ page }) {
      // Money stamp.
      await moneyReady(page);
      assert.equal(await page.locator(".stamp.wet").count(), 0, "nothing wet on load");
      await page.click('#slip button.spot[data-key="Alecco>Mo"]');
      await until(() => page.locator('#slip button.spot.is-armed').count().then((n) => n === 1), "armed");
      await page.click('#slip button.spot[data-key="Alecco>Mo"]');
      await until(() => page.locator("#slip .s-row.is-paid .stamp.hit").count().then((n) => n === 1), "the band lands");
      const st = await page.evaluate(() => { const c = getComputedStyle(document.querySelector("#slip .stamp.hit")); return [c.animationName, c.filter, c.transform]; });
      assert.equal(st[0], "settle", "a fade");
      assert.equal(st[1], "none", "no wet-ink filter");
      assert.equal(st[2], "none", "nothing moves");
      assert.equal(await page.locator(".stamp.wet").count(), 0, "nothing is ever wet");
      // Drawn on load: a reload shows the band, with no fade.
      await page.reload();
      await until(() => page.locator("#slip .s-row.is-paid .stamp").count().then((n) => n === 1), "the band is drawn again");
      assert.equal(await page.locator("#slip .stamp.hit").count(), 0, "no fade on a reload");
    },
  },
  {
    name: "under reduced motion a settled mark is never wet",
    async run({ page }) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await moneyReady(page);
      await page.click('#slip button.spot[data-key="Alecco>Mo"]');
      await until(() => page.locator('#slip button.spot.is-armed').count().then((n) => n === 1), "armed");
      await page.click('#slip button.spot[data-key="Alecco>Mo"]');
      await until(() => page.locator("#slip .s-row.is-paid .stamp").count().then((n) => n === 1), "the stamp");
      assert.equal(await page.locator(".stamp.wet").count(), 0);
    },
  },
  {
    name: "every cloth is ruled: a fawn rule under its heading, a solid line over its foot, and no half-moon notches",
    async run({ page }) {
      await daysReady(page);
      const perfs = await page.$$eval("#rail .tk", (els) => els.map((tk) => {
        const perf = getComputedStyle(tk.querySelector(".tk-perf"));
        const foot = getComputedStyle(tk.querySelector(".tk-foot"));
        return [perf.borderTopStyle, perf.borderTopColor, foot.borderTopStyle, getComputedStyle(tk.querySelector(".tk-perf"), "::before").content];
      }));
      assert.ok(perfs.length >= 3, "rules on the checks");
      for (const p of perfs) assert.deepEqual(p, ["solid", "rgb(122, 102, 82)", "solid", "none"]);
    },
  },
  {
    name: "a seal with a picture has no ring set over it: its border is the ring",
    async run({ page }) {
      await moneyReady(page);
      await page.evaluate((p) => globalThis.__matTest.store.setPerson("Mo", { photo: p }), require("../fixtures/picture.json").jpeg);
      await page.click("#ring");
      await until(() => page.evaluate(() => document.getElementById("reg").classList.contains("is-open")), "the register opens");
      await until(() => page.evaluate(() => !!document.querySelector("#xPayer .seal.has-pic")), "the seal shows the picture");
      const ring = await style(page, "#xPayer .seal.has-pic", "::after");
      assert.equal(ring.content === "none" || ring.content === "normal", true, "no ring over the picture: " + ring.content);
      const plain = await style(page, '#xPayer .seal[data-p="Alecco"]', "::after");
      assert.equal(plain.content === "none" || plain.content === "normal", true, "no ring on initials");
    },
  },
  {
    name: "scrolling stays cheap: no backdrop-filter anywhere, and no CSS filter inside the rail, the receipt, the tape or the list except a stamp that has just landed",
    async run({ page }) {
      await daysReady(page);
      const scan = () =>
        page.evaluate(() => {
          const bad = { backdrop: [], filter: [] };
          const inList = (e) => e.closest("#rail, #rc, #tape");
          for (const e of document.querySelectorAll("*")) {
            for (const p of [null, "::before", "::after"]) {
              const c = getComputedStyle(e, p);
              if (c.backdropFilter && c.backdropFilter !== "none") bad.backdrop.push(e.tagName + "." + e.className + (p || ""));
              if (p === null && inList(e) && c.filter !== "none" && !e.matches(".stamp.wet")) bad.filter.push(e.tagName + "." + e.className + " " + c.filter);
            }
          }
          return bad;
        });
      assert.deepEqual(await scan(), { backdrop: [], filter: [] }, "Days");
      await page.click('#nav button[data-tab="money"]');
      await until(() => page.evaluate(() => document.getElementById("vMoney").classList.contains("is-active")), "Money");
      assert.deepEqual(await scan(), { backdrop: [], filter: [] }, "Money");
      await page.click("#youBtn");
      await until(() => visible(page, "#setHist"), "Settings opens");
      await page.click("#setHist");
      await until(() => visible(page, "#tape"), "the tape shows");
      assert.deepEqual(await scan(), { backdrop: [], filter: [] }, "History");
    },
  },
];
