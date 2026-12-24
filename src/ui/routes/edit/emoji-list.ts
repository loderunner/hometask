import data from 'emojibase-data/fr/compact.json';

/** An emoji and the words that find it. */
export type Emoji = {
  /** The character. */
  character: string;
  /** Its French name. */
  name: string;
  /** Its category, as an index of `CATEGORIES`. `undefined` for modifiers. */
  category: number | undefined;
  /** Name and tags, normalized for `searchEmojis`. */
  keywords: string;
};

const COMPONENTS = 2;

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replaceAll(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Every emoji, in the standard order. */
export const EMOJIS: Emoji[] = data
  .filter(({ group }) => group !== undefined && group !== COMPONENTS)
  .toSorted((a, b) => (a.order ?? 0) - (b.order ?? 0))
  .map(({ unicode, label, tags, group }) => ({
    character: unicode,
    name: label,
    category: group,
    keywords: normalize([label, ...(tags ?? [])].join(' ')),
  }));

/** Category names. The empty one holds skin tones and is never shown. */
export const CATEGORIES = [
  'Smileys',
  'Personnes',
  '',
  'Animaux et nature',
  'Nourriture',
  'Voyages et lieux',
  'Activités',
  'Objets',
  'Symboles',
  'Drapeaux',
] as const;

/**
 * Finds emojis by name. Each word of the query must start a word of the
 * emoji's name or tags; accents and case don't matter.
 *
 * @param query - What was typed.
 */
export function searchEmojis(query: string): Emoji[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return EMOJIS.filter(({ keywords }) =>
    words.every((word) => ` ${keywords}`.includes(` ${word}`)),
  );
}

/**
 * Returns the first emoji inside a text, whole: skin tones, flags and joined
 * sequences included. `undefined` when there is none.
 *
 * @param text - Typed or pasted text.
 */
export function findEmoji(text: string): string | undefined {
  const characters = new Intl.Segmenter('fr').segment(text);
  return Array.from(characters, ({ segment }) => segment).find((segment) =>
    /\p{Extended_Pictographic}|\p{Regional_Indicator}{2}|\u20E3/u.test(segment),
  );
}
