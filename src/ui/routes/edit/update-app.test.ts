import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { updateApp } from './update-app';

class FakeWorker extends EventTarget {
  state = 'installing';

  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

describe('updateApp', () => {
  const mockUpdate = vi.fn<() => Promise<void>>();
  let worker: FakeWorker | null;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers();
    worker = null;
    mockUpdate.mockResolvedValue(undefined);
    const getRegistration = async () => ({
      update: mockUpdate,
      installing: worker,
      waiting: null,
    });
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { getRegistration },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('waits until the new version is active', async () => {
    const installing = new FakeWorker();
    worker = installing;
    const done = vi.fn<() => void>();
    const updated = updateApp().then(done);

    await vi.advanceTimersByTimeAsync(0);
    installing.become('installed');
    await vi.advanceTimersByTimeAsync(0);
    expect(done).not.toHaveBeenCalled();

    installing.become('activated');
    await updated;
    expect(done).toHaveBeenCalledOnce();
  });

  it('finishes at once without a new version', async () => {
    await expect(updateApp()).resolves.toBeUndefined();
    expect(mockUpdate).toHaveBeenCalledOnce();
  });

  it('gives up when the network fails', async () => {
    mockUpdate.mockRejectedValue(new TypeError('Failed to fetch'));
    await expect(updateApp()).resolves.toBeUndefined();
  });

  it('gives up when the network is too slow', async () => {
    worker = new FakeWorker();
    const updated = updateApp();
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(updated).resolves.toBeUndefined();
  });

  it('does nothing without service workers', async () => {
    Reflect.deleteProperty(navigator, 'serviceWorker');
    await expect(updateApp()).resolves.toBeUndefined();
  });
});
