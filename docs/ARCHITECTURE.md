# System Architecture Guide

This document describes the design principles, internal module boundaries, and execution lifecycle of **Project Workspace**.

---

## 🏛️ Design Philosophy

The application follows **Clean Architecture** principles and pure **ECMAScript Modules (ESM)** with **zero external dependencies**:
- **Separation of Concerns**: Each module has a single, strictly defined responsibility.
- **Dependency Inversion**: Core domain logic (`AppService`) depends on abstractions rather than low-level runtime details.
- **Observability by Design**: Telemetry, memory tracking, structured logging, and cache metrics are embedded across all operations.
- **Fail-Safe Dispatching**: Event publication isolates handler failures so that a failing subscriber cannot crash the event emitter.
- **Extensible Routing**: Dynamic parameterized route matching and middleware pipeline for high-performance zero-dependency HTTP handling.

---

## 🧩 Architectural Diagram

```mermaid
graph TD
    Client[HTTP Client / CLI Bootstrap] --> Server[Native HTTP Server]
    Client --> CLI[index.js Bootstrap]

    Server --> Router[HTTP Router & Middleware Pipeline]
    Router --> AppService[AppService Core]
    CLI --> AppService

    subgraph Core Domain
        AppService --> EventBus[EventBus Pub/Sub]
        AppService --> Store[In-Memory CacheStore with TTL]
        AppService --> Logger[Structured Logger]
        AppService --> Health[Health & Diagnostic Service]
        AppService --> Config[Config Loader & Validator]
    end

    subgraph Diagnostics & Cache
        Health --> NodeProcess[Node.js Process Telemetry]
        EventBus --> Subscriptions[Decoupled Event Subscribers]
        Store --> ExpirationTimer[TTL Eviction Engine]
    end
```

---

## 📦 Core Components

### 1. `src/config.js` - Configuration Loader
- Loads environment variables (`PORT`, `NODE_ENV`, `APP_NAME`, `DEBUG`).
- Performs type coercion and range validation (e.g., verifying port is between 1 and 65535).
- Prevents invalid states at boot time with immediate descriptive failures.

### 2. `src/logger.js` - Structured Logger
- Provides tiered logging (`DEBUG`, `INFO`, `WARN`, `ERROR`).
- Enriches log entries with ISO 8601 timestamps, namespace tags, and structured metadata payloads.
- Respects active log level thresholds.

### 3. `src/health.js` - Telemetry & Health Diagnostics
- Collects real-time heap usage (`heapUsed`, `heapTotal`), resident set size (`rss`), and external memory.
- Computes process uptime, platform, Node version, and process ID.

### 4. `src/event-bus.js` - Asynchronous Event Bus
- High-performance pub/sub dispatcher.
- Supports `subscribe()`, `unsubscribe()`, and self-cleaning `once()` listeners.
- Uses `Promise.allSettled`-style isolation in `emit()` so that an uncaught error in one handler does not halt execution of sibling handlers.

### 5. `src/router.js` - Parameterized HTTP Router & Middleware Pipeline
- Supports standard HTTP verbs (`GET`, `POST`, `PUT`, `DELETE`).
- Dynamic path parameter matching (`/cache/:key`).
- Asynchronous middleware chaining (`use((req, res, next) => ...)`).
- Error containment and unified JSON fallback handling.

### 6. `src/store.js` - In-Memory Cache Store with TTL Eviction
- Key-value cache with millisecond TTL expiration.
- Auto-eviction and on-demand `prune()` mechanism.
- Metrics tracking: hits, misses, evictions, and cache hit ratio.

### 7. `src/app.js` - Domain Service
- Central orchestrator coordinating logging, diagnostics, cache storage, and domain events.
- Emits standard lifecycle events:
  - `status:check`: Fired whenever health status is queried.
  - `greeting`: Fired whenever a user greeting is issued.

### 8. `src/server.js` - Native HTTP Diagnostic & REST Server
- Zero-dependency HTTP server built on `node:http` and `src/router.js`.
- Exposes RESTful JSON endpoints:
  - `GET /` — API root and discovery catalogue
  - `GET /health` — Application health check
  - `GET /metrics` — Process memory, event, and cache statistics
  - `GET /info` — Runtime and environment telemetry
  - `GET /cache/stats` — Real-time cache performance metrics
  - `GET /cache/:key` — Value lookup by key
  - `POST /cache` — Store key-value pair with TTL
  - `DELETE /cache/:key` — Invalidate cached key

---

## 🔄 Cache & Event-Driven Flow

```mermaid
sequenceDiagram
    participant Client as HTTP Client
    participant Router as HTTP Router
    participant Store as CacheStore
    participant App as AppService
    participant Bus as EventBus

    Client->>Router: POST /cache { key, value, ttlMs }
    Router->>Store: set(key, value, { ttlMs })
    Store-->>Router: stored
    Router-->>Client: 201 Created

    Client->>Router: GET /cache/:key
    Router->>Store: get(key)
    Store-->>Router: value (or null if expired)
    Router-->>Client: 200 OK { key, value }
```

---

## 🧪 Testing Strategy

The repository utilizes the built-in Node.js test runner (`node:test`) and strict assertions (`node:assert/strict`):
- **Unit Tests**:
  - `test/app.test.js`: Validates `AppService`, configuration parsing, and error validation.
  - `test/event-bus.test.js`: Validates pub/sub, once semantics, and error isolation.
  - `test/router.test.js`: Validates dynamic path parameters, query parsing, and middleware pipeline.
  - `test/store.test.js`: Validates cache TTL expiration, eviction metrics, and REST cache endpoints.
- **Integration Tests**:
  - `test/server.test.js`: Boots the HTTP server on dynamic port 0 and tests all HTTP routes and headers.

Execute tests with:
```bash
npm test
```
