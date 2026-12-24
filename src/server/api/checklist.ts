import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';

import { type ChecklistService } from '@/server/checklist';
import { changesRequestSchema, checklistSchema } from '@/shared/api';

import { validationHook } from './problems';

/**
 * Creates the `/checklist` routes.
 *
 * @param checklist - The checklist service.
 */
export function createChecklistRoutes(checklist: ChecklistService) {
  return new Hono()
    .get('/', async (c) => {
      c.header('Cache-Control', 'no-store');
      return c.json(checklistSchema.parse(await checklist.read()), 200);
    })
    .post(
      '/changes',
      zValidator('json', changesRequestSchema, validationHook),
      async (c) => {
        const { changes } = c.req.valid('json');
        const result = await checklist.change(changes);
        return c.json(checklistSchema.parse(result), 200);
      },
    );
}
