import { serve } from '@hono/node-server';

import { createApiV1 } from './api';
import { createChecklistService, createFileStore } from './checklist';

const PORT = 5174;

const api = createApiV1({
  checklist: createChecklistService(createFileStore('.data/checklist.json')),
  onUnexpectedError: (error) => {
    console.error(error);
  },
});

serve({ fetch: api.fetch, port: PORT }, () => {
  console.info(`API on http://localhost:${PORT}, data in .data/checklist.json`);
});
