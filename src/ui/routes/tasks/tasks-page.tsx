import { useState } from 'react';

import { type Group, type Task } from '@/shared/api';
import {
  change,
  isGroupDone,
  useChecklist,
  visibleTasks,
} from '@/ui/checklist';
import { GroupTabs } from '@/ui/components/group-tabs';
import { LoadStatus } from '@/ui/components/load-status';

import { GroupFinished } from './group-finished';
import { TaskRow } from './task-row';

const firstUnfinished = (groups: Group[]) =>
  groups.find((group) => !isGroupDone(group));

// The next unfinished group, starting over from the top after the last one.
const nextUnfinished = (groups: Group[], current: Group) => {
  const index = groups.indexOf(current);
  return firstUnfinished([
    ...groups.slice(index + 1),
    ...groups.slice(0, index),
  ]);
};

type GroupTasksProps = {
  group: Group;
  next: Group | undefined;
  onSelect: (groupId: string) => void;
};

function GroupTasks({ group, next, onSelect }: GroupTasksProps) {
  const [celebrating, setCelebrating] = useState(false);
  const tasks = visibleTasks(group);
  const done = tasks.filter((task) => task.done).length;

  const toggle = (task: Task) => {
    setCelebrating(!task.done && done === tasks.length - 1);
    change({ type: 'setDone', taskIds: [task.id], done: !task.done });
  };

  return (
    <main
      data-color={group.color}
      className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-t-[30px] bg-tint px-4.5 pt-5.5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
    >
      <div className="mx-auto max-w-lg">
        <h1 className="text-[32px] leading-tight font-extrabold wrap-break-word">
          {group.name}
        </h1>
        <p className="mt-1 text-[17px] font-bold text-accent">
          {done} sur {tasks.length}
        </p>
        <ul className="mt-5 flex flex-col gap-2.5">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskRow task={task} onToggle={() => toggle(task)} />
            </li>
          ))}
        </ul>
        {done === tasks.length && (
          <GroupFinished
            group={group}
            next={next}
            celebrating={celebrating}
            onSelect={onSelect}
          />
        )}
      </div>
    </main>
  );
}

type TasksViewProps = {
  groups: Group[];
};

function TasksView({ groups }: TasksViewProps) {
  const [selectedId, setSelectedId] = useState(
    () => firstUnfinished(groups)?.id ?? groups.at(0)?.id,
  );
  const selected =
    groups.find(({ id }) => id === selectedId) ??
    firstUnfinished(groups) ??
    groups.at(0);

  if (selected === undefined) {
    return (
      <main className="grid h-full place-items-center p-6 text-center text-2xl font-extrabold">
        Rien à faire pour le moment.
      </main>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <GroupTabs
        groups={groups}
        selectedId={selected.id}
        onSelect={setSelectedId}
        className="sm:justify-center"
      />
      <GroupTasks
        key={selected.id}
        group={selected}
        next={nextUnfinished(groups, selected)}
        onSelect={setSelectedId}
      />
    </div>
  );
}

/** The checklist, one group at a time. Works offline without saying so. */
export function TasksPage() {
  const { checklist, failed, retry } = useChecklist();
  if (checklist === undefined) {
    return <LoadStatus failed={failed} onRetry={retry} />;
  }
  const groups = checklist.groups.filter(
    (group) => visibleTasks(group).length > 0,
  );
  return <TasksView groups={groups} />;
}
