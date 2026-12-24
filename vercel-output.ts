import { writeFile } from 'node:fs/promises';

// Last build step: describes the site to Vercel. `vite build` has written
// `static/` and `tsdown` has written `functions/api.func/`.
// https://vercel.com/docs/build-output-api
const output = new URL('./.vercel/output/', import.meta.url);

const write = async (path: string, value: unknown) =>
  writeFile(new URL(path, output), JSON.stringify(value, null, 2));

await write('functions/api.func/.vc-config.json', {
  runtime: 'nodejs24.x',
  handler: 'index.mjs',
  launcherType: 'Nodejs',
  shouldAddHelpers: false,
});

await write('config.json', {
  version: 3,
  routes: [
    {
      src: '/.*',
      headers: { 'X-Robots-Tag': 'noindex, nofollow' },
      continue: true,
    },
    {
      src: '/assets/.*',
      headers: { 'Cache-Control': 'public, max-age=31536000, immutable' },
      continue: true,
    },
    { src: '/api/.*', dest: '/api' },
    { handle: 'filesystem' },
    // A missing asset must be a 404, not the page.
    {
      src: '/assets/.*',
      status: 404,
      headers: { 'Cache-Control': 'no-store' },
    },
    { src: '/edit/?', dest: '/edit.html' },
    { src: '/.*', dest: '/index.html' },
  ],
});
