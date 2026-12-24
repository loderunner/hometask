import { beforeEach, describe, expect, it } from 'vitest';

import { openEditorIfRemembered } from './editor-phone';

describe('openEditorIfRemembered', () => {
  beforeEach(() => {
    document.cookie = 'hometask-editor=; Max-Age=0';
    window.history.replaceState(null, '', '/');
  });

  it('opens the editor on a remembered phone', () => {
    document.cookie = 'other=1';
    document.cookie = 'hometask-editor=1';
    openEditorIfRemembered();
    expect(window.location.pathname).toBe('/edit');
  });

  it('leaves other phones on the checklist', () => {
    openEditorIfRemembered();
    expect(window.location.pathname).toBe('/');
  });
});
