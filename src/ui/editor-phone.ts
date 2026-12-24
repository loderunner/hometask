import { EDITOR_COOKIE } from '@/shared/api';

/**
 * Opens `/edit` instead of `/` on a phone that has opened `/edit` before. Call
 * it once, before the router starts: links to `/` inside the app still work.
 */
export function openEditorIfRemembered(): void {
  const remembered = document.cookie.split('; ').includes(`${EDITOR_COOKIE}=1`);
  if (remembered && window.location.pathname === '/') {
    window.history.replaceState(null, '', '/edit');
  }
}
