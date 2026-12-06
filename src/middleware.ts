
// Middleware types
export interface MiddlewareContext {
  requestId: string;
  startTime: number;
}
export type MiddlewareNext = () => Promise<void>;
