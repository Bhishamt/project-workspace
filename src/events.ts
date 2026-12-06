
// Event emitter
export class EventEmitter<T extends string = string> {
  private listeners: Map<T, Set<Function>> = new Map();
  on(event: T, handler: Function) { this.listeners.set(event, (this.listeners.get(event) || new Set()).add(handler)); }
  emit(event: T, ...args: unknown[]) { this.listeners.get(event)?.forEach(h => h(...args)); }
}
