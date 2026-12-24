import { getRequestListener } from '@hono/node-server';

import { createApiV1 } from './api';
import { createBlobStore, createChecklistService } from './checklist';

// Preview deployments share the store with production, but not the checklist.
const environment = process.env.VERCEL_ENV ?? 'development';

const api = createApiV1({
  checklist: createChecklistService(
    createBlobStore(`${environment}/checklist.json`),
  ),
  onUnexpectedError: (error) => {
    console.error(error);
  },
});

/** The Vercel Function behind `/api/*`. */
const handler = getRequestListener(api.fetch);

export default handler;
