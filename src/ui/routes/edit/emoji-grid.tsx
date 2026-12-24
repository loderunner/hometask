import { useDeferredValue, useMemo, useState } from 'react';

import {
  CATEGORIES,
  type Emoji,
  EMOJIS,
  findEmoji,
  searchEmojis,
} from './emoji-list';
import { fieldClasses } from './field';

type EmojiButtonProps = {
  character: string;
  name: string;
  onPick: (character: string) => void;
};

function EmojiButton({ character, name, onPick }: EmojiButtonProps) {
  return (
    <button
      type="button"
      aria-label={name}
      onClick={() => onPick(character)}
      className="grid h-11 place-items-center rounded-xl text-[26px] hover:bg-card"
    >
      {character}
    </button>
  );
}

type EmojiSectionProps = {
  title: string;
  emojis: Emoji[];
  onPick: (character: string) => void;
};

function EmojiSection({ title, emojis, onPick }: EmojiSectionProps) {
  return (
    // Off-screen sections aren't laid out: there are about 1,900 emojis.
    <section className="[contain-intrinsic-size:auto_1000px] [content-visibility:auto]">
      <h3 className="py-2 text-[15px] font-bold text-soft">{title}</h3>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(--spacing(11),1fr))]">
        {emojis.map(({ character, name }) => (
          <EmojiButton
            key={character}
            character={character}
            name={name}
            onPick={onPick}
          />
        ))}
      </div>
    </section>
  );
}

const sections = CATEGORIES.map((title, category) => ({
  title,
  emojis: EMOJIS.filter((emoji) => emoji.category === category),
})).filter(({ emojis }) => emojis.length > 0);

/** Props of `EmojiGrid`. */
export type EmojiGridProps = {
  /** Called with the chosen emoji. */
  onPick: (character: string) => void;
};

/** The contents of `EmojiPicker`, loaded on demand. */
export function EmojiGrid({ onPick }: EmojiGridProps) {
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const results = useMemo(() => {
    const search = deferredQuery.trim();
    if (search === '') {
      return sections;
    }
    const typed = findEmoji(search);
    const emojis =
      typed === undefined
        ? searchEmojis(search)
        : [
            {
              character: typed,
              name: typed,
              category: undefined,
              keywords: '',
            },
          ];
    return emojis.length > 0 ? [{ title: 'Résultats', emojis }] : [];
  }, [deferredQuery]);

  return (
    <div className="flex h-full flex-col gap-1">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        aria-label="Chercher un emoji"
        placeholder="Chercher, ou taper un emoji"
        autoComplete="off"
        className={`${fieldClasses} shrink-0`}
      />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {results.map(({ title, emojis }) => (
          <EmojiSection
            key={title}
            title={title}
            emojis={emojis}
            onPick={onPick}
          />
        ))}
        {results.length === 0 && (
          <p className="py-6 text-center text-soft">Aucun emoji trouvé.</p>
        )}
      </div>
    </div>
  );
}
