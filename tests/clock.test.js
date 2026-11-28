import test from "node:test";
import assert from "node:assert/strict";
import { createClock } from "../js/clock.js";
import { nowIn } from "../js/plan.js";

test("the demo clock starts at 07:00 on the chosen day, runs fast and holds at 23:30", () => {
  let real = 1000;
  const told = [];
  const clock = createClock({ now: () => real, getTz: () => "America/Lima" });
  clock.subscribe(() => told.push(clock.demoDay()));
  assert.equal(clock.now(), 1000);
  clock.start("2027-04-10");
  assert.deepEqual(nowIn("America/Lima", clock.now()), { date: "2027-04-10", minutes: 420 });
  real += 30000; // 30 real seconds is one trip hour
  assert.equal(nowIn("America/Lima", clock.now()).minutes, 480);
  real += 3600000;
  assert.deepEqual(nowIn("America/Lima", clock.now()), { date: "2027-04-10", minutes: 23 * 60 + 30 });
  clock.stop();
  assert.equal(clock.now(), real);
  assert.deepEqual(told, ["2027-04-10", null]);
});

test("holding is true only once a demo has reached its end of day", () => {
  let t = Date.parse("2027-03-14T02:00:00Z");
  const clock = createClock({ now: () => t, getTz: () => "America/Lima" });
  assert.equal(clock.holding(), false, "no demo");
  clock.start("2027-04-10");
  assert.equal(clock.holding(), false);
  t += 4 * 60000;
  assert.equal(clock.holding(), false);
  t += 5 * 60000;
  assert.equal(clock.holding(), true);
  clock.stop();
  assert.equal(clock.holding(), false);
});
