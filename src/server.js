import http from "node:http";
import { AppService } from "./app.js";
import { config } from "./config.js";
import { Router } from "./router.js";

/**
 * Creates and configures the native HTTP server with diagnostic endpoints.
 * @param {AppService} app
 * @returns {http.Server}
 */
export function createServer(app = new AppService(config.appName)) {
  const router = new Router();

  // Attach standard service response headers and sendJson helper
  router.use((req, res, next) => {
    res.sendJson = (statusCode, data) => {
      if (!res.headersSent) {
        res.writeHead(statusCode, {
          "Content-Type": "application/json; charset=utf-8",
          "X-Service": app.name,
          "X-Version": app.version
        });
      }
      res.end(JSON.stringify(data, null, 2));
    };
    next();
  });

  router.get("/", (req, res) => {
    res.sendJson(200, {
      service: app.name,
      version: app.version,
      status: "online",
      endpoints: [
        { method: "GET", path: "/", description: "API root and discovery map" },
        { method: "GET", path: "/health", description: "System health and status snapshot" },
        { method: "GET", path: "/metrics", description: "Process memory, uptime, and telemetry" },
        { method: "GET", path: "/info", description: "Application metadata and runtime info" }
      ]
    });
  });

  router.get("/health", (req, res) => {
    const status = app.getStatus();
    res.sendJson(200, {
      status: "healthy",
      timestamp: new Date().toISOString(),
      details: status
    });
  });

  router.get("/metrics", (req, res) => {
    const mem = process.memoryUsage();
    res.sendJson(200, {
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      memory: {
        rssMb: +(mem.rss / 1024 / 1024).toFixed(2),
        heapTotalMb: +(mem.heapTotal / 1024 / 1024).toFixed(2),
        heapUsedMb: +(mem.heapUsed / 1024 / 1024).toFixed(2),
        externalMb: +(mem.external / 1024 / 1024).toFixed(2)
      },
      eventListeners: app.events ? app.events.listenerCount() : 0
    });
  });

  router.get("/info", (req, res) => {
    res.sendJson(200, {
      name: app.name,
      version: app.version,
      nodeVersion: process.version,
      platform: process.platform,
      architecture: process.arch,
      pid: process.pid,
      environment: config.nodeEnv
    });
  });

  const server = http.createServer((req, res) => {
    router.handle(req, res);
  });

  server.router = router;
  return server;
}

/**
 * Starts the server on the configured port.
 * @param {number} [port]
 * @param {string} [host]
 * @returns {Promise<http.Server>}
 */
export function startServer(port = config.port, host = "0.0.0.0") {
  const app = new AppService(config.appName);
  const server = createServer(app);

  return new Promise((resolve, reject) => {
    server.listen(port, host, () => {
      app.logger.info(`HTTP server listening on http://${host}:${port}`);
      resolve(server);
    });

    server.on("error", (err) => {
      app.logger.error("HTTP server failed to start", { error: err.message });
      reject(err);
    });
  });
}

// Auto-run if executed directly
if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, "/")}`) {
  startServer().catch((err) => {
    console.error("Failed to bootstrap server:", err);
    process.exit(1);
  });
}
