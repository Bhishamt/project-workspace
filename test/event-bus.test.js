import test from "node:test";
import assert from "node:assert/strict";
import { EventBus } from "../src/event-bus.js";
import { AppService } from "../src/app.js";

test("EventBus subscribes and emits events with payload", async () => {
  const bus = new EventBus();
  const received = [];

  bus.subscribe("order:created", (data) => {
    received.push(data);
  });

  await bus.emit("order:created", { id: "ord-101", amount: 49.99 });

  assert.equal(received.length, 1);
  assert.equal(received[0].id, "ord-101");
  assert.equal(received[0].amount, 49.99);
});

test("EventBus unsubscribes listener correctly via returned callback and method", async () => {
  const bus = new EventBus();
  let callCount = 0;

  const unsubscribe = bus.subscribe("ping", () => {
    callCount++;
  });

  await bus.emit("ping");
  assert.equal(callCount, 1);

  unsubscribe();
  await bus.emit("ping");
  assert.equal(callCount, 1);
  assert.equal(bus.listenerCount("ping"), 0);
});

test("EventBus 'once' listener is called exactly one time", async () => {
  const bus = new EventBus();
  let count = 0;

  bus.once("single", (num) => {
    count += num;
  });

  await bus.emit("single", 5);
  await bus.emit("single", 10);

  assert.equal(count, 5);
  assert.equal(bus.listenerCount("single"), 0);
});

test("EventBus isolates handler errors during emit", async () => {
  const bus = new EventBus();
  let secondRan = false;

  bus.subscribe("data", () => {
    throw new Error("Handler failure");
  });

  bus.subscribe("data", () => {
    secondRan = true;
  });

  const results = await bus.emit("data");

  assert.equal(results.length, 2);
  assert.equal(results[0].status, "rejected");
  assert.equal(results[1].status, "fulfilled");
  assert.equal(secondRan, true);
});

test("AppService integrates EventBus and emits greeting event", async () => {
  const app = new AppService("TestBusApp", "2.0.0");
  const events = [];

  app.events.subscribe("greeting", (payload) => {
    events.push(payload);
  });

  app.greet("Alice");

  // Let microtask queue settle for async emit
  await new Promise((resolve) => setTimeout(resolve, 10));

  assert.equal(events.length, 1);
  assert.equal(events[0].recipient, "Alice");
  assert.match(events[0].message, /Hello, Alice!/);
});
