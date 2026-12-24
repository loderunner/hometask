import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  get,
  head,
  put,
} from '@vercel/blob';

import {
  type ChecklistStore,
  emptyChecklist,
  parseFile,
  serializeFile,
} from './store';

const MAX_ATTEMPTS = 5;

const readETag = async (pathname: string): Promise<string | undefined> => {
  try {
    return (await head(pathname)).etag;
  } catch (error) {
    if (error instanceof BlobNotFoundError) {
      return undefined;
    }
    throw error;
  }
};

/**
 * Keeps the checklist in one private Vercel Blob. Writes are conditional on the
 * ETag, so two phones that sync at the same time can't overwrite each other.
 * Credentials come from the environment variables Vercel sets for the store.
 *
 * @param pathname - Pathname of the blob inside the store.
 */
export function createBlobStore(pathname: string): ChecklistStore {
  const read: ChecklistStore['read'] = async () => {
    // The CDN may serve the previous version for a minute after a write.
    const result = await get(pathname, { access: 'private', useCache: false });
    if (result === null || result.statusCode !== 200) {
      return emptyChecklist;
    }
    return parseFile(await new Response(result.stream).text());
  };

  // Whether the write went through. `false`: someone else wrote first.
  const write = async (body: string, etag: string | undefined) => {
    try {
      await put(pathname, body, {
        access: 'private',
        contentType: 'application/json',
        addRandomSuffix: false,
        ...(etag === undefined
          ? { allowOverwrite: false }
          : { allowOverwrite: true, ifMatch: etag }),
      });
      return true;
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) {
        return false;
      }
      // The SDK has no dedicated error for a blob that already exists.
      if (etag === undefined && (await readETag(pathname)) !== undefined) {
        return false;
      }
      throw error;
    }
  };

  const update: ChecklistStore['update'] = async (change) => {
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      // ETag first: if the content changes before it is read, the write is
      // refused and retried.
      const etag = await readETag(pathname);
      const next = change(etag === undefined ? emptyChecklist : await read());
      if (await write(serializeFile(next), etag)) {
        return next;
      }
    }
    throw new Error(`The checklist changed during ${MAX_ATTEMPTS} attempts`);
  };

  return { read, update };
}
