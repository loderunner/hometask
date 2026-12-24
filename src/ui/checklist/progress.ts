import { type Group, type Task } from '@/shared/api';

/**
 * Tasks of a group that are part of the current checklist.
 *
 * @param group - The group.
 */
export function visibleTasks(group: Group): Task[] {
  return group.tasks.filter(({ hidden }) => !hidden);
}

/**
 * Whether every visible task of a group is done.
 *
 * @param group - The group.
 */
export function isGroupDone(group: Group): boolean {
  return visibleTasks(group).every(({ done }) => done);
}
