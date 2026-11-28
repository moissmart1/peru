// Forget this phone (security, 2026-11-18): js/forget.js. The Japan app is
// served from the same origin, so only this app's storage keys, caches,
// databases and worker may go.
import test from "node:test";
import assert from "node:assert/strict";
import { clearTrip, forgetPhone } from "../js/forget.js";

function memStorage(init = {}) {
  const map = new Map(Object.entries(init));
  return {
    map,
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    key: (i) => [...map.keys()][i] ?? null,
    get length() { return map.size; },
  };
}

test("clearTrip removes every peru. key, keeps the Japan and Chicago apps' and others, and can write back the kept queue", () => {
  const s = memStorage({ "peru.key": "k", "peru.cache": "{}", "peru.queue": "[1]", "peru.sound": "on", "mat.key": "m", "mat.cache": "{}", "chi.key": "c", "chi.queue": "[3]", other: "x" });
  clearTrip(s, { queue: "[2]" });
  assert.deepEqual([...s.map.keys()].sort(), ["chi.key", "chi.queue", "mat.cache", "mat.key", "other", "peru.queue"]);
  assert.equal(s.getItem("peru.queue"), "[2]");
  assert.equal(s.getItem("chi.queue"), "[3]");
  clearTrip(s);
  assert.deepEqual([...s.map.keys()].sort(), ["chi.key", "chi.queue", "mat.cache", "mat.key", "other"]);
});

test("forgetPhone deletes only this app's caches and databases, and unregisters only its own worker", async () => {
  const deleted = [];
  const caches = { keys: async () => ["peru-shell-abc", "peru-fonts", "mat-shell-def", "mat-fonts", "chi-shell-ghi", "chi-fonts", "other"], delete: async (n) => deleted.push(n) };
  const dbsGone = [];
  const indexedDB = {
    databases: async () => [{ name: "peru.store" }, { name: "mat.store" }, { name: "chi.store" }, { name: "someone-else" }],
    deleteDatabase(name) {
      dbsGone.push(name);
      const req = {};
      setTimeout(() => req.onsuccess && req.onsuccess(), 0);
      return req;
    },
  };
  const unregistered = [];
  const reg = (scope) => ({ scope, unregister: async () => unregistered.push(scope) });
  const serviceWorker = { getRegistrations: async () => [reg("https://example.test/peru/"), reg("https://example.test/mat/"), reg("https://example.test/chi/")] };
  const local = memStorage({ "peru.key": "k", "mat.key": "m", "chi.key": "c" });
  const session = memStorage({ "peru.x": "1", "mat.y": "2" });
  await forgetPhone({ storages: [local, session], indexedDB, caches, serviceWorker, scope: "https://example.test/peru/" });
  assert.deepEqual(deleted.sort(), ["peru-fonts", "peru-shell-abc"]);
  assert.deepEqual(dbsGone, ["peru.store"]);
  assert.deepEqual(unregistered, ["https://example.test/peru/"]);
  assert.deepEqual([...local.map.keys()], ["mat.key", "chi.key"]);
  assert.deepEqual([...session.map.keys()], ["mat.y"]);
});

test("forgetPhone without a scope unregisters no worker, and never throws when a part is missing", async () => {
  const unregistered = [];
  const serviceWorker = { getRegistrations: async () => [{ scope: "https://example.test/peru/", unregister: async () => unregistered.push(1) }] };
  await forgetPhone({ storages: [], serviceWorker });
  assert.deepEqual(unregistered, []);
  await forgetPhone({ caches: { keys: async () => { throw new Error("no"); } }, indexedDB: { databases: async () => { throw new Error("no"); } } });
});
