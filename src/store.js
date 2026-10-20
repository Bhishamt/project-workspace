/**
 * In-memory key-value cache store with TTL expiration, metrics tracking, and auto-pruning.
 */
export class CacheStore {
  /**
   * @param {Object} [options]
   * @param {number} [options.defaultTtlMs] Optional default TTL in milliseconds
   * @param {number} [options.pruneIntervalMs] Optional background prune interval (0 disables timer)
   */
  constructor(options = {}) {
    this.defaultTtlMs = options.defaultTtlMs || null;
    this.entries = new Map();
    this.hits = 0;
    this.misses = 0;
    this.evictions = 0;

    if (options.pruneIntervalMs && options.pruneIntervalMs > 0) {
      this.pruneTimer = setInterval(() => {
        this.prune();
      }, options.pruneIntervalMs);
      if (this.pruneTimer.unref) {
        this.pruneTimer.unref();
      }
    }
  }

  /**
   * Set a key-value pair with optional TTL.
   * @param {string} key
   * @param {*} value
   * @param {Object} [options]
   * @param {number} [options.ttlMs] Time to live in ms
   * @returns {CacheStore}
   */
  set(key, value, options = {}) {
    if (typeof key !== "string" || key.trim() === "") {
      throw new TypeError("Cache key must be a non-empty string");
    }

    const ttlMs = options.ttlMs !== undefined ? options.ttlMs : this.defaultTtlMs;
    const expiresAt = ttlMs && ttlMs > 0 ? Date.now() + ttlMs : null;

    this.entries.set(key, {
      value,
      expiresAt,
      createdAt: Date.now()
    });

    return this;
  }

  /**
   * Retrieve a value from the cache. Returns null if expired or missing.
   * @param {string} key
   * @returns {*}
   */
  get(key) {
    const entry = this.entries.get(key);
    if (!entry) {
      this.misses++;
      return null;
    }

    if (entry.expiresAt && entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      this.evictions++;
      this.misses++;
      return null;
    }

    this.hits++;
    return entry.value;
  }

  /**
   * Checks whether a non-expired key exists in cache.
   * @param {string} key
   * @returns {boolean}
   */
  has(key) {
    const entry = this.entries.get(key);
    if (!entry) {
      return false;
    }

    if (entry.expiresAt && entry.expiresAt <= Date.now()) {
      this.entries.delete(key);
      this.evictions++;
      return false;
    }

    return true;
  }

  /**
   * Delete a key from the cache.
   * @param {string} key
   * @returns {boolean}
   */
  delete(key) {
    return this.entries.delete(key);
  }

  /**
   * Clear all items from the cache.
   */
  clear() {
    this.entries.clear();
  }

  /**
   * Remove all expired entries.
   * @returns {number} Count of evicted items
   */
  prune() {
    const now = Date.now();
    let count = 0;
    for (const [key, entry] of this.entries.entries()) {
      if (entry.expiresAt && entry.expiresAt <= now) {
        this.entries.delete(key);
        count++;
      }
    }
    this.evictions += count;
    return count;
  }

  /**
   * Return list of active (non-expired) keys.
   * @returns {string[]}
   */
  keys() {
    this.prune();
    return Array.from(this.entries.keys());
  }

  /**
   * Returns cache metrics and hit/miss statistics.
   * @returns {Object}
   */
  stats() {
    this.prune();
    const totalRequests = this.hits + this.misses;
    const hitRatio = totalRequests > 0 ? +(this.hits / totalRequests).toFixed(4) : 0;

    return {
      size: this.entries.size,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      hitRatio
    };
  }

  /**
   * Clean up resources (e.g. interval timers).
   */
  destroy() {
    if (this.pruneTimer) {
      clearInterval(this.pruneTimer);
      this.pruneTimer = null;
    }
  }
}
