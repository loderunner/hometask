import { type Group } from '@/shared/api';
import { change } from '@/ui/checklist';
import { Button } from '@/ui/components/button';

import { Sheet } from './sheet';
import { SortableList } from './sortable-list';

/** Props of `OrderDialog`. */
export type OrderDialogProps = {
  /** Groups, in display order. */
  groups: Group[];
  /** Closes the dialog. */
  onClose: () => void;
};

/** Reorders the groups. Each drop is saved right away. */
export function OrderDialog({ groups, onClose }: OrderDialogProps) {
  const items = groups.map(({ id, name, emoji }) => ({
    id,
    label: name,
    content: (
      <span className="min-w-0 flex-1 py-2 pr-3 font-bold wrap-break-word">
        {emoji} {name}
      </span>
    ),
  }));

  return (
    <Sheet onClose={onClose}>
      <Sheet.Title>Ordre des groupes</Sheet.Title>
      <SortableList
        items={items}
        onMove={(groupId, beforeId) =>
          change({ type: 'moveGroup', groupId, beforeId })
        }
      />
      <div className="mt-4 flex justify-end">
        <Button variant="primary" onClick={onClose}>
          Terminé
        </Button>
      </div>
    </Sheet>
  );
}
