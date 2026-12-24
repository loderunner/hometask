import { type Change, type Checklist } from '@/shared/api';
import { applyChanges } from '@/shared/checklist';

import { type ChecklistStore } from './store';

/** What front-ends can do with the checklist. */
export type ChecklistService = {
  /** Returns the checklist. */
  read: () => Promise<Checklist>;
  /** Applies changes in order and returns the resulting checklist. */
  change: (changes: Change[]) => Promise<Checklist>;
};

/**
 * Creates the checklist service.
 *
 * @param store - Where the checklist is kept.
 */
export function createChecklistService(
  store: ChecklistStore,
): ChecklistService {
  return {
    read: store.read,
    change: async (changes) =>
      store.update((checklist) => applyChanges(checklist, changes)),
  };
}
