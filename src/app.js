import { Logger } from "./logger.js";
import { getSystemHealth } from "./health.js";
import { EventBus } from "./event-bus.js";

/**
 * Application core service providing basic utility, logging, and status functions.
 */
export class AppService {
  constructor(name = "WorkspaceApp", version = "1.0.0", options = {}) {
    this.name = name;
    this.version = version;
    this.startedAt = new Date();
    this.logger = new Logger({ namespace: name, minLevel: options.logLevel || "info" });
    this.events = new EventBus();
  }

  /**
   * Returns current health and diagnostic status.
   */
  getStatus() {
    const health = getSystemHealth(this.startedAt);
    const status = {
      name: this.name,
      version: this.version,
      ...health
    };
    this.events.emit("status:check", status);
    return status;
  }

  /**
   * Formats a greeting message and logs the event.
   * @param {string} user 
   */
  greet(user = "Developer") {
    const message = `Hello, ${user}! Welcome to ${this.name} v${this.version}.`;
    this.logger.info("Greeting dispatched", { recipient: user });
    this.events.emit("greeting", { recipient: user, message });
    return message;
  }
}

