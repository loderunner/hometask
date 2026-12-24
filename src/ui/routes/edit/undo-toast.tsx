import { useEffect } from 'react';

import { type Change } from '@/shared/api';
import { change } from '@/ui/checklist';

const VISIBLE_MS = 7000;

/** Something that was just done and how to take it back. */
export type Undoable = {
  /** What was done. */
  message: string;
  /** Takes it back. */
  undo: Change;
};

/** Props of `UndoToast`. */
export type UndoToastProps = {
  /** What can be undone. */
  undoable: Undoable;
  /** Called after an undo, or when time is up. */
  onClose: () => void;
};

/** A message at the bottom of the screen with a few seconds to undo. */
export function UndoToast({ undoable, onClose }: UndoToastProps) {
  // Only a new message restarts the countdown, not a new `onClose`.
  useEffect(() => {
    const timer = setTimeout(onClose, VISIBLE_MS);
    return () => clearTimeout(timer);
    // oxlint-disable-next-line react/exhaustive-deps
  }, [undoable]);

  const undo = () => {
    change(undoable.undo);
    onClose();
  };

  return (
    <output className="fixed inset-x-3 bottom-[calc(0.875rem+env(safe-area-inset-bottom))] z-10 mx-auto flex max-w-lg items-center gap-2 rounded-[18px] bg-ink py-1.5 pr-2 pl-4.5 font-bold text-page">
      <span className="flex-1">{undoable.message}</span>
      <button
        type="button"
        onClick={undo}
        className="min-h-11 px-3.5 font-extrabold underline"
      >
        Annuler
      </button>
    </output>
  );
}
