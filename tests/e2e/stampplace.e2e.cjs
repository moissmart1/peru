// The pattern woven in the place: woven in with a usable position within
// 1.6 km (straight line) of that day's place or of one of that day's stops on
// the map, the press carries here: true and nothing else about where; the
// row's status says "on the spot" and, held up, it reads "woven in <place>". Elsewhere, or with no usable position: no mark, nothing said,
// and the request has no here. The made-up day of tests/e2e/where-fixture.cjs
// (the day itself at the stood-in phone) with made-up stamps. Every name and
// place here is made up.

const assert = require("node:assert/strict");
const fs = require("fs");
const { open, until, text, advance } = require("./helpers.cjs");
const { geoStub, leaks } = require("./geostub.cjs");
const { whereBackend, clock, D10, P, off } = require("./where-fixture.cjs");

const SHOTS = "/private/tmp/claude-501/peru-shots/where";
const shot = async (page, name) => {
  fs.mkdirSync(SHOTS, { recursive: true });
  await page.screenshot({ path: SHOTS + "/" + name + ".png" });
};
const KEY = "test-key";
const DAY = "pl28";
const DEFS = [
  { id: "pl27", date: "2027-04-09", name_ja: "", name_en: "Yesterday stamp", place: "Old quarter", motif: "lamp", ink: "ai", shape: "round" },
  { id: DAY, date: D10, name_ja: "", name_en: "Test stamp", place: "Test quarter", motif: "tower", ink: "shu", shape: "round" },
  { id: "iss", date: "", name_ja: "", name_en: "Issued", place: "", motif: "crest", ink: "shu", shape: "round" },
];
const NOW = clock("13:52");

async function ready(page, { storage = { "peru.where": "on" }, dayAt = P, backend = null } = {}) {
  const be = backend || whereBackend({ nowMs: NOW });
  for (const d of DEFS) be.fake.tables.StampDefs.push({ ...d });
  for (const r of be.fake.tables.Days) if (r.date === D10) Object.assign(r, { lat: String(dayAt.lat), lng: String(dayAt.lng) });
  await open(page, { backend: be, nowMs: NOW, tab: "days", storage });
  await until(() => page.evaluate(() => document.querySelectorAll("#rail .tk").length > 0), "the checks draw");
  return be;
}
const asked = (page) => until(() => page.evaluate(() => window.__geoCalls.length > 0), "the phone was asked");
async function openBook(page) {
  await page.click("#stampBtn");
  await until(() => page.evaluate(() => {
    const b = document.getElementById("book");
    return b.classList.contains("is-open") && Math.abs(b.getBoundingClientRect().bottom - innerHeight) < 1;
  }), "the belt opens");
}
const cell = (id) => '#bookGrid .bk-cell[data-def="' + id + '"]';
const idle = (page) => page.evaluate(() => globalThis.__matTest.store.idle());
const presses = (be) => be.requests.filter((r) => r.action === "pressStamp").map((r) => r.args);
async function pressAndHold(page, id) {
  await page.click(cell(id));
  await until(() => page.evaluate((s) => !!document.querySelector(s + ' .bk-well[class*="m-"]'), cell(id)), "the pattern is woven");
  await idle(page);
}
// The row's status line, its name for a screen reader, and the held-up words.
const caption = (page, id) => page.evaluate((s) => {
  const c = document.querySelector(s + " .bk-cap span");
  return { status: c.textContent, label: document.querySelector(s).getAttribute("aria-label") };
}, cell(id));
async function heldUp(page, id, be = null) {
  // A tap just after a press is not a hold (two quick taps press once).
  if (be) await advance(page, be, 3000);
  await page.click(cell(id));
  await until(() => page.locator("#book .bk-look").count().then((n) => n === 1), "held up");
  const inLine = await page.evaluate(() => {
    const i = document.querySelector("#book .bk-lt i.bk-in");
    return i ? i.outerHTML : null;
  });
  return inLine;
}
async function clean(page, backend, pos) {
  assert.deepEqual(await leaks(page, backend, pos, { latOnly: !!pos }), [], "the phone's position is in no request and no storage");
  assert.equal(await page.evaluate(() => window.__geoWatch), 0, "never watchPosition");
}

const IN_LINE = '<i class="bk-in">woven in Test quarter</i>';

module.exports = [
  {
    name: "woven in within 1.6 km of the day's place: here: true and nothing else; the status says on the spot and the held-up line",
    async run({ page }) {
      await geoStub(page);
      const be = await ready(page);
      await asked(page);
      await page.waitForTimeout(200);
      await openBook(page);
      await pressAndHold(page, DAY);
      assert.deepEqual(presses(be).map((a) => Object.keys(a).sort()), [["at", "def", "here", "seed"]]);
      assert.equal(presses(be)[0].here, true);
      const got = await caption(page, DAY);
      assert.match(got.status, /^Woven in \d\d:\d\d · on the spot$/);
      assert.equal(got.label, "Apr 10, Test stamp, woven in, on the spot. Hold it up.");
      await shot(page, "stamp-marked");
      assert.equal(await heldUp(page, DAY, be), IN_LINE);
      await shot(page, "stamp-marked-held");
      await clean(page, be);
    },
  },
  {
    name: "within 1.6 km of one of the day's stops but not of the day's place: the same mark",
    async run({ page }) {
      await geoStub(page);
      const be = await ready(page, { dayAt: off(P, 9000, 0) });
      await asked(page);
      await page.waitForTimeout(200);
      await openBook(page);
      await pressAndHold(page, DAY);
      assert.equal(presses(be)[0].here, true);
      assert.match((await caption(page, DAY)).status, /· on the spot$/);
      await clean(page, be);
    },
  },
  ...[
    ["elsewhere (10 km away)", { lat: 41.990061, lng: -87.580021 }, { "peru.where": "on" }],
    ["off", {}, { "peru.where": "off" }],
    ["stale", { ageMs: 200000 }, { "peru.where": "on" }],
    ["rough", { accuracy: 400 }, { "peru.where": "on" }],
  ].map(([tag, stub, storage], i) => ({
    name: "woven in " + tag + ": no mark, and the request has no here",
    async run({ page }) {
      await geoStub(page, stub);
      const be = await ready(page, { storage });
      if (storage["peru.where"] === "on") await asked(page);
      await page.waitForTimeout(200);
      await openBook(page);
      await pressAndHold(page, DAY);
      assert.equal(presses(be).length, 1, "the press is never held up");
      assert.equal("here" in presses(be)[0], false);
      const got = await caption(page, DAY);
      assert.match(got.status, /^Woven in \d\d:\d\d$/);
      assert.equal(got.label, "Apr 10, Test stamp, woven in. Hold it up.");
      if (i === 1) await shot(page, "stamp-unmarked");
      assert.equal(await heldUp(page, DAY, be), null);
      if (i === 1) await shot(page, "stamp-unmarked-held");
      await clean(page, be, stub.lat ? stub : undefined);
    },
  })),
  {
    name: "the belt's own pattern never carries the mark",
    async run({ page }) {
      await geoStub(page);
      const be = await ready(page);
      await asked(page);
      await page.waitForTimeout(200);
      await openBook(page);
      await pressAndHold(page, "iss");
      assert.equal("here" in presses(be)[0], false);
      assert.equal(await heldUp(page, "iss", be), null);
      await clean(page, be);
    },
  },
  {
    name: "another phone shows the mark after its load; undo in History lifts the pattern as before",
    async run({ page }) {
      const be = whereBackend({ nowMs: NOW });
      for (const d of DEFS) be.fake.tables.StampDefs.push({ ...d });
      assert.equal((await be.fake({ key: KEY, actor: "Mo", action: "pressStamp", args: { def: DAY, at: new Date(NOW - 600000).toISOString(), seed: 4242, here: true } })).ok, true);
      be.fake.tables.StampDefs.length = 0;
      await geoStub(page, { mode: "none" });
      await ready(page, { backend: be });
      await openBook(page);
      assert.match((await caption(page, DAY)).status, /· on the spot$/, "marked, from the Sheet");
      await page.click("#bookDone");
      await page.click("#youBtn");
      await page.click("#setHist");
      await until(() => page.locator("#tape .tp-row button.tp-undo").count().then((n) => n >= 1), "the tape shows");
      await page.click("#tape .tp-row button.tp-undo");
      await until(() => page.locator("#tape .tp-row.is-undone").count().then((n) => n === 1), "undone");
      await page.click("#histDone");
      await openBook(page);
      assert.equal(await page.locator(cell(DAY) + ' .bk-well[class*="m-"]').count(), 0, "the row is bare threads");
      assert.ok((await text(page, cell(DAY) + " .bk-cap")).includes("Test quarter"));
      assert.equal(/on the spot/.test(await text(page, cell(DAY) + " .bk-cap")), false);
      assert.deepEqual(await leaks(page, be), []);
    },
  },
];
