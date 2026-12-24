import { describe, expect, it } from 'vitest';

import { type Change, type Checklist, type Task } from '@/shared/api';

import { applyChange, applyChanges } from './apply-change';

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: `Task ${id}`,
  note: '',
  done: false,
  hidden: false,
  ...overrides,
});

const checklist: Checklist = {
  groups: [
    {
      id: 'kitchen',
      name: 'Cuisine',
      emoji: '🍳',
      color: 'orange',
      tasks: [task('a', { done: true }), task('b'), task('c')],
    },
    {
      id: 'bathroom',
      name: 'Salle de bain',
      emoji: '🛁',
      color: 'blue',
      tasks: [task('d', { done: true, hidden: true })],
    },
  ],
};

const taskIds = ({ groups }: Checklist) =>
  groups.map(({ tasks }) => tasks.map(({ id }) => id));
const doneIds = ({ groups }: Checklist) =>
  groups.flatMap(({ tasks }) => tasks.filter((t) => t.done).map((t) => t.id));
const groupIds = ({ groups }: Checklist) => groups.map(({ id }) => id);

const newGroup = {
  id: 'laundry',
  name: 'Linge',
  emoji: '🧺',
  color: 'pink',
  tasks: [],
} as const;

const everyChange: Change[] = [
  { type: 'setDone', taskIds: ['b', 'c'], done: true },
  { type: 'reset' },
  {
    type: 'addGroup',
    group: { ...newGroup, tasks: [] },
    beforeId: 'bathroom',
  },
  {
    type: 'updateGroup',
    groupId: 'kitchen',
    name: 'Coin cuisine',
    emoji: '🍽️',
    color: 'teal',
  },
  { type: 'moveGroup', groupId: 'kitchen', beforeId: null },
  { type: 'removeGroup', groupId: 'kitchen' },
  { type: 'addTask', groupId: 'kitchen', task: task('e'), beforeId: 'b' },
  { type: 'updateTask', taskId: 'a', title: 'New', note: 'Note' },
  { type: 'setHidden', taskId: 'a', hidden: true },
  { type: 'moveTask', taskId: 'a', groupId: 'bathroom', beforeId: 'd' },
  { type: 'removeTask', taskId: 'a' },
];

describe('applyChange', () => {
  it.each(everyChange)('gives the same result twice: $type', (change) => {
    const once = applyChange(checklist, change);
    expect(once).not.toEqual(checklist);
    expect(applyChange(once, change)).toEqual(once);
  });

  it('marks only the listed tasks', () => {
    const change: Change = { type: 'setDone', taskIds: ['b'], done: true };
    expect(doneIds(applyChange(checklist, change))).toEqual(['a', 'b', 'd']);
  });

  it('resets every task and keeps hidden ones hidden', () => {
    const result = applyChange(checklist, { type: 'reset' });
    expect(doneIds(result)).toEqual([]);
    expect(result.groups[1]?.tasks[0]?.hidden).toBe(true);
  });

  it('reorders a task inside its group', () => {
    const change: Change = {
      type: 'moveTask',
      taskId: 'c',
      groupId: 'kitchen',
      beforeId: 'a',
    };
    expect(taskIds(applyChange(checklist, change))).toEqual([
      ['c', 'a', 'b'],
      ['d'],
    ]);
  });

  it('moves a task to another group and keeps its state', () => {
    const change: Change = {
      type: 'moveTask',
      taskId: 'a',
      groupId: 'bathroom',
      beforeId: null,
    };
    const result = applyChange(checklist, change);
    expect(taskIds(result)).toEqual([
      ['b', 'c'],
      ['d', 'a'],
    ]);
    expect(doneIds(result)).toContain('a');
  });

  it('keeps a task whose destination group is gone', () => {
    const change: Change = {
      type: 'moveTask',
      taskId: 'a',
      groupId: 'gone',
      beforeId: null,
    };
    expect(applyChange(checklist, change)).toEqual(checklist);
  });

  it('inserts at the end when the next sibling is gone', () => {
    const change: Change = {
      type: 'moveGroup',
      groupId: 'kitchen',
      beforeId: 'gone',
    };
    expect(groupIds(applyChange(checklist, change))).toEqual([
      'bathroom',
      'kitchen',
    ]);
  });

  it('ignores a tick for a removed task', () => {
    const change: Change = { type: 'setDone', taskIds: ['gone'], done: true };
    expect(applyChange(checklist, change)).toEqual(checklist);
  });
});

describe('applyChanges', () => {
  it('lets a tick that arrives after a reset win', () => {
    const result = applyChanges(checklist, [
      { type: 'reset' },
      { type: 'setDone', taskIds: ['b'], done: true },
    ]);
    expect(doneIds(result)).toEqual(['b']);
  });
});
