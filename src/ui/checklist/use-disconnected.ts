import { useSyncExternalStore } from 'react';

import { isFailing, subscribeToFailing } from './sync';

const subscribe = (listener: () => void) => {
  const unsubscribe = subscribeToFailing(listener);
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    unsubscribe();
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
};

const read = () => !navigator.onLine || isFailing();

/** Whether changes can't reach the server right now. */
export function useDisconnected(): boolean {
  return useSyncExternalStore(subscribe, read);
}
