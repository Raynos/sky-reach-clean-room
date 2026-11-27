/**
 * Typed global event bus.
 *
 * Modules add their own events by augmenting `GameEvents`:
 *
 *   declare module '../core/events' {
 *     interface GameEvents { myEvent: { foo: number } }
 *   }
 *
 * Handlers run synchronously, in subscription order.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface GameEvents {}

type Handler<T> = (payload: T) => void;

export class Emitter<E> {
  private handlers = new Map<keyof E, Set<Handler<any>>>();

  on<K extends keyof E>(type: K, fn: Handler<E[K]>): () => void {
    let set = this.handlers.get(type);
    if (!set) this.handlers.set(type, (set = new Set()));
    set.add(fn);
    return () => set!.delete(fn);
  }

  once<K extends keyof E>(type: K, fn: Handler<E[K]>): () => void {
    const off = this.on(type, (p) => {
      off();
      fn(p);
    });
    return off;
  }

  off<K extends keyof E>(type: K, fn: Handler<E[K]>): void {
    this.handlers.get(type)?.delete(fn);
  }

  emit<K extends keyof E>(type: K, payload: E[K]): void {
    const set = this.handlers.get(type);
    if (!set) return;
    for (const fn of [...set]) fn(payload);
  }
}

/** The one bus every system talks through. */
export const bus = new Emitter<GameEvents>();
