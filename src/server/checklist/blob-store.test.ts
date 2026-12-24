import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  get,
  head,
  put,
} from '@vercel/blob';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { type Checklist } from '@/shared/api';

import { createBlobStore } from './blob-store';
import { serializeFile } from './store';

vi.mock('@vercel/blob', { spy: true });

const mockGet = vi.mocked(get);
const mockHead = vi.mocked(head);
const mockPut = vi.mocked(put);

const named = (...names: string[]): Checklist => ({
  groups: names.map((name) => ({
    id: name,
    name,
    emoji: '🍳',
    color: 'orange',
    tasks: [],
  })),
});

const metadata = (etag: string) => ({
  url: '',
  downloadUrl: '',
  pathname: 'test.json',
  contentType: 'application/json',
  contentDisposition: '',
  cacheControl: '',
  uploadedAt: new Date(0),
  size: 0,
  etag,
});

const content = (checklist: Checklist) => ({
  statusCode: 200 as const,
  stream: new Blob([serializeFile(checklist)]).stream(),
  headers: new Headers(),
  blob: metadata('any'),
});

const append = (name: string) => {
  return ({ groups }: Checklist): Checklist => ({
    groups: [...groups, ...named(name).groups],
  });
};

describe('createBlobStore', () => {
  const store = createBlobStore('test.json');

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('read', () => {
    it('is empty before the first write', async () => {
      mockGet.mockResolvedValueOnce(null);
      expect(await store.read()).toEqual(named());
    });

    it('bypasses the CDN cache', async () => {
      mockGet.mockResolvedValueOnce(content(named('a')));
      expect(await store.read()).toEqual(named('a'));
      expect(mockGet).toHaveBeenCalledExactlyOnceWith('test.json', {
        access: 'private',
        useCache: false,
      });
    });
  });

  describe('update', () => {
    it('creates the blob without overwriting', async () => {
      mockHead.mockRejectedValueOnce(new BlobNotFoundError());
      mockPut.mockResolvedValueOnce(metadata('1'));
      expect(await store.update(append('a'))).toEqual(named('a'));
      expect(mockPut).toHaveBeenCalledExactlyOnceWith(
        'test.json',
        serializeFile(named('a')),
        expect.objectContaining({ allowOverwrite: false }),
      );
    });

    it('reapplies the update when someone else wrote first', async () => {
      mockHead.mockResolvedValueOnce(metadata('1'));
      mockGet.mockResolvedValueOnce(content(named('a')));
      mockPut.mockRejectedValueOnce(new BlobPreconditionFailedError());
      mockHead.mockResolvedValueOnce(metadata('2'));
      mockGet.mockResolvedValueOnce(content(named('a', 'b')));
      mockPut.mockResolvedValueOnce(metadata('3'));

      expect(await store.update(append('c'))).toEqual(named('a', 'b', 'c'));
      expect(mockPut).toHaveBeenLastCalledWith(
        'test.json',
        serializeFile(named('a', 'b', 'c')),
        expect.objectContaining({ ifMatch: '2', allowOverwrite: true }),
      );
    });

    it('retries when someone else created the blob first', async () => {
      mockHead.mockRejectedValueOnce(new BlobNotFoundError());
      mockPut.mockRejectedValueOnce(new Error('This blob already exists'));
      mockHead.mockResolvedValue(metadata('1'));
      mockGet.mockResolvedValueOnce(content(named('a')));
      mockPut.mockResolvedValueOnce(metadata('2'));
      expect(await store.update(append('b'))).toEqual(named('a', 'b'));
    });

    it('reports a storage failure', async () => {
      mockHead.mockRejectedValue(new BlobNotFoundError());
      mockPut.mockRejectedValueOnce(new Error('Access denied'));
      await expect(store.update(append('a'))).rejects.toThrow('Access denied');
    });
  });
});
