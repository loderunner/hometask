import { lazy, Suspense } from 'react';

import { type EmojiGridProps } from './emoji-grid';

// The list of emojis is larger than the rest of the app.
const EmojiGrid = lazy(async () => {
  const { EmojiGrid: component } = await import('./emoji-grid');
  return { default: component };
});

/** Picks any emoji: browse, search in French, or type one from the keyboard. */
export function EmojiPicker(props: EmojiGridProps) {
  return (
    <div className="h-[60dvh]">
      <Suspense fallback={<p className="text-soft">Chargement…</p>}>
        <EmojiGrid {...props} />
      </Suspense>
    </div>
  );
}
