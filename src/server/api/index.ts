import { Hono } from 'hono';

import { type ChecklistService } from '@/server/checklist';

import { createChecklistRoutes } from './checklist';
import { createEditorRoutes } from './editor';
import { createErrorHandler, notFoundHandler } from './problems';

/** What the API needs. */
export type ApiDeps = {
  /** The checklist service. */
  checklist: ChecklistService;
  /** Called once with unexpected errors before answering 500. */
  onUnexpectedError: (error: unknown) => void;
};

/**
 * Creates the `/api/v1` app. Routes are chained so Hono's typed client can
 * infer them from `ApiV1`.
 *
 * @param deps - Services the handlers call.
 */
export function createApiV1({ checklist, onUnexpectedError }: ApiDeps) {
  const app = new Hono()
    .basePath('/api/v1')
    .route('/checklist', createChecklistRoutes(checklist))
    .route('/editor', createEditorRoutes());
  app.onError(createErrorHandler(onUnexpectedError));
  app.notFound(notFoundHandler);
  return app;
}

/** Type of the `/api/v1` app, for `hc<ApiV1>`. */
export type ApiV1 = ReturnType<typeof createApiV1>;
