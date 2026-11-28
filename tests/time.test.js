import test from "node:test";
import assert from "node:assert/strict";
import { tripDay, defaultRingDay, newId, tripDate, tripClock } from "../js/time.js";

const trip = { start: "2027-04-08", end: "2027-04-18", tz: "America/Lima" };
const BEFORE = Date.UTC(2027, 2, 13, 11);
const DURING = Date.UTC(2027, 3, 10, 8); // 03:00 Apr 10 in Lima
const AFTER = Date.UTC(2027, 3, 19, 5); // 00:00 Apr 19 in Lima

test("tripDay is pre before the trip", () => {
  assert.equal(tripDay(trip, BEFORE), "pre");
});

test("tripDay is the Lima date during the trip", () => {
  assert.equal(tripDay(trip, DURING), "2027-04-10");
});

test("tripDay is post once Lima has passed the last day", () => {
  assert.equal(tripDay(trip, AFTER), "post");
});

test("tripDay counts the first and last day as inside the trip", () => {
  assert.equal(tripDay(trip, Date.UTC(2027, 3, 8, 5)), "2027-04-08"); // 00:00 Apr 8 Lima
  assert.equal(tripDay(trip, Date.UTC(2027, 3, 8, 4, 59)), "pre"); // 23:59 Apr 7 Lima
  assert.equal(tripDay(trip, Date.UTC(2027, 3, 19, 4, 59)), "2027-04-18"); // 23:59 Apr 18 Lima
  assert.equal(tripDay(trip, Date.UTC(2027, 3, 19, 5)), "post"); // 00:00 Apr 19 Lima
});

test("defaultRingDay is pre before, today during and the last day after the trip", () => {
  assert.equal(defaultRingDay(trip, BEFORE), "pre");
  assert.equal(defaultRingDay(trip, DURING), "2027-04-10");
  assert.equal(defaultRingDay(trip, AFTER), "2027-04-18");
});

test("newId gives 20 letters and digits that pass the backend's id rule", () => {
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const id = newId();
    assert.match(id, /^[A-Za-z0-9]{20}$/);
    assert.match(id, /^[A-Za-z0-9][A-Za-z0-9_-]{7,39}$/);
    seen.add(id);
  }
  assert.equal(seen.size, 500);
});

test("tripDay always judges on the trip's own calendar, whatever tz the trip object carries", () => {
  assert.equal(tripDay({ ...trip, tz: "Asia/Tokyo" }, DURING), "2027-04-10");
  assert.equal(tripDay({ start: trip.start, end: trip.end }, DURING), "2027-04-10");
});

test("tripDate and tripClock: the trip's day and time of an instant, at UTC−5", () => {
  assert.equal(tripDate(Date.UTC(2027, 3, 10, 4, 59)), "2027-04-09");
  assert.equal(tripDate(Date.UTC(2027, 3, 10, 5, 0)), "2027-04-10");
  assert.equal(tripClock(Date.UTC(2027, 3, 10, 18, 2)), "13:02");
  assert.equal(tripClock(Date.UTC(2027, 3, 14, 4, 30)), "23:30");
  assert.equal(tripDate(Date.UTC(2027, 3, 14, 4, 30)), "2027-04-13");
});
