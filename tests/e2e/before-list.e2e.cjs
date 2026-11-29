// The Before list, look K: slips hanging from the rail, soonest first, two to a
// rail; the spike under them. Every name, date and note is made up.

const assert = require("node:assert/strict");
const { until, visible, text } = require("./helpers.cjs");
const { ROWS, makeBook, openBefore, shot, whoText, slip, spiked, railIds, spikeIds } = require("./before-fixture.cjs");

const cls = (page, sel) => page.locator(sel).first().getAttribute("class");
const noSideways = (page) => page.evaluate(() => ({ doc: document.documentElement.scrollWidth <= innerWidth, view: [...document.querySelectorAll(".view.is-active")].every((v) => v.scrollWidth <= v.clientWidth + 1) }));
// Nothing in the list is cut off to the right of its view or past the screen's edge.
const inside = (page) =>
  page.evaluate(() => {
    const view = document.querySelector("#vBefore").getBoundingClientRect();
    return [...document.querySelectorAll("#before .bf-t, #before .bf-slip, #before .bf-foot, #before .bf-bar")].every((n) => {
      const r = n.getBoundingClientRect();
      return r.left >= view.left - 1 && r.right <= view.right + 1;
    });
  });

module.exports = [
  {
    name: "the rail: soonest first, two to a rail, the undated one last; the count in words",
    async run({ page }) {
      await openBefore(page, await makeBook());
      assert.deepEqual(await railIds(page), ["1", "2", "3", "4", "5", "6"]);
      assert.equal(await page.locator("#bfOpen .bf-rail").count(), 3);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("#bfOpen .bf-row")].map((r) => r.children.length)), [2, 2, 2]);
      assert.equal(await text(page, "#bfCount"), "6 on the rail · 25 days to go");
      assert.equal(await text(page, "#bfTitle"), "Before we go");
      assert.equal(await text(page, "#bfOpen .bf-hang[data-id='6'] .bf-due"), "No date");
      assert.equal(await text(page, "#bfOpen .bf-hang[data-id='1'] .bf-n"), "Made-up rooftop table");
      assert.equal(await text(page, "#bfOpen .bf-hang[data-id='1'] .bf-top"), "#1To book");
      await shot(page, "01-list-mixed-390x844");
    },
  },
  {
    name: "tone and word per status; red only within 3 days; who is on it",
    async run({ page }) {
      await openBefore(page, await makeBook());
      assert.match(await cls(page, "#bfOpen [data-id='2'] .bf-t"), /\bpink\b/);
      assert.equal(await text(page, "#bfOpen [data-id='2'] .bf-top span"), "Decide");
      assert.match(await cls(page, "#bfOpen [data-id='3'] .bf-t"), /\bwhite\b/);
      assert.equal(await text(page, "#bfOpen [data-id='3'] .bf-top span"), "Pending");
      assert.doesNotMatch(await cls(page, "#bfOpen [data-id='1'] .bf-t"), /pink|white/, "yellow is plain");
      // Due in 2 days is red; in 4 days is not.
      assert.match(await cls(page, "#bfOpen [data-id='1'] .bf-due"), /\bsoon\b/);
      assert.doesNotMatch(await cls(page, "#bfOpen [data-id='2'] .bf-due"), /\bsoon\b/);
      assert.equal(await text(page, "#bfOpen [data-id='1'] .bf-due"), "by Tue Mar 16in 2 days");
      assert.equal(await whoText(page, "#bfOpen [data-id='4'] .bf-who"), "Alecco’s on it");
      assert.equal(await whoText(page, "#bfOpen [data-id='5'] .bf-who"), "You’re on it");
      assert.equal(await page.locator("#bfOpen [data-id='1'] .bf-who").count(), 0, "nobody on it: no line");
      assert.equal(await page.locator("#bfOpen [data-id='1'] .bf-t").getAttribute("aria-label"), "1. Made-up rooftop table. To book. by Tue Mar 16 · in 2 days.");
      assert.equal(await page.locator("#bfOpen [data-id='5'] .bf-t").getAttribute("aria-label"), "5. Made-up museum timed entry. To book. by Sat Mar 27 · in 13 days. You’re on it.");
      assert.equal(await page.locator("#bfOpen [data-id='2'] .bf-t").getAttribute("aria-label"), "2. Made-up city pass? Decide. by Thu Mar 18 · in 4 days.");
    },
  },
  {
    name: "a late item is first on the rail, in red, with its days late",
    async run({ page }) {
      const rows = [...ROWS, { "#": 9, Item: "Made-up late thing", "Book by": "2027-03-12", Status: "To book" }];
      await openBefore(page, await makeBook({ rows }));
      assert.equal((await railIds(page))[0], "9");
      assert.match(await cls(page, "#bfOpen [data-id='9'] .bf-due"), /\bsoon\b/);
      assert.equal(await text(page, "#bfOpen [data-id='9'] .bf-due"), "was due Fri Mar 12" + "2 days late");
    },
  },
  {
    name: "the row of cells under the title: one per item in number order, a booked one a green ✓; past twelve items, rows of eight; gone with the trip",
    async run({ page }) {
      const cells = () => page.evaluate(() => { const r = document.getElementById("bfCells"); return { texts: [...r.children].map((i) => i.textContent), set: r.querySelectorAll("i.is-set").length, many: r.classList.contains("is-many"), hidden: r.getAttribute("aria-hidden"), cols: getComputedStyle(r).gridTemplateColumns.split(" ").length }; });
      const backend = await makeBook();
      await openBefore(page, backend);
      assert.deepEqual(await cells(page), { texts: ["1", "2", "3", "4", "5", "6", "✓", "✓"], set: 2, many: false, hidden: "true", cols: 8 });
    },
  },
  {
    name: "with thirteen items the cells wrap into rows of eight",
    async run({ page }) {
      const rows = [...ROWS, ...[9, 10, 11, 12, 13].map((n) => ({ "#": n, Item: "Made-up extra " + n, Status: "To book" }))];
      await openBefore(page, await makeBook({ rows }));
      const r = await page.evaluate(() => { const c = document.getElementById("bfCells"), i = [...c.children]; return { n: i.length, many: c.classList.contains("is-many"), texts: i.map((x) => x.textContent), cols: getComputedStyle(c).gridTemplateColumns.split(" ").length, rows: new Set(i.map((x) => Math.round(x.getBoundingClientRect().top))).size }; });
      assert.deepEqual(r, { n: 13, many: true, texts: ["1", "2", "3", "4", "5", "6", "✓", "✓", "9", "10", "11", "12", "13"], cols: 8, rows: 2 });
    },
  },
  {
    name: "a refused key takes the trip off: the row of cells is emptied with the rest",
    async run({ page }) {
      const backend = await makeBook();
      await openBefore(page, backend);
      assert.equal(await page.evaluate(() => document.getElementById("bfCells").children.length), 8);
      backend.failWith = "bad_key";
      await page.evaluate(() => globalThis.__matTest.store.checkRev().catch(() => {}));
      await until(() => page.evaluate(() => globalThis.__matTest.store.state.status === "nokey"), "the trip is taken off");
      await until(() => page.evaluate(() => document.getElementById("bfCells").children.length === 0), "the cells go too");
    },
  },
  {
    name: "the spike holds the two booked slips with their prints; the print says who and when",
    async run({ page }) {
      await openBefore(page, await makeBook());
      assert.equal(await text(page, "#bfSpikeH"), "Booked · 2 booked");
      assert.deepEqual(await spikeIds(page), ["7", "8"], "ticked ones newest first, then those booked in the planner");
      assert.equal(await text(page, "#bfDone [data-id='7'] .tclock"), "Booked Mar 11 · Mo");
      assert.equal(await text(page, "#bfDone [data-id='8'] .tclock"), "Booked in the planner");
      assert.equal(await page.locator("#bfDone [data-id='7'] .bf-slip").getAttribute("aria-label"), "Made-up river cruise. Booked by Mo, Mar 11.");
      assert.equal(await page.locator("#bfDone [data-id='8'] .bf-slip").getAttribute("aria-label"), "Made-up flights. Booked in the planner.");
      // The planner has not been updated for #7 yet? It has: the fake wrote Booked, so no small line.
      assert.equal(await page.locator("#bfDone small").count(), 0);
      assert.equal(await visible(page, "#bfMore"), false);
      assert.equal(await visible(page, "#bfEmpty"), false);
    },
  },
  {
    name: "more than three booked: the newest three and 'and N more under these', which opens and folds again on coming back",
    async run({ page }) {
      const rows = [{ "#": 1, Item: "Made-up open one", Status: "To book" }, ...[2, 3, 4, 5, 6].map((n) => ({ "#": n, Item: "Made-up booked " + n, Status: "Booked" }))];
      await openBefore(page, await makeBook({ rows, ticked: false, claims: false }));
      assert.equal((await spikeIds(page)).length, 3);
      assert.equal(await text(page, "#bfMore"), "and 2 more under these");
      assert.equal(await text(page, "#bfSpikeH"), "Booked · 5 booked");
      await page.locator("#bfMore").click();
      assert.equal((await spikeIds(page)).length, 5);
      assert.equal(await text(page, "#bfMore"), "Show fewer");
      assert.equal(await page.locator("#bfMore").getAttribute("aria-expanded"), "true");
      // Away and back: folded again.
      await page.locator('#nav button[data-tab="days"]').click();
      await page.locator("#beforeBtn").click();
      await until(async () => (await spikeIds(page)).length === 3, "the spike is folded again");
      assert.equal(await text(page, "#bfMore"), "and 2 more under these");
      await page.locator("#bfMore").click();
      await page.locator("#bfMore").click();
      assert.equal((await spikeIds(page)).length, 3, "Show fewer folds it");
    },
  },
  {
    name: "nothing left to book: a bare rail, the words, the spike",
    async run({ page }) {
      const rows = [1, 2, 3].map((n) => ({ "#": n, Item: "Made-up booked " + n, Status: "Booked" }));
      await openBefore(page, await makeBook({ rows, ticked: false, claims: false }));
      assert.equal(await text(page, "#bfEmpty"), "Nothing left to book.All 3 are under Booked.");
      assert.equal(await page.locator("#bfOpen .bf-rail").count(), 1);
      assert.equal(await page.locator("#bfOpen .bf-row").count(), 0);
      assert.equal(await text(page, "#bfCount"), "25 days to go");
      await shot(page, "05-nothing-left");
    },
  },
  {
    name: "planner text is text: markup in an item name prints as it is",
    async run({ page }) {
      const name = "<img src=x onerror=window.__hit=1><b>bold</b>";
      const rows = [{ "#": 1, Item: name, Notes: "<i>note</i>", Status: "To book", "Booking link": "javascript:alert(1)" }];
      await openBefore(page, await makeBook({ rows, ticked: false, claims: false }));
      assert.equal(await text(page, "#bfOpen .bf-n"), name);
      assert.equal(await page.locator("#before img, #before b:not(.bf-top b):not(.bf-due b)").count(), 0, "nothing in the list became markup");
      assert.equal(await page.evaluate(() => window.__hit), undefined);
    },
  },
  {
    name: "a sync while a slip has focus keeps the same node and the focus",
    async run({ page }) {
      await openBefore(page, await makeBook());
      await page.locator("#bfOpen [data-id='2'] .bf-t").focus();
      await page.evaluate(() => {
        window.__node = document.querySelector("#bfOpen [data-id='2'] .bf-t");
      });
      await page.evaluate(() => globalThis.__matTest.store.syncTodos({ force: true }));
      await page.evaluate(() => globalThis.__matTest.store.refresh());
      assert.equal(await page.evaluate(() => document.querySelector("#bfOpen [data-id='2'] .bf-t") === window.__node), true, "the slip was not replaced");
      assert.equal(await page.evaluate(() => document.activeElement === window.__node), true, "and it kept focus");
    },
  },
  {
    name: "at 320x568 nothing overflows; a long name wraps and the status is cut",
    viewport: { width: 320, height: 568 },
    async run({ page }) {
      const rows = [{ "#": 1, Item: "Made-up extraordinarily-long-unbroken-name-for-a-rooftop-table-booking", Status: "Pending: waiting on the restaurant to confirm a time", "Book by": "2027-03-16" }, ...ROWS.slice(1)];
      await openBefore(page, await makeBook({ rows }));
      assert.deepEqual(await noSideways(page), { doc: true, view: true });
      assert.equal(await inside(page), true);
      const w = await page.locator("#bfOpen [data-id='2'] .bf-t").evaluate((n) => n.getBoundingClientRect().width);
      assert.ok(w > 120 && w < 160, "a slip is about 137 px wide: " + w);
      await shot(page, "09-list-320x568");
    },
  },
  {
    name: "at 390x844 nothing overflows",
    async run({ page }) {
      await openBefore(page, await makeBook());
      assert.deepEqual(await noSideways(page), { doc: true, view: true });
      assert.equal(await inside(page), true);
    },
  },
  {
    name: "held sideways (844x390) nothing overflows",
    viewport: { width: 844, height: 390 },
    async run({ page }) {
      await openBefore(page, await makeBook());
      await shot(page, "10-list-844x390");
      assert.deepEqual(await noSideways(page), { doc: true, view: true });
      assert.equal(await inside(page), true);
    },
  },
  {
    name: "on a computer (1440x900) Before takes the Days pane, Money stays on the right",
    viewport: { width: 1440, height: 900 },
    mobile: false,
    async run({ page }) {
      await openBefore(page, await makeBook());
      assert.deepEqual(await noSideways(page), { doc: true, view: true });
      const box = await page.evaluate(() => {
        const b = document.querySelector("#vBefore").getBoundingClientRect();
        const m = document.querySelector("#vMoney").getBoundingClientRect();
        return { beforeRight: b.right, moneyLeft: m.left, moneyShown: document.querySelector("#vMoney").classList.contains("is-active") };
      });
      assert.ok(box.beforeRight <= box.moneyLeft + 1, "the panes do not overlap");
      await shot(page, "11-list-1440x900");
      assert.equal(box.moneyShown, true);
      assert.equal(await inside(page), true);
    },
  },
];
