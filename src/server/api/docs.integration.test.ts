import { describe, expect, it } from 'vitest';

import { changeSchema } from '@/shared/api';

import { CHANGE_DOCS, createDocsRoutes } from './docs';

describe('createDocsRoutes', () => {
  it('serves readable text with accents', async () => {
    const response = await createDocsRoutes().request('/');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toMatch(
      /^text\/plain; *charset=utf-8$/i,
    );
    expect(await response.text()).toContain('# Ménage 41 API');
  });

  it.each(Object.entries(CHANGE_DOCS))(
    'documents %s with an example the API accepts',
    async (type, { example }) => {
      expect(example.type).toBe(type);
      expect(changeSchema.parse(example)).toEqual(example);
      const response = await createDocsRoutes().request('/');
      expect(await response.text()).toContain(JSON.stringify(example));
    },
  );
});
