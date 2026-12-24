import { type Change, type Checklist, type Task } from '@/shared/api';

type Identified = { id: string };

const insertBefore = <T extends Identified>(
  items: T[],
  item: T,
  beforeId: string | null,
): T[] => {
  const others = items.filter(({ id }) => id !== item.id);
  const index = others.findIndex(({ id }) => id === beforeId);
  return index === -1 ? [...others, item] : others.toSpliced(index, 0, item);
};

const updateTasks = (
  checklist: Checklist,
  update: (task: Task) => Task,
): Checklist => ({
  groups: checklist.groups.map((group) => ({
    ...group,
    tasks: group.tasks.map(update),
  })),
});

const updateGroupTasks = (
  checklist: Checklist,
  groupId: string,
  update: (tasks: Task[]) => Task[],
): Checklist => ({
  groups: checklist.groups.map((group) =>
    group.id === groupId ? { ...group, tasks: update(group.tasks) } : group,
  ),
});

const withoutTask = (checklist: Checklist, taskId: string): Checklist => ({
  groups: checklist.groups.map((group) => ({
    ...group,
    tasks: group.tasks.filter(({ id }) => id !== taskId),
  })),
});

/**
 * Applies one change and returns the new checklist. The server and the SPA both
 * use it, so what a phone shows before syncing is what the server will store.
 *
 * A change whose target is gone does nothing: the other person may have removed
 * it while this one was offline.
 *
 * @param checklist - The checklist to change. It is not modified.
 * @param change - What to do.
 */
export function applyChange(checklist: Checklist, change: Change): Checklist {
  const { groups } = checklist;
  switch (change.type) {
    case 'setDone': {
      const ids = new Set(change.taskIds);
      return updateTasks(checklist, (task) =>
        ids.has(task.id) ? { ...task, done: change.done } : task,
      );
    }
    case 'reset':
      return updateTasks(checklist, (task) => ({ ...task, done: false }));
    case 'addGroup':
      return groups.some(({ id }) => id === change.group.id)
        ? checklist
        : { groups: insertBefore(groups, change.group, change.beforeId) };
    case 'updateGroup': {
      const { groupId, name, emoji, color } = change;
      return {
        groups: groups.map((group) =>
          group.id === groupId ? { ...group, name, emoji, color } : group,
        ),
      };
    }
    case 'moveGroup': {
      const group = groups.find(({ id }) => id === change.groupId);
      return group === undefined || change.beforeId === group.id
        ? checklist
        : { groups: insertBefore(groups, group, change.beforeId) };
    }
    case 'removeGroup':
      return { groups: groups.filter(({ id }) => id !== change.groupId) };
    case 'addTask': {
      const { groupId, task, beforeId } = change;
      const known = groups.some(({ tasks }) =>
        tasks.some(({ id }) => id === task.id),
      );
      return known
        ? checklist
        : updateGroupTasks(checklist, groupId, (tasks) =>
            insertBefore(tasks, task, beforeId),
          );
    }
    case 'updateTask': {
      const { taskId, title, note } = change;
      return updateTasks(checklist, (task) =>
        task.id === taskId ? { ...task, title, note } : task,
      );
    }
    case 'setHidden': {
      const { taskId, hidden } = change;
      return updateTasks(checklist, (task) =>
        task.id === taskId ? { ...task, hidden } : task,
      );
    }
    case 'moveTask': {
      const { taskId, groupId, beforeId } = change;
      const task = groups
        .flatMap(({ tasks }) => tasks)
        .find(({ id }) => id === taskId);
      const reachable = groups.some(({ id }) => id === groupId);
      return task === undefined || !reachable || beforeId === taskId
        ? checklist
        : updateGroupTasks(withoutTask(checklist, taskId), groupId, (tasks) =>
            insertBefore(tasks, task, beforeId),
          );
    }
    case 'removeTask':
      return withoutTask(checklist, change.taskId);
  }
}

/**
 * Applies changes in order.
 *
 * @param checklist - The checklist to change. It is not modified.
 * @param changes - What to do.
 */
export function applyChanges(
  checklist: Checklist,
  changes: Change[],
): Checklist {
  return changes.reduce(applyChange, checklist);
}
