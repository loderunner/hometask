import { type ComponentProps } from 'react';
import { twMerge } from 'tailwind-merge';

import { Button } from './button';

/** Props of `LoadStatus`. */
export type LoadStatusProps = ComponentProps<'main'> & {
  /** Whether loading failed. */
  failed: boolean;
  /** Loads again. */
  onRetry: () => void;
};

/**
 * Fills the screen while there is no checklist to show. `className` is merged
 * over its styles; `ref` is the `<main>`.
 */
export function LoadStatus({
  failed,
  onRetry,
  className,
  ...props
}: LoadStatusProps) {
  return (
    <main
      className={twMerge(
        'flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-lg font-bold',
        className,
      )}
      {...props}
    >
      {failed ? (
        <>
          <p>Impossible de charger la liste.</p>
          <Button variant="primary" onClick={onRetry}>
            Réessayer
          </Button>
        </>
      ) : (
        <p className="text-soft">Chargement…</p>
      )}
    </main>
  );
}
