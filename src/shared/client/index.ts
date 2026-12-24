import { hc } from 'hono/client';

import type { ApiV1 } from '@/server/api';

/**
 * Creates a typed client for the REST API (`/api/v1`).
 *
 * @param baseUrl - Origin of the API, or `''` for same-origin requests.
 */
export function createHometaskClient(baseUrl: string) {
  return hc<ApiV1>(baseUrl).api.v1;
}
