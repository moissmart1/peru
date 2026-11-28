// This app, the Japan one and the Chicago one are served from the same origin,
// so they share localStorage, sessionStorage and Cache Storage. Nothing here
// may use the other apps' names for any of them, or point at their addresses.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { STORAGE_PREFIX, NEW_VERSION_MESSAGE, CACHE_PREFIX } from "../js/config.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function jsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const rel = dir + "/" + entry.name;
    if (entry.isDirectory()) out.push(...jsFiles(rel));
    else if (entry.name.endsWith(".js")) out.push(rel);
  }
  return out;
}

const FILES = [...jsFiles("js"), "sw.js"];
// A Japan or Chicago storage key in quotes ("mat.key", 'chi.me', `mat.`),
// those apps' workers' cache names and messages, and their published addresses.
const FORBIDDEN = [
  /["'`]mat\.[A-Za-z]*/, /mat-shell/, /mat-fonts/, /mat-new-version/, /github\.io\/mat/,
  /["'`]chi\.[A-Za-z]*/, /chi-shell/, /chi-fonts/, /chi-new-version/, /github\.io\/chi/,
];

test("no file in js/ or sw.js uses the Japan or Chicago app's storage keys, caches or address", () => {
  const found = [];
  for (const f of FILES) {
    const lines = fs.readFileSync(path.join(ROOT, f), "utf8").split("\n");
    lines.forEach((line, i) => {
      for (const re of FORBIDDEN) if (re.test(line)) found.push(f + ":" + (i + 1) + "  " + line.trim());
    });
  }
  assert.deepEqual(found, []);
});

test("the storage prefix is written in one place only", () => {
  assert.equal(STORAGE_PREFIX, "peru.");
  const found = [];
  for (const f of jsFiles("js")) {
    if (f === "js/config.js") continue;
    const src = fs.readFileSync(path.join(ROOT, f), "utf8");
    if (/["'`](peru|chi|mat)\./.test(src)) found.push(f);
  }
  assert.deepEqual(found, [], "build every key from STORAGE_PREFIX (js/config.js)");
});

test("the worker's caches and message carry this app's own prefix", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert.match(sw, /^const PREFIX = "peru-";$/m);
  assert.match(sw, /n\.startsWith\(PREFIX \+ "shell-"\)/, "the purge only ever deletes this app's shells");
  assert.equal(NEW_VERSION_MESSAGE, "peru-new-version");
  assert.match(sw, /const NEW_VERSION = PREFIX \+ "new-version";/);
  assert.equal(CACHE_PREFIX, "peru-", "Forget this phone removes only the caches named like sw.js's");
});

test("the manifest is this app's own", () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
  assert.equal(m.id, "./?app=peru");
  assert.equal(m.start_url, "./");
  assert.equal(m.scope, "./");
  assert.equal(m.short_name, "PERU");
  assert.equal(m.name, "PERU Peru 2027");
  const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  assert.match(html, /<title>PERU<\/title>/);
  assert.match(html, /<meta name="apple-mobile-web-app-title" content="PERU">/);
  // Never the Chicago app's name where a person sees it.
  assert.doesNotMatch(html, /Wendy|\bCHI\b/);
  assert.match(fs.readFileSync(path.join(ROOT, "sw.js"), "utf8"), /<title>PERU<\/title>/);
});
