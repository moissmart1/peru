import test from "node:test";
import assert from "node:assert/strict";
import { rng } from "../js/stamp.js";
import { remindText, sentCents } from "../js/views/slip.js";

test("rng is deterministic and stays between 0 and 1", () => {
  const a = rng(7);
  const b = rng(7);
  const first = [a(), a(), a()];
  assert.deepEqual([b(), b(), b()], first);
  for (const v of first) assert.ok(v >= 0 && v < 1, String(v));
  assert.notDeepEqual([rng(8)(), rng(8)(), rng(8)()], first);
});

test("Remind says who, how much and where to send it", () => {
  const people = [{ name: "Mo", etransfer: "mo@example.com" }];
  assert.equal(
    remindText("Mo", { from: "Alecco", to: "Mo", cents: 25030 }, people),
    "Alecco, you owe me $250.30 for the Peru trip. e-Transfer: mo@example.com",
  );
  assert.equal(remindText("Mo", { from: "Alecco", to: "Mo", cents: 25030 }, [{ name: "Mo", etransfer: "" }]), "Alecco, you owe me $250.30 for the Peru trip.");
  assert.equal(remindText("Mo", { from: "Alecco", to: "Mo", cents: 25030 }, []), "Alecco, you owe me $250.30 for the Peru trip.");
});

test("what was sent is read as dollars and cents, on the string", () => {
  assert.equal(sentCents("250"), 25000);
  assert.equal(sentCents("250.3"), 25030);
  assert.equal(sentCents("250.30"), 25030);
  assert.equal(sentCents(" 0.29 "), 29);
  assert.equal(sentCents("100000"), 10000000);
  assert.equal(sentCents("1121.35"), 112135);
  // A decimal comma (some iPhone keypads) and a leading dot.
  assert.equal(sentCents("250,30"), 25030);
  assert.equal(sentCents("250,3"), 25030);
  assert.equal(sentCents(".5"), 50);
  assert.equal(sentCents(",05"), 5);
  for (const bad of ["", ".", ",", "0", "0.00", ",00", "-5", "100000.01", "250.301", "250,301", "2,500", "1,2,3", "1.2,3", "$250", "abc", "1e3", "5.", "5,", "12 3", "Infinity"]) {
    assert.equal(sentCents(bad), null, JSON.stringify(bad));
  }
});

test("the routing sentence says who is paid through whom, from the viewer's side", async () => {
  const { routeSentence } = await import("../js/views/working.js");
  const row = { from: "Mo", to: "Sam", cents: 1000 };
  assert.equal(routeSentence(row, "Alecco", "Mo"), "You pay Sam because you owe Alecco and Alecco owes Sam. Fewer payments, same totals.");
  assert.equal(routeSentence(row, "Alecco", "Sam"), "Mo pays you because Mo owes Alecco and Alecco owes you. Fewer payments, same totals.");
  assert.equal(routeSentence(row, "Alecco", "Alecco"), "Mo pays Sam because Mo owes you and you owe Sam. Fewer payments, same totals.");
  assert.equal(routeSentence(row, "others", "Mo"), "You pay Sam to cover what the others owe. Fewer payments, same totals.");
});

test("the working: paid, share, sent, and received only when not zero", async () => {
  const { workingLines } = await import("../js/views/working.js");
  const w = { paid: 0, share: 1000, sent: 0, received: 0 };
  assert.deepEqual(workingLines("Mo", w, "Mo").map((l) => l.label), ["You paid", "Your share came to", "Already sent"]);
  const other = workingLines("Alecco", { ...w, received: 400 }, "Mo");
  assert.deepEqual(other.map((l) => [l.label, l.cents]), [["Alecco paid", 0], ["Alecco’s share came to", 1000], ["Already sent", 0], ["Already received", 400]]);
  assert.equal(other[0].paid, true);
});
