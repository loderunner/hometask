import { CheckIcon } from '@phosphor-icons/react';
import { type ComponentProps, useEffect, useRef } from 'react';
import { twMerge } from 'tailwind-merge';

import { type Group } from '@/shared/api';
import { isGroupDone, visibleTasks } from '@/ui/checklist';

const progress = (group: Group) => {
  const tasks = visibleTasks(group);
  const done = tasks.filter((task) => task.done).length;
  return tasks.length === 0 ? 0 : (done / tasks.length) * 100;
};

type GroupTabProps = {
  group: Group;
  selected: boolean;
  onSelect: () => void;
};

function GroupTab({ group, selected, onSelect }: GroupTabProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const complete = visibleTasks(group).length > 0 && isGroupDone(group);

  useEffect(() => {
    if (selected) {
      ref.current?.scrollIntoView({ inline: 'center', block: 'nearest' });
    }
  }, [selected]);

  return (
    <button
      ref={ref}
      type="button"
      data-color={group.color}
      aria-current={selected}
      onClick={onSelect}
      className="group flex w-17 shrink-0 flex-col items-center gap-1 py-1"
    >
      <span
        className="grid size-14.5 place-items-center rounded-full transition-transform group-aria-current:scale-108"
        style={{
          background: `conic-gradient(var(--accent) ${progress(group)}%, var(--tint-strong) 0)`,
        }}
      >
        <span className="grid size-11.75 place-items-center rounded-full bg-tint text-2xl">
          {complete ? (
            <CheckIcon weight="bold" className="size-6 text-accent" />
          ) : (
            group.emoji
          )}
        </span>
      </span>
      <span className="line-clamp-2 w-full text-center text-[13px] leading-tight font-bold wrap-break-word text-soft group-aria-current:font-extrabold group-aria-current:text-ink">
        {group.name}
      </span>
    </button>
  );
}

/** Props of `GroupTabs`. */
export type GroupTabsProps = Omit<ComponentProps<'nav'>, 'onSelect'> & {
  /** Groups, in display order. */
  groups: Group[];
  /** ID of the group on screen. */
  selectedId: string;
  /** Called with the ID of the tapped group. */
  onSelect: (groupId: string) => void;
};

/**
 * A row of round tabs, one per group, each with a ring that fills up as its
 * tasks get done. `className` is merged over the row's styles; `ref` is the
 * `<nav>`.
 */
export function GroupTabs({
  groups,
  selectedId,
  onSelect,
  className,
  ...props
}: GroupTabsProps) {
  return (
    <nav
      aria-label="Groupes"
      className={twMerge(
        'flex shrink-0 scrollbar-none gap-1 overflow-x-auto px-3 pt-3 pb-2.5',
        className,
      )}
      {...props}
    >
      {groups.map((group) => (
        <GroupTab
          key={group.id}
          group={group}
          selected={group.id === selectedId}
          onSelect={() => onSelect(group.id)}
        />
      ))}
    </nav>
  );
}
