import { test, describe, afterEach } from "node:test";
import assert from "node:assert/strict";
import { CacheStore } from "../src/store.js";
import { AppService } from "../src/app.js";
import { createServer } from "../src/server.js";

describe("CacheStore unit test suite", () => {
  let store;

  afterEach(() => {
    if (store) {
      store.destroy();
      store = null;
    }
  });

  test("stores, retrieves, and checks existence of values", () => {
    store = new CacheStore();
    store.set("session:1", { user: "Alice", role: "admin" });

    assert.equal(store.has("session:1"), true);
    assert.deepEqual(store.get("session:1"), { user: "Alice", role: "admin" });
    assert.equal(store.has("session:unknown"), false);
    assert.equal(store.get("session:unknown"), null);
  });

  test("deletes and clears entries correctly", () => {
    store = new CacheStore();
    store.set("key1", "val1");
    store.set("key2", "val2");

    assert.equal(store.delete("key1"), true);
    assert.equal(store.has("key1"), false);
    assert.equal(store.delete("key1"), false);

    store.clear();
    assert.equal(store.keys().length, 0);
  });

  test("expires items accurately after TTL has elapsed", async () => {
    store = new CacheStore();
    store.set("temp", "expiring-soon", { ttlMs: 30 });

    assert.equal(store.has("temp"), true);
    assert.equal(store.get("temp"), "expiring-soon");

    // Wait for TTL expiration
    await new Promise((resolve) => setTimeout(resolve, 50));

    assert.equal(store.has("temp"), false);
    assert.equal(store.get("temp"), null);
    assert.equal(store.stats().evictions, 1);
  });

  test("prune evicts expired items and tracks metrics correctly", async () => {
    store = new CacheStore();
    store.set("active", "stay-alive");
    store.set("stale1", "gone", { ttlMs: 25 });
    store.set("stale2", "gone", { ttlMs: 25 });

    await new Promise((resolve) => setTimeout(resolve, 40));

    const evictedCount = store.prune();
    assert.equal(evictedCount, 2);
    assert.deepEqual(store.keys(), ["active"]);

    const stats = store.stats();
    assert.equal(stats.size, 1);
    assert.equal(stats.evictions, 2);
  });

  test("computes hit ratio and request counters", () => {
    store = new CacheStore();
    store.set("data", "value");

    store.get("data"); // Hit
    store.get("data"); // Hit
    store.get("missing"); // Miss

    const stats = store.stats();
    assert.equal(stats.hits, 2);
    assert.equal(stats.misses, 1);
    assert.equal(stats.hitRatio, 0.6667);
  });

  test("throws TypeError when key is not a non-empty string", () => {
    store = new CacheStore();
    assert.throws(() => store.set("", "value"), /Cache key must be a non-empty string/);
    assert.throws(() => store.set(123, "value"), /Cache key must be a non-empty string/);
  });
});

describe("Cache HTTP endpoints integration suite", () => {
  let server;
  let baseUrl;

  test("exercises REST cache endpoints end-to-end", async () => {
    const app = new AppService("TestCacheApp", "1.0.0");
    server = createServer(app);

    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });

    try {
      // 1. Initial cache stats
      const statsRes = await fetch(`${baseUrl}/cache/stats`);
      assert.equal(statsRes.status, 200);
      const statsData = await statsRes.json();
      assert.equal(statsData.stats.size, 0);

      // 2. POST /cache to store an item
      const postRes = await fetch(`${baseUrl}/cache`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "config:theme", value: "dark", ttlMs: 10000 })
      });
      assert.equal(postRes.status, 201);
      const postData = await postRes.json();
      assert.equal(postData.key, "config:theme");

      // 3. GET /cache/:key to retrieve item
      const getRes = await fetch(`${baseUrl}/cache/config:theme`);
      assert.equal(getRes.status, 200);
      const getData = await getRes.json();
      assert.deepEqual(getData, { key: "config:theme", value: "dark" });

      // 4. GET nonexistent key
      const notFoundRes = await fetch(`${baseUrl}/cache/missing-key`);
      assert.equal(notFoundRes.status, 404);

      // 5. DELETE /cache/:key
      const delRes = await fetch(`${baseUrl}/cache/config:theme`, { method: "DELETE" });
      assert.equal(delRes.status, 200);
      const delData = await delRes.json();
      assert.equal(delData.deleted, true);

      // 6. Test bad payload validation
      const badReqRes = await fetch(`${baseUrl}/cache`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: "missing-key" })
      });
      assert.equal(badReqRes.status, 400);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
