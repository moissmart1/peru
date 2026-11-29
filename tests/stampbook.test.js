/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// The belt without a screen: when a pattern is open (in Lima time,
// whatever zone the phone is in), the eleven patterns, and the small texts.
// Every definition here is invented.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOTIFS, windowOf, stateOf, countText, usableDefs, spanText, lockedLine, tripClock, tripDate, summary } from "../js/stampbook.js";

const D1 = { id: "d1", date: "2030-01-05", name_ja: "試験", name_en: "Testville", place: "Test Hall", motif: "lantern", ink: "shu", shape: "round" };
const D2 = { id: "d2", date: "2030-01-06", name_ja: "二", name_en: "Second", place: "Second Place", motif: "tower", ink: "ai", shape: "square" };
const ISS = { id: "iss", date: "", name_ja: "発行", name_en: "Issued", place: "", motif: "crest", ink: "shu", shape: "round" };
const DEFS = [D1, D2, ISS];
const OPENS = Date.UTC(2030, 0, 5, 5); // 00:00 Jan 5 in Lima

// The same checks in this process and in one whose zone is Tokyo's.
function checks() {
  assert.equal(stateOf(D1, DEFS, [], OPENS), "open");
  assert.equal(stateOf(D1, DEFS, [], OPENS - 1), "soon");
  assert.equal(stateOf(D1, DEFS, [], Date.UTC(2030, 0, 6, 8) - 1), "open");
  assert.equal(stateOf(D1, DEFS, [], Date.UTC(2030, 0, 6, 8)), "missed");
  assert.equal(stateOf(D1, DEFS, ["d1"], Date.UTC(2030, 0, 6, 8)), "have", "a stamp you hold stays held");
  assert.deepEqual(windowOf(D1, DEFS), { opens: OPENS, closes: Date.UTC(2030, 0, 6, 8) });
  assert.deepEqual(windowOf(ISS, DEFS), { opens: 0, closes: Date.UTC(2030, 0, 7, 8) });
}

test("stateOf: open from 00:00 Lima time on the date, missed at 03:00 the next day", () => checks());

// (Toronto and Lima share UTC−5 in January, so the other phone here is in Tokyo.)
test("stateOf does not depend on the phone's zone (a phone on Tokyo time)", () => {
  const src = `
    import assert from "node:assert/strict";
    import { stateOf, windowOf, tripDate } from ${JSON.stringify(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "js", "stampbook.js"))};
    assert.notEqual(new Date(2030, 0, 5).getTimezoneOffset(), 300, "the phone is not on Lima time");
    const D1 = ${JSON.stringify(D1)}, DEFS = ${JSON.stringify(DEFS)};
    const OPENS = Date.UTC(2030, 0, 5, 5);
    assert.equal(stateOf(D1, DEFS, [], OPENS), "open");
    assert.equal(stateOf(D1, DEFS, [], OPENS - 1), "soon");
    assert.equal(stateOf(D1, DEFS, [], Date.UTC(2030, 0, 6, 8)), "missed");
    // 12:00 in Tokyo on Jan 5 is still 22:00 on Jan 4 in Lima.
    assert.equal(tripDate(Date.UTC(2030, 0, 5, 3)), "2030-01-04");
    assert.equal(stateOf(D1, DEFS, [], Date.UTC(2030, 0, 5, 3)), "soon");
    // 00:30 in Tokyo on Jan 6 is 10:30 on Jan 5 in Lima: open.
    assert.equal(tripDate(Date.UTC(2030, 0, 5, 15, 30)), "2030-01-05");
    assert.equal(stateOf(D1, DEFS, [], Date.UTC(2030, 0, 5, 15, 30)), "open");
  `;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", src], { env: { ...process.env, TZ: "Asia/Tokyo" }, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
});

test("stateOf: the issue stamp is open from the start until the last day closes; a bad date is never open", () => {
  assert.equal(stateOf(ISS, DEFS, [], 1), "open");
  assert.equal(stateOf(ISS, DEFS, [], Date.UTC(2030, 0, 7, 8) - 1), "open");
  assert.equal(stateOf(ISS, DEFS, [], Date.UTC(2030, 0, 7, 8)), "missed");
  assert.equal(stateOf({ id: "x", date: "someday" }, DEFS, [], Date.UTC(2030, 0, 5)), "soon");
  assert.equal(stateOf(ISS, [ISS], [], 4e12), "open", "no day stamps: it does not close");
});

test("stateOf takes who holds what as ids, stamps or a set", () => {
  assert.equal(stateOf(D1, DEFS, [{ def: "d1", who: "Mo" }], 0), "have");
  assert.equal(stateOf(D1, DEFS, new Set(["d1"]), 0), "have");
  assert.equal(stateOf(D1, DEFS, [{ def: "d2" }], 0), "soon");
  assert.equal(stateOf(D1, DEFS, undefined, 0), "soon");
});

test("countText", () => {
  assert.equal(countText(3, 12), "3 of 12");
  assert.equal(countText(0, 12), "0 of 12");
});

test("usableDefs: day patterns by date, the belt's own last; a repeat, no id or a bad date is left out", () => {
  const got = usableDefs([ISS, D2, { id: "", date: "2030-01-01" }, D1, { ...D1, name_en: "again" }, { id: "bad", date: "next week" }, null, "x", { id: "x2", date: "2030-02-30" }]);
  assert.deepEqual(got.map((d) => d.id), ["d1", "d2", "iss"]);
  assert.deepEqual(usableDefs(undefined), []);
  assert.deepEqual(usableDefs([]), []);
});

test("spanText comes from the definitions", () => {
  assert.equal(spanText(DEFS), "2030.01.05 → 01.06");
  assert.equal(spanText([D1]), "2030.01.05");
  assert.equal(spanText([ISS]), "");
});

test("lockedLine and Lima clock text", () => {
  assert.equal(lockedLine(D2, "soon"), "Jan 6 opens on the day.");
  assert.equal(lockedLine(D1, "missed"), "Jan 5 has closed.");
  assert.equal(lockedLine(ISS, "missed"), "The belt has closed.");
  assert.equal(tripClock(Date.UTC(2030, 0, 6, 0, 2)), "19:02");
  assert.equal(tripClock(Date.UTC(2030, 0, 6, 5, 5)), "00:05");
  assert.equal(tripDate(Date.UTC(2030, 0, 6, 5, 5)), "2030-01-06");
  assert.equal(tripDate(Date.UTC(2030, 0, 6, 4, 55)), "2030-01-05");
});

test("summary: the count, and today's stamp only while it is open and not yet pressed", () => {
  const s = { stampDefs: DEFS, stamps: [{ def: "d2", who: "Alecco" }, { def: "iss", who: "Mo" }, { def: "d1", who: "Mo", gone: true }], me: "Mo" };
  const noon5 = Date.UTC(2030, 0, 5, 17); // noon in Lima on Jan 5
  assert.deepEqual(summary(s, noon5), { total: 3, n: 1, openToday: "2030-01-05" });
  // pressed: no line any more
  assert.equal(summary({ ...s, stamps: [{ def: "d1", who: "Mo" }] }, noon5).openToday, "");
  // another person's press is not mine
  assert.equal(summary({ ...s, stamps: [{ def: "d1", who: "Alecco" }] }, noon5).openToday, "2030-01-05");
  // 02:00 on Jan 6 in Lima: Jan 5 is still open (grace) but today is Jan 6
  assert.equal(summary(s, Date.UTC(2030, 0, 6, 7)).openToday, "2030-01-06");
  // a day with no stamp, before the trip, after it
  assert.equal(summary(s, Date.UTC(2029, 5, 1)).openToday, "");
  assert.equal(summary(s, Date.UTC(2030, 0, 8)).openToday, "");
  // nothing defined: nothing to show
  assert.deepEqual(summary({ stampDefs: [], stamps: [], me: "Mo" }, noon5), { total: 0, n: 0, openToday: "" });
  assert.deepEqual(summary({}, noon5), { total: 0, n: 0, openToday: "" });
});

test("MOTIFS: the two woven bands in turn, each drawn as a cell fill in css/stampbook.css from its variable in css/base.css", async () => {
  const fs = await import("node:fs");
  const base = fs.readFileSync(new URL("../css/base.css", import.meta.url), "utf8");
  const book = fs.readFileSync(new URL("../css/stampbook.css", import.meta.url), "utf8");
  assert.deepEqual(MOTIFS, ["qenqo", "dia"]);
  for (const name of MOTIFS) {
    assert.ok(base.includes("--m-" + name + ':url("data:image/svg+xml,'), name + " is a band in base.css");
    assert.ok(book.includes(".bk-well.m-" + name + "{background:var(--m-" + name + ")"), name + " fills a cell");
  }
});
