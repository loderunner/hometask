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
    const urls = ['/', '/edit', ...files.map((file) => `/${file}`)];
    // File names contain a content hash, except the pages, which only differ by their
    // manifest.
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

/**
 * Writes `edit.html`: the same page with the editor's manifest. A script can't
 * swap manifests, because iPhones use the one in the HTML for home screen icons.
 */
const editorPage: Plugin = {
  name: 'editor-page',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const page = new Map(Object.entries(bundle)).get('index.html');
    if (page?.type !== 'asset') {
      throw new Error('Missing index.html');
    }
    const html = String(page.source);
    const source = html.replace('/manifest.json', '/manifest-edit.json');
    if (source === html) {
      throw new Error('Missing manifest link');
    }
    this.emitFile({ type: 'asset', fileName: 'edit.html', source });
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
  plugins: [react(), tailwindcss(), siteOrigin, editorPage, precache],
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
