import { type SubmitEvent, useState } from 'react';

import {
  type Group,
  GROUP_COLORS,
  type GroupColor,
  LIMITS,
} from '@/shared/api';
import { Button } from '@/ui/components/button';

import { EmojiPicker } from './emoji-picker';
import { fieldClasses, labelClasses } from './field';
import { Sheet } from './sheet';

const COLOR_NAMES: Record<GroupColor, string> = {
  orange: 'Orange',
  yellow: 'Jaune',
  green: 'Vert',
  teal: 'Turquoise',
  blue: 'Bleu',
  indigo: 'Indigo',
  purple: 'Violet',
  pink: 'Rose',
};

/** What the dialog edits. */
export type GroupValues = Pick<Group, 'name' | 'emoji' | 'color'>;

/** Props of `GroupDialog`. */
export type GroupDialogProps = {
  /** The group to edit. Leave it out to create one. */
  group?: Group;
  /** Closes the dialog. */
  onClose: () => void;
  /** Called with the new values, if they changed. */
  onSave: (values: GroupValues) => void;
  /** Removes the group. */
  onRemove?: () => void;
};

/**
 * Edits or creates a group. Closing it any way saves an existing group, and
 * discards a new one.
 */
export function GroupDialog({
  group,
  onClose,
  onSave,
  onRemove,
}: GroupDialogProps) {
  const [name, setName] = useState(group?.name ?? '');
  const [emoji, setEmoji] = useState(group?.emoji ?? '🧹');
  const [color, setColor] = useState<GroupColor>(group?.color ?? 'teal');
  const [picking, setPicking] = useState(false);
  const newName = name.trim() === '' ? group?.name : name.trim();

  const save = () => {
    const changed =
      newName !== group?.name ||
      emoji !== group?.emoji ||
      color !== group.color;
    if (newName !== undefined && changed) {
      onSave({ name: newName, emoji, color });
    }
    onClose();
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    save();
  };

  const remove = () => {
    onRemove?.();
    onClose();
  };

  if (picking) {
    return (
      <Sheet onClose={() => setPicking(false)}>
        <Sheet.Title>Choisir un emoji</Sheet.Title>
        <EmojiPicker
          onPick={(picked) => {
            setEmoji(picked);
            setPicking(false);
          }}
        />
      </Sheet>
    );
  }

  return (
    <Sheet onClose={group === undefined ? onClose : save}>
      <Sheet.Title>
        {group === undefined ? 'Nouveau groupe' : 'Modifier le groupe'}
      </Sheet.Title>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div data-color={color} className="flex items-end gap-2.5">
          <button
            type="button"
            aria-label={`Changer l’emoji ${emoji}`}
            onClick={() => setPicking(true)}
            className="grid size-17 shrink-0 place-items-center rounded-[20px] bg-tint text-4xl inset-ring-2 inset-ring-tint-strong"
          >
            {emoji}
          </button>
          <label className={`${labelClasses} min-w-0 flex-1`}>
            Nom
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={LIMITS.groupName}
              placeholder="Cuisine, Linge…"
              autoComplete="off"
              className={fieldClasses}
            />
          </label>
        </div>
        <fieldset className="grid grid-cols-[repeat(auto-fill,minmax(--spacing(11),1fr))] gap-2">
          <legend className="mb-1 text-[15px] font-bold">Couleur</legend>
          {GROUP_COLORS.map((option) => (
            <label
              key={option}
              data-color={option}
              className="relative block h-11 cursor-pointer rounded-2xl bg-tint-strong has-checked:inset-ring-3 has-checked:inset-ring-ink has-focus-visible:outline-3"
            >
              <input
                type="radio"
                name="color"
                value={option}
                checked={option === color}
                onChange={() => setColor(option)}
                className="sr-only"
              />
              <span className="sr-only">{COLOR_NAMES[option]}</span>
            </label>
          ))}
        </fieldset>
        <div className="flex justify-between gap-2">
          {onRemove === undefined ? (
            <Button onClick={onClose}>Annuler</Button>
          ) : (
            <Button variant="danger" onClick={remove}>
              Supprimer
            </Button>
          )}
          <Button
            variant="primary"
            type="submit"
            disabled={newName === undefined}
          >
            {group === undefined ? 'Créer' : 'Terminé'}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
