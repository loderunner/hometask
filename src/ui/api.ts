import { type Change, type Checklist, checklistSchema } from '@/shared/api';
import { createHometaskClient } from '@/shared/client';

const client = createHometaskClient('');

/** The API answered with an error status. */
export class ApiError extends Error {
  override name = 'ApiError';

  /** HTTP status code. */
  readonly status: number;

  /** @param status - HTTP status code. */
  constructor(status: number) {
    super(`Request failed with status ${status}`);
    this.status = status;
  }
}

type JSONResponse = { ok: boolean; status: number; json(): Promise<unknown> };

const parse = async (response: JSONResponse): Promise<Checklist> => {
  if (!response.ok) {
    throw new ApiError(response.status);
  }
  return checklistSchema.parse(await response.json());
};

/** `GET /api/v1/checklist`. */
export async function fetchChecklist(): Promise<Checklist> {
  return parse(await client.checklist.$get());
}

/**
 * `POST /api/v1/checklist/changes`. The request outlives the page, so ticking a
 * task and locking the phone right away still saves it.
 *
 * @param changes - Changes to apply, in order.
 * @returns The checklist after the changes.
 */
export async function sendChanges(changes: Change[]): Promise<Checklist> {
  return parse(
    await client.checklist.changes.$post(
      { json: { changes } },
      { init: { keepalive: true } },
    ),
  );
}

/**
 * `POST /api/v1/editor`. Marks this phone as the editor's, so `/` opens `/edit`
 * from now on.
 */
export async function rememberEditor(): Promise<void> {
  await client.editor.$post();
}
