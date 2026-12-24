import { Dialog } from '@base-ui/react/dialog';
import { type ReactNode } from 'react';

/** Props of `Sheet`. */
export type SheetProps = {
  /** Called when the sheet asks to close: Escape or a tap outside. */
  onClose: () => void;
  /** Contents, starting with a `Sheet.Title`. */
  children: ReactNode;
};

/** Props of `Sheet.Title`. */
export type SheetTitleProps = {
  /** The title. */
  children: ReactNode;
};

/** A dialog that covers the bottom of the screen. Open while it is rendered. */
export function Sheet({ onClose, children }: SheetProps) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 bg-black/40" />
        <Dialog.Popup className="fixed inset-x-0 bottom-0 mx-auto max-h-[92dvh] max-w-xl overflow-y-auto rounded-t-[28px] bg-page px-4.5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

Sheet.Title = function SheetTitle({ children }: SheetTitleProps) {
  return (
    <Dialog.Title className="mb-3.5 text-[22px] font-extrabold">
      {children}
    </Dialog.Title>
  );
};
