import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createChecklistService, createFileStore } from '@/server/checklist';
import {
  type Change,
  checklistSchema,
  PROBLEM_TYPES,
  problemSchema,
} from '@/shared/api';

import { createApiV1 } from '.';

const addGroup = (id: string): Change => ({
  type: 'addGroup',
  group: { id, name: id, emoji: '🍳', color: 'orange', tasks: [] },
  beforeId: null,
});

describe('/api/v1/checklist', () => {
  let directory: string;
  let api: ReturnType<typeof createApiV1>;
  const mockOnUnexpectedError = vi.fn();

  const post = async (body: string) =>
    api.request('/api/v1/checklist/changes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body,
    });

  beforeEach(async () => {
    vi.clearAllMocks();
    directory = await mkdtemp(join(tmpdir(), 'hometask-'));
    api = createApiV1({
      checklist: createChecklistService(
        createFileStore(join(directory, 'nested', 'checklist.json')),
      ),
      onUnexpectedError: mockOnUnexpectedError,
    });
  });

  afterEach(async () => {
    await rm(directory, { recursive: true });
  });

  it('starts empty and is never cached', async () => {
    const response = await api.request('/api/v1/checklist');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(checklistSchema.parse(await response.json())).toEqual({
      groups: [],
    });
  });

  it('returns and stores the changed checklist', async () => {
    const response = await post(
      JSON.stringify({ changes: [addGroup('a'), addGroup('b')] }),
    );
    expect(response.status).toBe(200);
    const changed = checklistSchema.parse(await response.json());
    expect(changed.groups.map(({ id }) => id)).toEqual(['a', 'b']);

    const read = await api.request('/api/v1/checklist');
    expect(await read.json()).toEqual(changed);
  });

  it('keeps every change of simultaneous requests', async () => {
    const ids = ['a', 'b', 'c', 'd', 'e'];
    await Promise.all(
      ids.map(async (id) => post(JSON.stringify({ changes: [addGroup(id)] }))),
    );
    const read = await api.request('/api/v1/checklist');
    const { groups } = checklistSchema.parse(await read.json());
    expect(groups.map(({ id }) => id).toSorted()).toEqual(ids);
  });

  it('answers 422 with the invalid field', async () => {
    const response = await post(
      JSON.stringify({ changes: [{ type: 'removeTask', taskId: '' }] }),
    );
    expect(response.status).toBe(422);
    const problem = problemSchema.parse(await response.json());
    expect(problem.type).toBe(PROBLEM_TYPES.validation);
    expect(problem.errors?.[0]?.path).toBe('changes.0.taskId');
  });

  it('answers 400 to malformed JSON', async () => {
    const response = await post('{');
    expect(response.status).toBe(400);
    expect(mockOnUnexpectedError).not.toHaveBeenCalled();
  });
});
