import { CheckIcon } from '@phosphor-icons/react';

import { type Task } from '@/shared/api';

/** Props of `TaskRow`. */
export type TaskRowProps = {
  /** The task. */
  task: Task;
  /** Called when the row is tapped. */
  onToggle: () => void;
};

/** A task as one large button: tap to mark it done, tap again to undo. */
export function TaskRow({ task, onToggle }: TaskRowProps) {
  return (
    <button
      type="button"
      aria-pressed={task.done}
      onClick={onToggle}
      className="group flex min-h-17 w-full items-center gap-3.5 rounded-[20px] bg-card px-4 py-3 text-left aria-pressed:bg-transparent"
    >
      <span className="grid size-8.5 shrink-0 place-items-center rounded-full border-3 border-accent text-tint group-aria-pressed:animate-pop group-aria-pressed:bg-accent motion-reduce:animate-none">
        {task.done && <CheckIcon weight="bold" className="size-5" />}
      </span>
      <span className="min-w-0 flex-1 wrap-break-word group-aria-pressed:opacity-60">
        <span className="block text-[19px] leading-tight font-bold group-aria-pressed:line-through">
          {task.title}
        </span>
        {task.note !== '' && (
          <span className="mt-0.5 block text-[15px] whitespace-pre-line text-soft">
            {task.note}
          </span>
        )}
      </span>
    </button>
  );
}
