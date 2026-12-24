import { z } from 'zod';

import {
  type Change,
  changeSchema,
  type Checklist,
  checklistSchema,
} from '@/shared/api';

import { createStoredValue } from './stored-value';

/** A change the server hasn't confirmed yet. */
export type PendingChange = {
  /** Unique ID, to remove it once confirmed. */
  id: string;
  /** The change. */
  change: Change;
};

const pendingChangeSchema: z.ZodType<PendingChange> = z.strictObject({
  id: z.string(),
  change: changeSchema,
});

/** Changes to send, oldest first. */
export const pendingChanges = createStoredValue<PendingChange[]>({
  key: 'hometask:pending',
  schema: z.array(pendingChangeSchema),
  fallback: [],
});

/** The last checklist the server returned, to open the app offline. */
export const savedChecklist = createStoredValue<Checklist | null>({
  key: 'hometask:checklist',
  schema: checklistSchema.nullable(),
  fallback: null,
});
