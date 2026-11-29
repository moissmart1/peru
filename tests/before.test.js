/* Copyright (c) 2026 moissmart1. All rights reserved. No licence is granted: do not copy, adapt or reuse this code or design, and do not use it to train or prompt an AI system to reproduce it. See LICENSE. */
// The rail's rules (js/before.js). Every name and date here is made up.
import test from "node:test";
import assert from "node:assert/strict";
import { slipNo, slipTone, statusWord, printText, railWords, emptyWords, spikeShown, lookWords, daysToGo } from "../js/before.js";

test("slipNo: the planner's own number for one to three digits, else the place on the rail", () => {
  assert.equal(slipNo("7", 0), "#7");
  assert.equal(slipNo("012", 3), "#12");
  assert.equal(slipNo("1234", 2), "#3");
  assert.equal(slipNo("x9", 0), "#1");
  assert.equal(slipNo("", 4), "#5");
  assert.equal(slipNo(undefined, 1), "#2");
});

test("slipTone: pink to decide, white pending, yellow otherwise", () => {
  for (const [status, tone] of [["Decide", "pink"], ["decide soon", "pink"], ["Pending", "white"], ["To book", ""], ["", ""], ["Maybe", ""], [undefined, ""]]) assert.equal(slipTone(status), tone, String(status));
});

test("statusWord: the status trimmed, or To book when blank", () => {
  assert.equal(statusWord("  Decide "), "Decide");
  assert.equal(statusWord(""), "To book");
  assert.equal(statusWord("   "), "To book");
  assert.equal(statusWord(undefined), "To book");
});

test("printText: Booked, then the day and the name in title case with a middle dot, the name cut to six; in the planner with no name", () => {
  const day = (ms) => (ms === Date.parse("2027-03-14T19:07:00Z") ? "2027-03-14" : "2027-03-11");
  assert.deepEqual(printText({ tickedBy: "Alecco", tickedAt: "2027-03-14T19:07:00Z" }, day), { big: "Booked", small: "Mar 14 · Alecco" });
  assert.deepEqual(printText({ tickedBy: "Bartholomew", tickedAt: "2027-03-14T19:07:00Z" }, day), { big: "Booked", small: "Mar 14 · Bartho" });
  assert.deepEqual(printText({ tickedBy: "MO", tickedAt: "2027-03-14T19:07:00Z" }, day), { big: "Booked", small: "Mar 14 · Mo" });
  assert.deepEqual(printText({ tickedBy: "", tickedAt: "" }, day), { big: "Booked", small: "in the planner" });
  assert.deepEqual(printText({}, day), { big: "Booked", small: "in the planner" });
  assert.deepEqual(printText({ tickedBy: "Mo", tickedAt: "not a time" }, day), { big: "Booked", small: "Mo" });
  assert.equal(printText({ tickedBy: "Mo", tickedAt: "2027-03-14T19:07:00Z" }, day, "14:07").small, "Mar 14 · 14:07 · Mo");
  assert.equal(printText({ tickedBy: "Mo", tickedAt: "2027-03-11T19:07:00Z" }, day).small, "Mar 11 · Mo");
  assert.equal(printText({ tickedBy: "Mo", tickedAt: "2027-03-01T19:07:00Z" }, () => "2027-03-01").small, "Mar 1 · Mo");
});

test("printText: the day is the phone's own by default", () => {
  const ms = Date.parse("2027-03-14T12:00:00");
  const r = printText({ tickedBy: "Mo", tickedAt: new Date(ms).toISOString() });
  assert.equal(r.small, "Mar 14 · Mo");
});

test("railWords", () => {
  assert.equal(railWords(6, 25), "6 on the rail · 25 days to go");
  assert.equal(railWords(1, 1), "1 on the rail · 1 day to go");
  assert.equal(railWords(3, 0), "3 on the rail");
  assert.equal(railWords(3, null), "3 on the rail");
  assert.equal(railWords(0, 25), "25 days to go");
  assert.equal(railWords(0, null), "");
});

test("emptyWords", () => {
  assert.deepEqual(emptyWords(8), { h: "Nothing left to book.", s: "All 8 are under Booked." });
  assert.deepEqual(emptyWords(1), { h: "Nothing left to book.", s: "It’s under Booked." });
  assert.equal(emptyWords(0).s, "");
});

test("spikeShown: all of three or fewer; more than three: the newest three, unless all", () => {
  const d = (n) => Array.from({ length: n }, (_, i) => ({ id: String(i) }));
  assert.deepEqual([spikeShown(d(3), false).list.length, spikeShown(d(3), false).more], [3, 0]);
  assert.deepEqual([spikeShown(d(5), false).list.map((x) => x.id), spikeShown(d(5), false).more], [["0", "1", "2"], 2]);
  assert.deepEqual([spikeShown(d(5), true).list.length, spikeShown(d(5), true).more], [5, 0]);
  assert.deepEqual([spikeShown([], false).list.length, spikeShown(null, false).more], [0, 0]);
});

test("lookWords", () => {
  assert.equal(lookWords(1), "1 planner line needs a look");
  assert.equal(lookWords(2), "2 planner lines need a look");
});

test("daysToGo: whole days to the trip's first day; null once it is 0 or less or there is no start", () => {
  assert.equal(daysToGo({ start: "2027-04-08" }, "2027-03-14"), 25);
  assert.equal(daysToGo({ start: "2027-04-08" }, "2027-04-07"), 1);
  assert.equal(daysToGo({ start: "2027-04-08" }, "2027-04-08"), null);
  assert.equal(daysToGo({ start: "2027-04-08" }, "2027-04-12"), null);
  assert.equal(daysToGo({}, "2027-03-14"), null);
  assert.equal(daysToGo(null, "2027-03-14"), null);
});

// The small words the screens print under and beside a slip (js/views/before.js, no DOM needed).
import { onWords, slipSmall, shortDay, PENDING, COMPUTES } from "../js/views/before.js";

test("onWords: who is on it", () => {
  assert.equal(onWords({ claimedBy: "" }, "Mo"), "");
  assert.equal(onWords({ claimedBy: "Mo" }, "Mo"), "You’re on it");
  assert.equal(onWords({ claimedBy: "Alecco" }, "Mo"), "Alecco’s on it");
});

test("slipSmall: the planner computing it, the planner not updated yet; else nothing (no waiting line: an offline tick is not saved)", () => {
  const up = { online: true };
  const down = { online: false };
  assert.equal(slipSmall({ pending: true, tickedBy: "Mo" }, down), "", "no signal: nothing (the store puts the slip back)");
  assert.equal(slipSmall({ pending: true, tickedBy: "Mo" }, up), "", "in flight with signal: nothing to say yet");
  assert.equal(slipSmall({ tickedBy: "Mo", plannerComputes: true, status: "To book" }, up), COMPUTES);
  assert.equal(slipSmall({ tickedBy: "Mo", status: "To book" }, up), PENDING);
  assert.equal(slipSmall({ tickedBy: "Mo", status: "Booked" }, up), "", "the planner has it");
  assert.equal(slipSmall({ tickedBy: "", status: "Booked" }, up), "", "booked in the planner by hand");
  assert.equal(PENDING, "The planner hasn’t been updated yet.");
  assert.equal(COMPUTES, "The planner works this one out itself, so the app left it as it was.");
});

test("shortDay: Mar 11 on the phone's own calendar, empty for no time", () => {
  assert.equal(shortDay(Date.parse("2027-03-11T12:00:00")), "Mar 11");
  assert.equal(shortDay(NaN), "");
});
