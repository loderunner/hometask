import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import {
  type ChecklistStore,
  emptyChecklist,
  parseFile,
  serializeFile,
} from './store';

const missing = (error: unknown) =>
  error instanceof Error && 'code' in error && error.code === 'ENOENT';

/**
 * Keeps the checklist in a local file, for development. Updates run one at a
 * time, so only one process may use the file.
 *
 * @param path - Path of the JSON file. Its directory is created when needed.
 */
export function createFileStore(path: string): ChecklistStore {
  let queue: Promise<unknown> = Promise.resolve();

  const read: ChecklistStore['read'] = async () => {
    try {
      return parseFile(await readFile(path, 'utf8'));
    } catch (error) {
      if (missing(error)) {
        return emptyChecklist;
      }
      throw error;
    }
  };

  const update: ChecklistStore['update'] = async (change) => {
    const run = async () => {
      const next = change(await read());
      await mkdir(dirname(path), { recursive: true });
      await writeFile(`${path}.tmp`, serializeFile(next));
      await rename(`${path}.tmp`, path);
      return next;
    };
    const result = queue.then(run, run);
    queue = result.catch(() => undefined);
    return result;
  };

  return { read, update };
}
