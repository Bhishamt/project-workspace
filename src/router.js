/**
 * Lightweight HTTP Router with parameterized path matching and middleware pipeline.
 */
export class Router {
  constructor() {
    this.routes = [];
    this.middlewares = [];
  }

  /**
   * Register global middleware to process incoming requests.
   * @param {Function} fn (req, res, next) => Promise<void> | void
   * @returns {Router}
   */
  use(fn) {
    if (typeof fn !== "function") {
      throw new TypeError("Middleware must be a function");
    }
    this.middlewares.push(fn);
    return this;
  }

  /**
   * Register a route handler for a given HTTP method and path pattern.
   * @param {string} method HTTP verb (GET, POST, etc.)
   * @param {string} path Path pattern (e.g. '/api/items/:id')
   * @param {Function} handler (req, res) => Promise<void> | void
   * @returns {Router}
   */
  add(method, path, handler) {
    if (typeof handler !== "function") {
      throw new TypeError("Route handler must be a function");
    }

    const paramNames = [];
    const regexPattern = path
      .replace(/:([a-zA-Z0-9_]+)/g, (_, name) => {
        paramNames.push(name);
        return "([^/]+)";
      })
      .replace(/\//g, "\\/");

    this.routes.push({
      method: method.toUpperCase(),
      path,
      regex: new RegExp(`^${regexPattern}$`),
      paramNames,
      handler
    });
    return this;
  }

  get(path, handler) {
    return this.add("GET", path, handler);
  }

  post(path, handler) {
    return this.add("POST", path, handler);
  }

  put(path, handler) {
    return this.add("PUT", path, handler);
  }

  delete(path, handler) {
    return this.add("DELETE", path, handler);
  }

  /**
   * Dispatches an incoming HTTP request through middleware and matched routes.
   * @param {import("node:http").IncomingMessage} req
   * @param {import("node:http").ServerResponse} res
   * @param {Function} [fallback] Optional custom 404 handler
   */
  async handle(req, res, fallback) {
    const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);
    const pathname = url.pathname;
    const method = (req.method || "GET").toUpperCase();

    req.query = Object.fromEntries(url.searchParams.entries());
    req.params = {};

    if (!res.sendJson) {
      res.sendJson = (statusCode, data) => {
        if (!res.headersSent) {
          res.writeHead(statusCode, {
            "Content-Type": "application/json; charset=utf-8"
          });
        }
        res.end(JSON.stringify(data, null, 2));
      };
    }

    let mwIndex = 0;
    const next = async (err) => {
      if (err) {
        throw err;
      }
      if (mwIndex < this.middlewares.length) {
        const mw = this.middlewares[mwIndex++];
        await mw(req, res, next);
      }
    };

    try {
      await next();
      if (res.writableEnded) {
        return;
      }

      for (const route of this.routes) {
        if (route.method === method) {
          const match = pathname.match(route.regex);
          if (match) {
            const params = {};
            route.paramNames.forEach((name, index) => {
              params[name] = decodeURIComponent(match[index + 1]);
            });
            req.params = params;
            await route.handler(req, res);
            return;
          }
        }
      }

      if (fallback) {
        await fallback(req, res);
      } else {
        res.sendJson(404, {
          error: "Not Found",
          message: `Endpoint '${pathname}' with method '${method}' was not found.`,
          statusCode: 404
        });
      }
    } catch (err) {
      if (!res.writableEnded) {
        res.sendJson(500, {
          error: "Internal Server Error",
          message: err.message,
          statusCode: 500
        });
      }
    }
  }
}
