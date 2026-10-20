# Project Workspace

[![CI Pipeline](https://github.com/Bhishamt/project-workspace/actions/workflows/ci.yml/badge.svg)](https://github.com/Bhishamt/project-workspace/actions/workflows/ci.yml)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A modern, lightweight modular application built with clean architecture principles in ECMAScript standard modules (ESM) with zero third-party dependencies.

---

## ✨ Features

- **Modular Clean Architecture**: Strict separation between core domain services, configuration, telemetry, routing, and transport layers.
- **Dynamic HTTP Router**: Zero-dependency routing engine supporting parameterized route matching (`:param`), query string extraction, and middleware pipelines.
- **In-Memory Cache Store**: High-performance key-value cache with millisecond TTL expiration, hit/miss tracking, and automatic eviction.
- **Asynchronous Event Bus**: High-performance pub/sub dispatcher with error-isolated subscriber execution and lifecycle hooks.
- **Native HTTP Diagnostic Server**: Built-in RESTful health, metrics, cache operations, and runtime telemetry endpoints.
- **Environment Validation**: Strict runtime configuration loader with type casting and fallbacks.
- **Structured Logging**: Tiered logger (`DEBUG`, `INFO`, `WARN`, `ERROR`) with ISO timestamps and contextual payloads.
- **Continuous Integration**: GitHub Actions automated matrix testing across Node.js versions 18, 20, and 22.
- **Built-in Test Suite**: Fast unit and integration tests powered by Node's native `node:test` runner.

---

## 📁 Project Structure

```text
project-workspace/
├── .github/
│   └── workflows/
│       └── ci.yml         # GitHub Actions automated test & validation workflow
├── docs/
│   └── ARCHITECTURE.md    # Detailed architecture documentation & Mermaid diagrams
├── scripts/
│   └── validate.js        # Automated pre-flight integrity & syntax checker
├── src/
│   ├── app.js             # Core AppService business logic & lifecycle events
│   ├── config.js          # Environment configuration & validator
│   ├── event-bus.js       # Asynchronous pub/sub event bus
│   ├── health.js          # Memory and process diagnostics
│   ├── index.js           # CLI bootstrap entry point
│   ├── logger.js          # Structured logger utility
│   ├── router.js          # Parameterized HTTP router & middleware pipeline
│   ├── server.js          # Native HTTP diagnostic & REST server
│   └── store.js           # In-memory TTL key-value cache store
├── test/
│   ├── app.test.js        # Core service & config unit tests
│   ├── event-bus.test.js  # EventBus unit tests
│   ├── router.test.js     # HTTP router unit tests
│   ├── server.test.js     # HTTP server endpoint integration tests
│   └── store.test.js      # Cache store & REST cache endpoint tests
├── .editorconfig          # Consistent code style guidelines
├── .env.example           # Example environment variables
├── .gitignore             # Git ignore definitions
├── package.json           # Package manifest and run scripts
└── README.md              # Project documentation
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18.0.0 or higher recommended)
- Git

### Installation

Clone the repository:

```bash
git clone https://github.com/Bhishamt/project-workspace.git
cd project-workspace
```

### Running the CLI Application

Run the application bootstrap:

```bash
npm start
```

### Running the HTTP Diagnostic Server

Start the native HTTP server:

```bash
npm run start:server
```

---

## 🌐 HTTP Endpoints

When running `npm run start:server` (default `http://localhost:3000`):

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API discovery catalogue and root service information |
| `GET` | `/health` | Application status, uptime, and system diagnostics snapshot |
| `GET` | `/metrics` | Memory metrics (RSS, Heap), uptime, event listeners, and cache stats |
| `GET` | `/info` | Runtime environment details (Node version, platform, PID) |
| `GET` | `/cache/stats` | Real-time cache metrics (size, hits, misses, evictions, hitRatio) |
| `GET` | `/cache/:key` | Retrieve cached item by key |
| `POST` | `/cache` | Store key-value pair in cache (`{ "key": "foo", "value": "bar", "ttlMs": 60000 }`) |
| `DELETE` | `/cache/:key` | Delete item from cache by key |

### Sample Response (`GET /health`)

```json
{
  "status": "healthy",
  "timestamp": "2026-10-20T14:30:00.000Z",
  "details": {
    "name": "project-workspace",
    "version": "1.0.0",
    "cache": {
      "size": 3,
      "hits": 14,
      "misses": 2,
      "evictions": 1,
      "hitRatio": 0.875
    },
    "uptimeSeconds": 42,
    "memory": {
      "heapUsedMb": 18.25,
      "heapTotalMb": 32.10,
      "rssMb": 45.80
    }
  }
}
```

---

## 💾 CacheStore Usage

Manage ephemeral in-memory state with TTL:

```javascript
import { CacheStore } from "./src/store.js";

const cache = new CacheStore({ defaultTtlMs: 60000 });

// Set key with 10 second expiration
cache.set("session:token", { userId: "user-1" }, { ttlMs: 10000 });

// Retrieve value
const session = cache.get("session:token");

// Inspect stats
console.log(cache.stats());
```

---

## 📡 EventBus Usage

Subscribe to decoupled events across your services:

```javascript
import { EventBus } from "./src/event-bus.js";

const bus = new EventBus();

// Subscribe to events
const unsubscribe = bus.subscribe("user:signup", async (user) => {
  console.log(`Sending welcome email to ${user.email}`);
});

// Single execution listener
bus.once("app:ready", () => console.log("System initialized"));

// Asynchronously dispatch events
await bus.emit("user:signup", { email: "bhisham@example.com" });
```

---

## 🧪 Running Tests & Validation

Execute the automated test suite:

```bash
npm test
```

Execute the pre-flight structural validator:

```bash
npm run validate
```

---

## ⚙️ Configuration

Copy `.env.example` to `.env` to customize settings:

| Variable | Type | Default | Description |
|---|---|---|---|
| `PORT` | number | `3000` | HTTP server port |
| `NODE_ENV` | string | `development` | Runtime environment (`development`, `test`, `production`) |
| `APP_NAME` | string | `project-workspace` | Display name of the service |
| `DEBUG` | boolean | `false` | Enable verbose debug logging |

---

## 📖 Architecture & Deep Dive

For detailed design patterns, component relationships, and data-flow sequence diagrams, consult the [Architecture Guide](docs/ARCHITECTURE.md).

---

## 📄 License

This project is licensed under the [MIT License](LICENSE).
