import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url));

/** Files the app can start without: other alphabets and the emoji list. */
const OPTIONAL_FILES = /-(cyrillic|cyrillic-ext|vietnamese|latin-ext)-|emoji-/;

/**
 * Writes the list of built files into the service worker, which downloads them
 * all on the first visit so the app opens offline.
 */
const precache: Plugin = {
  name: 'precache',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const files = Object.keys(bundle).filter(
      (file) => file.startsWith('assets/') && !OPTIONAL_FILES.test(file),
    );
    const urls = ['/', ...files.map((file) => `/${file}`)];
    // File names contain a content hash, except the page itself.
    const outputs = new Map(Object.entries(bundle));
    const page = outputs.get('index.html');
    const version = createHash('sha256')
      .update(urls.join())
      .update(page?.type === 'asset' ? page.source : '')
      .digest('hex')
      .slice(0, 12);
    const worker = outputs.get('service-worker.js');
    if (worker?.type !== 'chunk') {
      throw new Error('Missing service worker');
    }
    worker.code = worker.code
      .replace('__PRECACHE_URLS__', JSON.stringify(urls))
      .replace('__PRECACHE_VERSION__', JSON.stringify(version));
  },
};

/** Fills in the site's address, which Vercel gives to the build. */
const siteOrigin: Plugin = {
  name: 'site-origin',
  transformIndexHtml(html) {
    const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    const origin = domain === undefined ? '' : `https://${domain}`;
    return html.replaceAll('%SITE_ORIGIN%', origin);
  },
};

export default defineConfig({
  root: path('./src/ui'),
  plugins: [react(), tailwindcss(), siteOrigin, precache],
  resolve: { alias: { '@': path('./src') } },
  build: {
    outDir: path('./.vercel/output/static'),
    emptyOutDir: true,
    rolldownOptions: {
      input: {
        index: path('./src/ui/index.html'),
        'service-worker': path('./src/ui/service-worker.ts'),
      },
      output: {
        entryFileNames: ({ name }) =>
          name === 'service-worker' ? '[name].js' : 'assets/[name]-[hash].js',
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    // Anchored: a bare '/api' would also catch the `/api.ts` module.
    proxy: { '^/api/': 'http://localhost:5174' },
  },
});
