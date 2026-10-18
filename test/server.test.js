import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createServer } from "../src/server.js";
import { AppService } from "../src/app.js";

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          reject(e);
        }
      });
    }).on("error", reject);
  });
}

test("HTTP Server endpoints test suite", async (t) => {
  const app = new AppService("TestHttpApp", "1.5.0");
  const server = createServer(app);

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  t.after(() => {
    server.close();
  });

  await t.test("GET / returns service overview and route map", async () => {
    const res = await fetchJson(`${baseUrl}/`);
    assert.equal(res.status, 200);
    assert.equal(res.data.service, "TestHttpApp");
    assert.equal(res.data.version, "1.5.0");
    assert.equal(res.data.status, "online");
    assert.ok(Array.isArray(res.data.endpoints));
    assert.equal(res.data.endpoints.length, 4);
  });

  await t.test("GET /health returns healthy status and system diagnostics", async () => {
    const res = await fetchJson(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.equal(res.data.status, "healthy");
    assert.ok(res.data.timestamp);
    assert.equal(res.data.details.name, "TestHttpApp");
  });

  await t.test("GET /metrics returns memory and runtime metrics", async () => {
    const res = await fetchJson(`${baseUrl}/metrics`);
    assert.equal(res.status, 200);
    assert.ok(typeof res.data.memory.rssMb === "number");
    assert.ok(typeof res.data.uptimeSeconds === "number");
  });

  await t.test("GET /info returns environment and process telemetry", async () => {
    const res = await fetchJson(`${baseUrl}/info`);
    assert.equal(res.status, 200);
    assert.equal(res.data.name, "TestHttpApp");
    assert.ok(res.data.nodeVersion.startsWith("v"));
    assert.ok(res.data.platform);
  });

  await t.test("GET /nonexistent returns 404 JSON error", async () => {
    const res = await fetchJson(`${baseUrl}/nonexistent`);
    assert.equal(res.status, 404);
    assert.equal(res.data.error, "Not Found");
    assert.equal(res.data.statusCode, 404);
  });
});
