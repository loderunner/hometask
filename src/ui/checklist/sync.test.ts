import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type Change, type Checklist } from '@/shared/api';
import { ApiError, sendChanges } from '@/ui/api';

import { pendingChanges, savedChecklist } from './storage';
import { change, flush, isFailing } from './sync';

vi.mock('@/ui/api', { spy: true });

const mockSendChanges = vi.mocked(sendChanges);

const checklist: Checklist = { groups: [] };
const tick = (id: string): Change => ({
  type: 'setDone',
  taskIds: [id],
  done: true,
});
const pending = () => pendingChanges.get().map(({ change: item }) => item);

describe('sync', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    vi.spyOn(console, 'error').mockReturnValue(undefined);
    localStorage.clear();
  });

  afterEach(async () => {
    // Leaves the module without pending changes or a failure.
    mockSendChanges.mockResolvedValue(checklist);
    await flush();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('sends quick changes together', async () => {
    mockSendChanges.mockResolvedValueOnce(checklist);
    change(tick('a'));
    change(tick('b'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(mockSendChanges).toHaveBeenCalledExactlyOnceWith([
      tick('a'),
      tick('b'),
    ]);
    expect(pending()).toEqual([]);
    expect(savedChecklist.get()).toEqual(checklist);
  });

  it('keeps changes in localStorage until they are sent', () => {
    change(tick('a'));
    expect(localStorage.getItem('hometask:pending')).toContain('"a"');
  });

  it('keeps changes and retries when the network fails', async () => {
    mockSendChanges.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    change(tick('a'));
    await vi.advanceTimersByTimeAsync(1000);
    expect(pending()).toEqual([tick('a')]);
    expect(isFailing()).toBe(true);

    mockSendChanges.mockResolvedValueOnce(checklist);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(pending()).toEqual([]);
    expect(isFailing()).toBe(false);
  });

  it('keeps changes when the server fails', async () => {
    mockSendChanges.mockRejectedValueOnce(new ApiError(500));
    change(tick('a'));
    await flush();
    expect(pending()).toEqual([tick('a')]);
  });

  it('drops changes the server calls invalid', async () => {
    mockSendChanges.mockRejectedValueOnce(new ApiError(422));
    change(tick('a'));
    await flush();
    expect(pending()).toEqual([]);
  });

  it('keeps a change made while others are being sent', async () => {
    mockSendChanges.mockImplementationOnce(async () => {
      change(tick('b'));
      return checklist;
    });
    change(tick('a'));
    await flush();
    expect(pending()).toEqual([tick('b')]);
  });
});
