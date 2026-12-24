import { z } from 'zod';

import { type Checklist, checklistSchema } from '@/shared/api';

/** Where the checklist is kept. */
export type ChecklistStore = {
  /** Reads the latest checklist. Empty before the first write. */
  read: () => Promise<Checklist>;
  /**
   * Replaces the checklist with `update(latest)`. If someone else writes in
   * between, it reads again and calls `update` again, so no change is lost.
   *
   * @returns The checklist as stored.
   */
  update: (update: (checklist: Checklist) => Checklist) => Promise<Checklist>;
};

/** The checklist before anything is written. */
export const emptyChecklist: Checklist = { groups: [] };

const fileSchema = z.strictObject({
  version: z.literal(1),
  checklist: checklistSchema,
});

/**
 * Parses a stored checklist.
 *
 * @param text - Contents of the stored file.
 */
export function parseFile(text: string): Checklist {
  return fileSchema.parse(JSON.parse(text)).checklist;
}

/**
 * Serializes a checklist for storage.
 *
 * @param checklist - The checklist to store.
 */
export function serializeFile(checklist: Checklist): string {
  return JSON.stringify(fileSchema.parse({ version: 1, checklist }));
}
