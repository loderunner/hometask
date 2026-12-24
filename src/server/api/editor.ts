import { Hono } from 'hono';
import { setCookie } from 'hono/cookie';

import { EDITOR_COOKIE } from '@/shared/api';

/** The longest lifetime browsers accept. Each visit to `/edit` renews it. */
const MAX_AGE_SECONDS = 400 * 24 * 60 * 60;

/**
 * Creates the `/editor` route, which marks a phone as the editor's.
 *
 * The server sets the cookie because Safari deletes what a page stores by
 * itself after a week without a visit.
 */
export function createEditorRoutes() {
  return new Hono().post('/', (c) => {
    setCookie(c, EDITOR_COOKIE, '1', {
      path: '/',
      maxAge: MAX_AGE_SECONDS,
      sameSite: 'Lax',
    });
    return c.body(null, 204);
  });
}
