import { describe, expect, it } from 'vitest';

import { EMOJIS, findEmoji, searchEmojis } from './emoji-list';

const search = (query: string) =>
  searchEmojis(query).map(({ character }) => character);

describe('EMOJIS', () => {
  it('has emojis from every category', () => {
    const characters = EMOJIS.map(({ character }) => character);
    expect(characters.length).toBeGreaterThan(1800);
    expect(characters).toEqual(
      expect.arrayContaining(['😀', '🧺', '🛏️', '🇫🇷', '🐈']),
    );
  });
});

describe('searchEmojis', () => {
  it('finds tags in French', () => {
    expect(search('lessive')).toContain('🧺');
  });

  it('ignores accents and case', () => {
    expect(search('EPONGE')).toEqual(search('éponge'));
    expect(search('éponge')).toContain('🧽');
  });
});

describe('findEmoji', () => {
  it.each(['🧽', '👍🏽', '👨‍👩‍👧', '🇫🇷', '5️⃣', '❤️'])('keeps %s whole', (emoji) => {
    expect(findEmoji(`a ${emoji} b`)).toBe(emoji);
  });

  it('finds nothing in plain text', () => {
    expect(findEmoji('cuisine 5')).toBeUndefined();
  });
});
