# System Architecture Guide

This document describes the design principles, internal module boundaries, and execution lifecycle of **Project Workspace**.

---

## 🏛️ Design Philosophy

The application follows **Clean Architecture** principles and pure **ECMAScript Modules (ESM)** with **zero external dependencies**:
- **Separation of Concerns**: Each module has a single, strictly defined responsibility.
- **Dependency Inversion**: Core domain logic (`AppService`) depends on abstractions rather than low-level runtime details.
- **Observability by Design**: Telemetry, memory tracking, and structured logging are embedded across all operations.
- **Fail-Safe Dispatching**: Event publication isolates handler failures so that a failing subscriber cannot crash the event emitter.

---

## 🧩 Architectural Diagram

```mermaid
graph TD
    Client[HTTP Client / CLI Bootstrap] --> Server[Native HTTP Server]
    Client --> CLI[index.js Bootstrap]

    Server --> AppService[AppService Core]
    CLI --> AppService

    subgraph Core Domain
        AppService --> EventBus[EventBus Pub/Sub]
        AppService --> Logger[Structured Logger]
        AppService --> Health[Health & Diagnostic Service]
        AppService --> Config[Config Loader & Validator]
    end

    subgraph Diagnostics
        Health --> NodeProcess[Node.js Process Telemetry]
        EventBus --> Subscriptions[Decoupled Event Subscribers]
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

### 5. `src/app.js` - Domain Service
- Central orchestrator coordinating logging, diagnostics, and domain events.
- Emits standard lifecycle events:
  - `status:check`: Fired whenever health status is queried.
  - `greeting`: Fired whenever a user greeting is issued.

### 6. `src/server.js` - Native HTTP Diagnostic Server
- Zero-dependency HTTP server built on `node:http`.
- Exposes RESTful JSON endpoints:
  - `GET /` — API root and discovery catalogue
  - `GET /health` — Application health check
  - `GET /metrics` — Process memory and event statistics
  - `GET /info` — Runtime and environment telemetry

---

## 🔄 Event-Driven Flow

```mermaid
sequenceDiagram
    participant User as Consumer
    participant App as AppService
    participant Bus as EventBus
    participant Sub as Event Subscriber

    Sub->>Bus: subscribe("greeting", handler)
    User->>App: greet("Alice")
    App->>App: log info message
    App->>Bus: emit("greeting", { recipient, message })
    Bus->>Sub: handler({ recipient, message })
    App-->>User: "Hello, Alice! Welcome..."
```

---

## 🧪 Testing Strategy

The repository utilizes the built-in Node.js test runner (`node:test`) and strict assertions (`node:assert/strict`):
- **Unit Tests**:
  - `test/app.test.js`: Validates `AppService`, configuration parsing, and error validation.
  - `test/event-bus.test.js`: Validates pub/sub, once semantics, and error isolation.
- **Integration Tests**:
  - `test/server.test.js`: Boots the HTTP server on dynamic port 0 and tests all HTTP routes and headers.

Execute tests with:
```bash
npm test
```
