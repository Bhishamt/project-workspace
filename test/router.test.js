import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { Router } from "../src/router.js";

describe("Router unit test suite", () => {
  test("registers and dispatches GET route with query parameters", async () => {
    const router = new Router();
    let handled = false;

    router.get("/items", (req, res) => {
      handled = true;
      assert.equal(req.query.category, "books");
      assert.equal(req.query.limit, "10");
      res.sendJson(200, { success: true });
    });

    let statusCode = 0;
    let body = null;
    const mockReq = {
      url: "/items?category=books&limit=10",
      method: "GET",
      headers: { host: "localhost" }
    };
    const mockRes = {
      writeHead(code) { statusCode = code; },
      end(payload) { body = JSON.parse(payload); }
    };

    await router.handle(mockReq, mockRes);

    assert.equal(handled, true);
    assert.equal(statusCode, 200);
    assert.deepEqual(body, { success: true });
  });

  test("parses path parameters correctly for dynamic routes", async () => {
    const router = new Router();
    let capturedParams = null;

    router.get("/users/:userId/orders/:orderId", (req, res) => {
      capturedParams = req.params;
      res.sendJson(200, req.params);
    });

    const mockReq = {
      url: "/users/user-42/orders/ord-99",
      method: "GET",
      headers: { host: "localhost" }
    };
    const mockRes = {
      writeHead() {},
      end() {}
    };

    await router.handle(mockReq, mockRes);

    assert.deepEqual(capturedParams, {
      userId: "user-42",
      orderId: "ord-99"
    });
  });

  test("executes middleware pipeline before executing route handler", async () => {
    const router = new Router();
    const callOrder = [];

    router.use(async (req, res, next) => {
      callOrder.push("mw1");
      req.customContext = "auth-token";
      await next();
    });

    router.use(async (req, res, next) => {
      callOrder.push("mw2");
      await next();
    });

    router.post("/action", (req, res) => {
      callOrder.push("handler");
      assert.equal(req.customContext, "auth-token");
      res.sendJson(201, { status: "created" });
    });

    const mockReq = {
      url: "/action",
      method: "POST",
      headers: { host: "localhost" }
    };
    const mockRes = {
      writeHead() {},
      end() {}
    };

    await router.handle(mockReq, mockRes);
    assert.deepEqual(callOrder, ["mw1", "mw2", "handler"]);
  });

  test("returns 404 when route is not found", async () => {
    const router = new Router();
    let statusCode = 0;
    let body = null;

    const mockReq = {
      url: "/nonexistent",
      method: "GET",
      headers: { host: "localhost" }
    };
    const mockRes = {
      writeHead(code) { statusCode = code; },
      end(payload) { body = JSON.parse(payload); }
    };

    await router.handle(mockReq, mockRes);

    assert.equal(statusCode, 404);
    assert.equal(body.error, "Not Found");
  });

  test("catches handler errors and sends 500 error response", async () => {
    const router = new Router();
    router.get("/error", () => {
      throw new Error("Simulated failure");
    });

    let statusCode = 0;
    let body = null;
    const mockReq = {
      url: "/error",
      method: "GET",
      headers: { host: "localhost" }
    };
    const mockRes = {
      writeHead(code) { statusCode = code; },
      end(payload) { body = JSON.parse(payload); }
    };

    await router.handle(mockReq, mockRes);

    assert.equal(statusCode, 500);
    assert.equal(body.error, "Internal Server Error");
    assert.equal(body.message, "Simulated failure");
  });

  test("validates middleware and handler types", () => {
    const router = new Router();
    assert.throws(() => router.use(null), /Middleware must be a function/);
    assert.throws(() => router.add("GET", "/test", "not-a-func"), /Route handler must be a function/);
  });
});
