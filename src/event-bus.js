/**
 * Lightweight, asynchronous Event Bus supporting subscriptions, once-listeners,
 * and error-isolated dispatch.
 */
export class EventBus {
  constructor() {
    /** @type {Map<string, Set<Function>>} */
    this.listeners = new Map();
  }

  /**
   * Subscribes a listener to an event.
   * @param {string} eventName
   * @param {Function} handler
   * @returns {() => void} Unsubscribe function
   */
  subscribe(eventName, handler) {
    if (typeof handler !== "function") {
      throw new TypeError(`Handler for event '${eventName}' must be a function.`);
    }

    if (!this.listeners.has(eventName)) {
      this.listeners.set(eventName, new Set());
    }

    this.listeners.get(eventName).add(handler);

    return () => this.unsubscribe(eventName, handler);
  }

  /**
   * Unsubscribes a listener from an event.
   * @param {string} eventName
   * @param {Function} handler
   */
  unsubscribe(eventName, handler) {
    const handlers = this.listeners.get(eventName);
    if (!handlers) return;

    handlers.delete(handler);
    if (handlers.size === 0) {
      this.listeners.delete(eventName);
    }
  }

  /**
   * Registers a one-time listener that automatically unsubscribes after being called once.
   * @param {string} eventName
   * @param {Function} handler
   * @returns {() => void} Unsubscribe function
   */
  once(eventName, handler) {
    if (typeof handler !== "function") {
      throw new TypeError(`Handler for event '${eventName}' must be a function.`);
    }

    const wrapper = async (...args) => {
      this.unsubscribe(eventName, wrapper);
      return handler(...args);
    };

    return this.subscribe(eventName, wrapper);
  }

  /**
   * Dispatches an event to all registered listeners.
   * Errors in individual listeners are isolated and do not prevent other listeners from executing.
   * @param {string} eventName
   * @param {any} [payload]
   * @returns {Promise<Array<{ status: 'fulfilled' | 'rejected', value?: any, reason?: any }>>}
   */
  async emit(eventName, payload) {
    const handlers = this.listeners.get(eventName);
    if (!handlers || handlers.size === 0) {
      return [];
    }

    const callbacks = Array.from(handlers);
    const invocations = callbacks.map(async (fn) => {
      try {
        const result = await fn(payload);
        return { status: "fulfilled", value: result };
      } catch (err) {
        return { status: "rejected", reason: err };
      }
    });

    return Promise.all(invocations);
  }

  /**
   * Returns the count of registered listeners for an event.
   * @param {string} [eventName]
   * @returns {number}
   */
  listenerCount(eventName) {
    if (!eventName) {
      let count = 0;
      for (const set of this.listeners.values()) {
        count += set.size;
      }
      return count;
    }
    return this.listeners.get(eventName)?.size || 0;
  }

  /**
   * Clears all listeners for a given event, or all events if none specified.
   * @param {string} [eventName]
   */
  clear(eventName) {
    if (eventName) {
      this.listeners.delete(eventName);
    } else {
      this.listeners.clear();
    }
  }
}
