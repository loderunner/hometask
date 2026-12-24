import '@fontsource-variable/nunito';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from './app';
import { startSync } from './checklist';

const root = document.getElementById('root');
if (root === null) {
  throw new Error('Missing #root element');
}

startSync();

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').catch(() => {
    // The app still works, but only online.
  });
}
