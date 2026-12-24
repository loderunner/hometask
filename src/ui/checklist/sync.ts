import { mutate } from 'swr';

import { type Change, LIMITS } from '@/shared/api';
import { ApiError, sendChanges } from '@/ui/api';

import { type PendingChange, pendingChanges, savedChecklist } from './storage';

/** SWR key of the checklist. */
export const CHECKLIST_KEY = 'checklist';

/** Groups quick taps into one request. */
const SEND_DELAY_MS = 600;
const RETRY_DELAY_MS = 15_000;

let timer: ReturnType<typeof setTimeout> | undefined;
let sending = false;
let failing = false;
const failingListeners = new Set<() => void>();

const setFailing = (value: boolean) => {
  if (value !== failing) {
    failing = value;
    for (const listener of failingListeners) {
      listener();
    }
  }
};

const schedule = (delay: number) => {
  clearTimeout(timer);
  timer = setTimeout(() => void flush(), delay);
};

const forget = (sent: PendingChange[]) => {
  const ids = new Set(sent.map(({ id }) => id));
  pendingChanges.set(pendingChanges.get().filter(({ id }) => !ids.has(id)));
};

// The server will never accept these, so keeping them would block the rest.
const invalid = (error: unknown) =>
  error instanceof ApiError && (error.status === 400 || error.status === 422);

/**
 * Sends the pending changes now. When it fails, they stay on the phone and are
 * sent again later. Sending a change twice is harmless.
 */
export async function flush(): Promise<void> {
  clearTimeout(timer);
  const batch = pendingChanges.get().slice(0, LIMITS.changes);
  if (sending || batch.length === 0) {
    return;
  }
  sending = true;
  try {
    const checklist = await sendChanges(batch.map(({ change: item }) => item));
    savedChecklist.set(checklist);
    // Before forgetting the changes, or they would vanish for a moment.
    await mutate(CHECKLIST_KEY, checklist, { revalidate: false });
    forget(batch);
    setFailing(false);
  } catch (error) {
    if (invalid(error)) {
      console.error('The server refused changes', error);
      forget(batch);
      void mutate(CHECKLIST_KEY);
    } else {
      setFailing(true);
    }
  } finally {
    sending = false;
  }
  if (pendingChanges.get().length > 0) {
    schedule(failing ? RETRY_DELAY_MS : 0);
  }
}

/**
 * Changes the checklist: on screen at once, on the server as soon as possible.
 *
 * @param changes - Changes to apply, in order.
 */
export function change(...changes: Change[]): void {
  pendingChanges.set([
    ...pendingChanges.get(),
    ...changes.map((item) => ({ id: crypto.randomUUID(), change: item })),
  ]);
  schedule(SEND_DELAY_MS);
}

/**
 * Sends what a previous visit left, then sends pending changes whenever the
 * phone reconnects, or the page is hidden or shown again.
 */
export function startSync(): void {
  const send = () => void flush();
  window.addEventListener('online', send);
  document.addEventListener('visibilitychange', send);
  send();
}

/**
 * Whether the last attempt to send changes failed.
 */
export function isFailing(): boolean {
  return failing;
}

/**
 * Subscribes to `isFailing`.
 *
 * @param listener - Called after each change.
 * @returns Unsubscribes.
 */
export function subscribeToFailing(listener: () => void): () => void {
  failingListeners.add(listener);
  return () => {
    failingListeners.delete(listener);
  };
}
