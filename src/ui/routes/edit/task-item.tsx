import { CheckIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react';

import { type Task } from '@/shared/api';
import { change } from '@/ui/checklist';

/** Props of `TaskItem`. */
export type TaskItemProps = {
  /** The task. */
  task: Task;
  /** Called when the title is tapped. */
  onEdit: () => void;
};

/** A task in the editor: mark it done, edit it, or hide it. */
export function TaskItem({ task, onEdit }: TaskItemProps) {
  const VisibilityIcon = task.hidden ? EyeSlashIcon : EyeIcon;
  const detail = task.hidden ? 'Masquée' : task.note;

  return (
    <>
      <button
        type="button"
        aria-pressed={task.done}
        aria-label={`Faite : ${task.title}`}
        onClick={() =>
          change({ type: 'setDone', taskIds: [task.id], done: !task.done })
        }
        className="group grid size-11 shrink-0 place-items-center"
      >
        <span className="grid size-6.5 place-items-center rounded-full border-[2.5px] border-accent text-tint group-aria-pressed:bg-accent">
          {task.done && <CheckIcon weight="bold" className="size-3.5" />}
        </span>
      </button>
      <button
        type="button"
        data-hidden={task.hidden}
        onClick={onEdit}
        className="min-h-12 min-w-0 flex-1 px-1 py-2 text-left leading-tight font-bold wrap-break-word data-[hidden=true]:opacity-60"
      >
        {task.title}
        {detail !== '' && (
          <span className="block truncate text-sm font-medium text-soft">
            {detail}
          </span>
        )}
      </button>
      <button
        type="button"
        aria-label={`${task.hidden ? 'Afficher' : 'Masquer'} : ${task.title}`}
        onClick={() =>
          change({ type: 'setHidden', taskId: task.id, hidden: !task.hidden })
        }
        className="grid size-12 shrink-0 place-items-center text-soft"
      >
        <VisibilityIcon weight="bold" className="size-5.5" />
      </button>
    </>
  );
}
