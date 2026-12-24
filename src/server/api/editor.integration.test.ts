import { describe, expect, it } from 'vitest';

import { createEditorRoutes } from './editor';

describe('/api/v1/editor', () => {
  it('sets a lasting cookie that the page can read', async () => {
    const response = await createEditorRoutes().request('/', {
      method: 'POST',
    });
    expect(response.status).toBe(204);
    const cookie = response.headers.get('set-cookie');
    expect(cookie).toContain('hometask-editor=1; Max-Age=34560000; Path=/');
    expect(cookie).not.toContain('HttpOnly');
  });
});
