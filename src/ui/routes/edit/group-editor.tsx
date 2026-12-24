import { PlusIcon } from '@phosphor-icons/react';
import { type SubmitEvent, useState } from 'react';

import { type Change, type Group, LIMITS, type Task } from '@/shared/api';
import { change } from '@/ui/checklist';

import { fieldClasses } from './field';
import { GroupDialog } from './group-dialog';
import { SortableList } from './sortable-list';
import { TaskDialog } from './task-dialog';
import { TaskItem } from './task-item';

type AddTaskFormProps = {
  group: Group;
};

function AddTaskForm({ group }: AddTaskFormProps) {
  const [title, setTitle] = useState('');

  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (title.trim() === '') {
      return;
    }
    const task: Task = {
      id: crypto.randomUUID(),
      title: title.trim(),
      note: '',
      done: false,
      hidden: false,
    };
    change({ type: 'addTask', groupId: group.id, task, beforeId: null });
    setTitle('');
  };

  return (
    <form onSubmit={add} className="mt-2 flex gap-1.5">
      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={LIMITS.taskTitle}
        aria-label="Nouvelle tâche"
        placeholder="Ajouter une tâche"
        autoComplete="off"
        enterKeyHint="done"
        className={fieldClasses}
      />
      <button
        type="submit"
        aria-label="Ajouter"
        className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent text-tint"
      >
        <PlusIcon weight="bold" className="size-5.5" />
      </button>
    </form>
  );
}

const nextId = (items: { id: string }[], id: string) =>
  items[items.findIndex((item) => item.id === id) + 1]?.id ?? null;

/** Props of `GroupEditor`. */
export type GroupEditorProps = {
  /** The group to edit. */
  group: Group;
  /** Every group, as destinations for tasks. */
  groups: Group[];
  /** Applies a change and offers to undo it. */
  onChangeWithUndo: (item: Change, message: string, undo: Change) => void;
};

/** One group with its tasks, all editable. */
export function GroupEditor({
  group,
  groups,
  onChangeWithUndo,
}: GroupEditorProps) {
  const [editingGroup, setEditingGroup] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string>();
  const editingTask = group.tasks.find(({ id }) => id === editingTaskId);

  const removeGroup = () => {
    onChangeWithUndo(
      { type: 'removeGroup', groupId: group.id },
      'Groupe supprimé',
      { type: 'addGroup', group, beforeId: nextId(groups, group.id) },
    );
  };

  const removeTask = (task: Task) => {
    onChangeWithUndo(
      { type: 'removeTask', taskId: task.id },
      'Tâche supprimée',
      {
        type: 'addTask',
        groupId: group.id,
        task,
        beforeId: nextId(group.tasks, task.id),
      },
    );
  };

  const items = group.tasks.map((task) => ({
    id: task.id,
    label: task.title,
    content: <TaskItem task={task} onEdit={() => setEditingTaskId(task.id)} />,
  }));

  return (
    <section
      data-color={group.color}
      className="rounded-3xl bg-tint px-2 pt-2 pb-2.5"
    >
      <button
        type="button"
        onClick={() => setEditingGroup(true)}
        className="flex min-h-12 w-full items-center gap-2.5 px-2 text-left"
      >
        <span className="text-xl">{group.emoji}</span>
        <span className="min-w-0 flex-1 text-xl font-extrabold wrap-break-word">
          {group.name}
        </span>
        <span className="text-sm font-bold text-accent">Modifier</span>
      </button>
      <SortableList
        items={items}
        onMove={(taskId, beforeId) =>
          change({ type: 'moveTask', taskId, groupId: group.id, beforeId })
        }
      />
      <AddTaskForm group={group} />
      {editingGroup && (
        <GroupDialog
          group={group}
          onClose={() => setEditingGroup(false)}
          onSave={(values) =>
            change({ type: 'updateGroup', groupId: group.id, ...values })
          }
          onRemove={removeGroup}
        />
      )}
      {editingTask !== undefined && (
        <TaskDialog
          task={editingTask}
          groupId={group.id}
          groups={groups}
          onClose={() => setEditingTaskId(undefined)}
          onRemove={() => removeTask(editingTask)}
        />
      )}
    </section>
  );
}
