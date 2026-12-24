import { useEffect } from 'react';

import { type Change } from '@/shared/api';
import { change } from '@/ui/checklist';

const VISIBLE_MS = 7000;

/** Something that was just done. */
export type Notice = {
  /** What was done. */
  message: string;
  /** Takes it back. Leave it out when there is nothing to undo. */
  undo?: Change;
};

/** Props of `Toast`. */
export type ToastProps = {
  /** What to show. */
  notice: Notice;
  /** Called after an undo, or when time is up. */
  onClose: () => void;
};

/** A message at the bottom of the screen, with a few seconds to undo. */
export function Toast({ notice, onClose }: ToastProps) {
  const { message, undo } = notice;

  // Only a new notice restarts the countdown, not a new `onClose`.
  useEffect(() => {
    const timer = setTimeout(onClose, VISIBLE_MS);
    return () => clearTimeout(timer);
    // oxlint-disable-next-line react/exhaustive-deps
  }, [notice]);

  const undoAndClose = (item: Change) => {
    change(item);
    onClose();
  };

  return (
    <output className="fixed inset-x-3 bottom-[calc(0.875rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-lg items-center gap-2 rounded-[18px] bg-ink py-1.5 pr-2 pl-4.5 font-bold text-page">
      <span className="flex min-h-11 flex-1 items-center">{message}</span>
      {undo !== undefined && (
        <button
          type="button"
          onClick={() => undoAndClose(undo)}
          className="min-h-11 px-3.5 font-extrabold underline"
        >
          Annuler
        </button>
      )}
    </output>
  );
}
