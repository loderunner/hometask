import { type z } from 'zod';

/** A JSON value in `localStorage`, shared by every tab. */
export type StoredValue<T> = {
  /** Returns the value. The same object until it changes. */
  get: () => T;
  /** Replaces the value. */
  set: (value: T) => void;
  /** Calls `listener` after each change, in this tab or another. */
  subscribe: (listener: () => void) => () => void;
};

/** Options of `createStoredValue`. */
export type StoredValueOptions<T> = {
  /** `localStorage` key. */
  key: string;
  /** Validates what is read. */
  schema: z.ZodType<T>;
  /** Value when nothing valid is stored. */
  fallback: T;
};

/**
 * Creates a `StoredValue`. Without `localStorage`, for example when it is full
 * or blocked, the value lives in memory until the page closes.
 *
 * @param options - Key, schema and fallback.
 */
export function createStoredValue<T>({
  key,
  schema,
  fallback,
}: StoredValueOptions<T>): StoredValue<T> {
  const listeners = new Set<() => void>();
  let text: string | null = null;
  let value = fallback;
  let persistent = true;

  const parse = (stored: string): T => {
    try {
      return schema.parse(JSON.parse(stored));
    } catch {
      return fallback;
    }
  };

  const readText = () => {
    if (!persistent) {
      return text;
    }
    try {
      return localStorage.getItem(key);
    } catch {
      return text;
    }
  };

  const get = () => {
    const stored = readText();
    if (stored !== text) {
      text = stored;
      value = stored === null ? fallback : parse(stored);
    }
    return value;
  };

  const set = (next: T) => {
    text = JSON.stringify(next);
    value = next;
    try {
      localStorage.setItem(key, text);
      persistent = true;
    } catch {
      persistent = false;
    }
    for (const listener of listeners) {
      listener();
    }
  };

  const subscribe = (listener: () => void) => {
    const listen = (event: StorageEvent) => {
      if (event.key === key || event.key === null) {
        listener();
      }
    };
    listeners.add(listener);
    window.addEventListener('storage', listen);
    return () => {
      listeners.delete(listener);
      window.removeEventListener('storage', listen);
    };
  };

  return { get, set, subscribe };
}
