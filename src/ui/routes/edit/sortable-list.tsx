import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { type ReactNode } from 'react';

type SortableRowProps = {
  id: string;
  label: string;
  children: ReactNode;
};

function SortableRow({ id, label, children }: SortableRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging: dragging,
  } = useSortable({ id });

  return (
    <li
      ref={setNodeRef}
      data-dragging={dragging}
      style={{
        // Not `Transform`: rows of different heights must not be stretched.
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      className="flex items-center rounded-2xl bg-card data-[dragging=true]:relative data-[dragging=true]:z-1 data-[dragging=true]:shadow-lg"
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Déplacer ${label}`}
        className="grid h-12 w-9 shrink-0 cursor-grab touch-none place-items-center text-soft"
      >
        <DotsSixVerticalIcon weight="bold" className="size-6" />
      </button>
      {children}
    </li>
  );
}

/** An item of a `SortableList`. */
export type SortableItem = {
  /** Unique ID. */
  id: string;
  /** Name for screen readers. */
  label: string;
  /** Contents of the row, after the handle. */
  content: ReactNode;
};

/** Props of `SortableList`. */
export type SortableListProps = {
  /** Items, in display order. */
  items: SortableItem[];
  /**
   * Called when an item is dropped somewhere else, with its ID and the ID of
   * the item now after it (`null` at the end).
   */
  onMove: (id: string, beforeId: string | null) => void;
};

/** A vertical list whose rows are reordered by dragging their handle. */
export function SortableList({ items, onMove }: SortableListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const ids = items.map(({ id }) => id);

  const drop = ({ active, over }: DragEndEvent) => {
    if (over === null || active.id === over.id) {
      return;
    }
    const id = String(active.id);
    const to = ids.indexOf(String(over.id));
    const moved = arrayMove(ids, ids.indexOf(id), to);
    onMove(id, moved[to + 1] ?? null);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={drop}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-1.5">
          {items.map(({ id, label, content }) => (
            <SortableRow key={id} id={id} label={label}>
              {content}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
