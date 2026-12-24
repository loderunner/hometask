import { useMemo, useSyncExternalStore } from 'react';
import useSWR from 'swr';

import { type Checklist } from '@/shared/api';
import { applyChanges } from '@/shared/checklist';
import { fetchChecklist } from '@/ui/api';

import { pendingChanges, savedChecklist } from './storage';
import { CHECKLIST_KEY } from './sync';

/** Result of `useChecklist`. */
export type UseChecklistResult = {
  /** The checklist with this phone's pending changes. `undefined` until known. */
  checklist: Checklist | undefined;
  /** Whether the last refresh failed. */
  failed: boolean;
  /** Refreshes the checklist. */
  retry: () => void;
};

const load = async () => {
  const checklist = await fetchChecklist();
  savedChecklist.set(checklist);
  return checklist;
};

/**
 * The checklist. It refreshes when the page opens, is shown again or
 * reconnects, never in between: Vercel Blob bills every read.
 */
export function useChecklist(): UseChecklistResult {
  const { data, error, mutate } = useSWR<Checklist, unknown>(
    CHECKLIST_KEY,
    load,
    { fallbackData: savedChecklist.get() ?? undefined },
  );
  const pending = useSyncExternalStore(
    pendingChanges.subscribe,
    pendingChanges.get,
  );
  const checklist = useMemo(
    () =>
      data === undefined
        ? undefined
        : applyChanges(
            data,
            pending.map(({ change }) => change),
          ),
    [data, pending],
  );
  const retry = () => void mutate();
  return { checklist, failed: error !== undefined, retry };
}
