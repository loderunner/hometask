import { type SubmitEvent, useState } from 'react';

import { type Group, LIMITS, type Task } from '@/shared/api';
import { change } from '@/ui/checklist';
import { Button } from '@/ui/components/button';

import { fieldClasses, labelClasses } from './field';
import { Sheet } from './sheet';

/** Props of `TaskDialog`. */
export type TaskDialogProps = {
  /** The task to edit. */
  task: Task;
  /** ID of the group the task is in. */
  groupId: string;
  /** Groups the task can move to. */
  groups: Group[];
  /** Closes the dialog. */
  onClose: () => void;
  /** Removes the task. */
  onRemove: () => void;
};

/** Edits a task's title, note and group. Closing it any way saves. */
export function TaskDialog({
  task,
  groupId,
  groups,
  onClose,
  onRemove,
}: TaskDialogProps) {
  const [title, setTitle] = useState(task.title);
  const [note, setNote] = useState(task.note);
  const [destination, setDestination] = useState(groupId);

  const save = () => {
    // An emptied title keeps the old one.
    const values = {
      title: title.trim() === '' ? task.title : title.trim(),
      note: note.trim(),
    };
    if (values.title !== task.title || values.note !== task.note) {
      change({ type: 'updateTask', taskId: task.id, ...values });
    }
    if (destination !== groupId) {
      change({
        type: 'moveTask',
        taskId: task.id,
        groupId: destination,
        beforeId: null,
      });
    }
    onClose();
  };

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    save();
  };

  const remove = () => {
    onRemove();
    onClose();
  };

  return (
    <Sheet onClose={save}>
      <Sheet.Title>Modifier la tâche</Sheet.Title>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <label className={labelClasses}>
          Tâche
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={LIMITS.taskTitle}
            autoComplete="off"
            className={fieldClasses}
          />
        </label>
        <label className={labelClasses}>
          Note
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            maxLength={LIMITS.taskNote}
            rows={2}
            placeholder="Facultatif"
            className={`${fieldClasses} py-2.5`}
          />
        </label>
        <label className={labelClasses}>
          Groupe
          <select
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            className={fieldClasses}
          >
            {groups.map(({ id, name, emoji }) => (
              <option key={id} value={id}>
                {emoji} {name}
              </option>
            ))}
          </select>
        </label>
        <div className="mt-1 flex justify-between gap-2">
          <Button variant="danger" onClick={remove}>
            Supprimer
          </Button>
          <Button variant="primary" type="submit">
            Terminé
          </Button>
        </div>
      </form>
    </Sheet>
  );
}
