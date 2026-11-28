import test from "node:test";
import assert from "node:assert/strict";
import { reportText, inviteFor } from "../js/views/you.js";
import { freshText, historySentence, localDay } from "../js/format.js";

const base = { me: "Alecco", screen: "Money", version: "7", when: "Sat Apr 10, 13:20" };

test("reportText names who, which screen, the version, the time and the newest history sentences", () => {
  const sentences = ["Mo rang up Ramen S/\u00A012.00", "Alecco deleted Taxi S/\u00A030.00"];
  const t = reportText({ ...base, sentences });
  assert.deepEqual(t.split("\n"), [
    "PERU: a problem to look at",
    "Who: Alecco",
    "Screen: Money",
    "App version: 7",
    "Time: Sat Apr 10, 13:20",
    "Latest changes, newest first:",
    "- Mo rang up Ramen S/\u00A012.00",
    "- Alecco deleted Taxi S/\u00A030.00",
    "What went wrong: ",
  ]);
});

test("reportText keeps only the five newest sentences", () => {
  const sentences = Array.from({ length: 8 }, (_, i) => "change " + i);
  const lines = reportText({ ...base, sentences }).split("\n").filter((l) => l.startsWith("- "));
  assert.deepEqual(lines, ["- change 0", "- change 1", "- change 2", "- change 3", "- change 4"]);
});

test("reportText says history unavailable with no signal, and none yet for an empty tape", () => {
  assert.match(reportText({ ...base, sentences: null }), /^Latest changes: history unavailable$/m);
  assert.match(reportText({ ...base, sentences: [] }), /^Latest changes: none yet$/m);
  assert.match(reportText({ ...base, me: null, sentences: [] }), /^Who: nobody chosen$/m);
});

test("freshText and historySentence", () => {
  assert.equal(freshText(Date.parse("2027-04-10T13:20:00")), "Up to date 13:20");
  assert.equal(historySentence({ who: "Alecco", summary: "rang up Tempura S/\u00A01.01", via: "app" }), "Alecco rang up Tempura S/\u00A01.01");
  assert.equal(historySentence({ who: "Alecco", summary: "renamed A to B", via: "claude" }), "Alecco renamed A to B (through Claude)");
  // A line a planner pull brought in says so.
  assert.equal(historySentence({ who: "Mo", summary: "rang up Rail pass $221.52", via: "planner" }), "Mo rang up Rail pass $221.52 (from the planner)");
});

test("localDay is the phone's own day, and empty for no time", () => {
  assert.equal(localDay(Date.parse("2027-04-10T13:20:00")), "2027-04-10");
  assert.equal(localDay(NaN), "");
});

test("reportText lists the ids of Sheet lines the app left out (F3)", () => {
  const t = reportText({ ...base, sentences: [], setAside: [{ kind: "expense", id: "exp00001", title: "Lodge", reason: "name" }, { kind: "payment", id: "pay00002", title: "Alecco → Moe", reason: "name" }] });
  assert.ok(t.split("\n").includes("Lines in the Sheet the app can’t read: exp00001, pay00002"), t);
  assert.equal(reportText({ ...base, sentences: [] }).includes("can’t read"), false);
});

test("inviteFor: the one other person by name; two others, or more, by count", () => {
  assert.equal(inviteFor(["Mo", "Alecco"], "Mo"), "For Alecco. Keep it between you.");
  assert.equal(inviteFor(["Mo", "Alecco"], "Alecco"), "For Mo. Keep it between you.");
  assert.equal(inviteFor(["Mo", "Alecco", "Sam"], "Mo"), "For the other two. Keep it between you.");
  assert.equal(inviteFor(["Mo", "Alecco", "Sam", "Lee"], "Mo"), "For the others. Keep it between you.");
  assert.equal(inviteFor(["Mo", "Alecco"], null), "For the other one. Keep it between you.");
  assert.equal(inviteFor(["Mo", "Alecco", "Sam"], null), "For the other two. Keep it between you.");
});

test("plannerWord: the few words the Planner row says after a pull", async () => {
  const { plannerWord } = await import("../js/views/you.js");
  assert.equal(plannerWord(null), "Not pulled");
  assert.equal(plannerWord({ added: 2, changed: 1, problems: [1] }), "Added 2");
  assert.equal(plannerWord({ added: 0, changed: 1, problems: [1] }), "Changed 1");
  assert.equal(plannerWord({ added: 0, changed: 0, problems: [{}] }), "1 needs a look");
  assert.equal(plannerWord({ added: 0, changed: 0, problems: [{}, {}] }), "2 need a look");
  assert.equal(plannerWord({ added: 0, changed: 0, problems: [] }), "Nothing new");
  assert.equal(plannerWord({}), "Nothing new");
});

test("problemHead: id, row and what, each left out when there is none", async () => {
  const { problemHead } = await import("../js/views/you.js");
  assert.equal(problemHead({ id: "P11", row: 14, what: "Made-up deposit" }), "P11 · row 14 · Made-up deposit");
  assert.equal(problemHead({ row: 3 }), "row 3");
  assert.equal(problemHead({ id: "", what: "Made-up deposit" }), "Made-up deposit");
  assert.equal(problemHead({}), "A payment row");
  assert.equal(problemHead(), "A payment row");
});
