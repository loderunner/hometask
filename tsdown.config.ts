import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: { index: 'src/server/vercel.ts' },
  format: 'esm',
  platform: 'node',
  target: 'node24',
  outDir: '.vercel/output/functions/api.func',
  tsconfig: 'tsconfig.server.json',
  dts: false,
  // The function is deployed without node_modules.
  deps: { alwaysBundle: [/.*/], onlyBundle: false },
});
