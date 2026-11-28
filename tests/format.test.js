import test from "node:test";
import assert from "node:assert/strict";
import { tripMoney, dollars, typed, dayHead, issuer, pt, clock, sentence, changeText, tripSpan, dayShort, altText } from "../js/format.js";

test("Soles (S/ and a no-break space, never a bare $) and Canadian dollars, from cents", () => {
  assert.equal(tripMoney(14500), "S/\u00A0145.00");
  assert.equal(tripMoney(285000), "S/\u00A02,850.00");
  assert.equal(tripMoney(0), "S/\u00A00.00");
  assert.equal(tripMoney(-1250), "-S/\u00A012.50");
  assert.equal(dollars(13063), "$130.63");
  assert.equal(dollars(5), "$0.05");
  assert.equal(dollars(394901), "$3,949.01");
  assert.equal(dollars(0), "$0.00");
});

test("typed shows the figure as entered", () => {
  assert.equal(typed({ amount: 42, currency: "PEN" }), "S/\u00A042.00");
  assert.equal(typed({ amount: 12.5, currency: "PEN" }), "S/\u00A012.50");
  assert.equal(typed({ amount: 130, currency: "CAD" }), "$130.00");
  assert.equal(typed({ amount: 12.5, currency: "CAD" }), "$12.50");
});

test("dayHead", () => {
  // English only: no Japanese date is worked out any more.
  assert.deepEqual(dayHead("pre", []), { en: "Before the trip", city: "" });
  assert.deepEqual(dayHead("2027-04-09", [{ date: "2027-04-09", city: "West Loop" }]), { en: "Fri Apr 9", city: "West Loop" });
  assert.deepEqual(dayHead("2027-04-08", [{ date: "2027-04-08", city: "" }]), { en: "Thu Apr 8", city: "" });
  assert.deepEqual(dayHead("2027-04-11", []), { en: "Sun Apr 11", city: "" });
});

test("issuer is the first letters of the names in order", () => {
  assert.equal(issuer([{ name: "Mo" }, { name: "Alecco" }]), "MA");
  assert.equal(issuer([{ name: "Mo" }, { name: "Alecco" }, { name: "Sam" }]), "MAS");
});

test("tripSpan", () => {
  assert.equal(tripSpan({ start: "2027-04-08", end: "2027-04-18" }), "Apr 8 to 18");
  assert.equal(tripSpan({ start: "2027-03-23", end: "2027-04-02" }), "Mar 23 to Apr 2");
  assert.equal(tripSpan({ start: "2027-04-10", end: "2027-04-20" }), "Apr 10 to 20");
});

test("pt wraps punctuation in spans", () => {
  assert.equal(pt("S/\u00A01,450.00"), 'S/\u00A01<span class="pt">,</span>450<span class="pt">.</span>00');
  assert.equal(pt("$1.50"), '<span class="pt">$</span>1<span class="pt">.</span>50');
});

test("pt escapes its input before wrapping", () => {
  const out = pt('<script>alert("x")</script> & \'y\'.');
  assert.equal(out, '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;<span class="pt">.</span>');
  assert.ok(!out.includes("<script"));
});

test("clock is the phone's local time", () => {
  const ms = new Date(2026, 11, 12, 13, 20, 59).getTime();
  assert.equal(clock(ms), "13:20");
  assert.equal(clock(new Date(2026, 11, 12, 7, 5).getTime()), "07:05");
});

test("sentence", () => {
  assert.equal(sentence({ kind: "owed", who: "Alecco", cents: 25030 }), "Alecco owes you $250.30.");
  assert.equal(sentence({ kind: "owed", who: null, cents: 57657 }), "You’re owed $576.57.");
  assert.equal(sentence({ kind: "owe", who: "Mo", cents: 28829 }), "You owe Mo $288.29.");
  assert.equal(sentence({ kind: "owe", who: null, cents: 600 }), "You owe $6.00.");
  assert.equal(sentence({ kind: "square", who: null, cents: 0 }), "You’re square.");
  assert.equal(sentence({ kind: "even", who: null, cents: 0 }), "You’re even overall.");
});

test("changeText", () => {
  const dinner = { title: "Dinner", amount: 94.15, currency: "PEN" };
  assert.equal(changeText({ action: "add", kind: "expense", item: dinner }), "Rang up Dinner S/\u00A094.15.");
  assert.equal(changeText({ action: "edit", kind: "expense", item: dinner }), "Changed Dinner.");
  assert.equal(changeText({ action: "delete", kind: "expense", item: dinner }), "Deleted Dinner.");
  assert.equal(changeText({ action: "restore", kind: "expense", item: dinner }), "Brought back Dinner.");
  const pay = { from: "Alecco", to: "Mo", cad: 250 };
  assert.equal(changeText({ action: "stamp", kind: "payment", item: pay }), "Settled $250.00 to Mo.");
  assert.equal(changeText({ action: "unstamp", kind: "payment", item: pay }), "Removed.");
  assert.equal(changeText({ action: "restamp", kind: "payment", item: pay }), "Put back.");
  assert.equal(changeText({ action: "undo", kind: "expense", item: dinner }), "Undone.");
});

test("dayShort is the register's day: weekday and date, or Before", () => {
  assert.equal(dayShort("2027-04-10"), "Sat 10");
  assert.equal(dayShort("2027-04-08"), "Thu 8");
  assert.equal(dayShort("2027-04-18"), "Sun 18");
  assert.equal(dayShort("pre"), "Before");
});

test("changeText for a stop", () => {
  const sky = { title: "Shibuya Sky", date: "2027-04-10" };
  assert.equal(changeText({ action: "add", kind: "stop", item: sky }), "Added Shibuya Sky.");
  assert.equal(changeText({ action: "edit", kind: "stop", item: sky }), "Changed Shibuya Sky.");
  assert.equal(changeText({ action: "delete", kind: "stop", item: sky }), "Removed Shibuya Sky.");
  assert.equal(changeText({ action: "restore", kind: "stop", item: sky }), "Put back Shibuya Sky.");
  assert.equal(changeText({ action: "undo", kind: "stop", item: sky }), "Undone.");
});

test("altText: an altitude in metres with a thousands comma, or nothing at all", () => {
  for (const v of ["", undefined, null, "abc", 0, -5, "0", NaN]) assert.equal(altText(v), "", String(v));
  assert.equal(altText(3399), "3,399 m");
  assert.equal(altText("154"), "154 m");
  assert.equal(altText(5036.4), "5,036 m");
  assert.equal(altText(" 2,792 "), "", "a typed comma is not a number: nothing rather than a wrong figure");
});
