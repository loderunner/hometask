import { type CSSProperties, useEffect, useRef } from 'react';

import { type Group } from '@/shared/api';

const DOTS = 16;

const dotStyle = (
  index: number,
): CSSProperties & Record<`--${string}`, string> => {
  const angle = (index / DOTS) * 4 * Math.PI;
  const spread = index % 3;
  return {
    '--fly-x': `${Math.round(Math.cos(angle) * (70 + spread * 35))}px`,
    '--fly-y': `${Math.round(Math.sin(angle) * (40 + spread * 25))}px`,
    background: `oklch(0.72 0.13 ${(index * 47) % 360})`,
  };
};

const dots = Array.from({ length: DOTS }, (_, index) => (
  <span
    key={index}
    className="absolute top-1/2 left-1/2 size-2.5 animate-fly rounded-full opacity-0"
    style={dotStyle(index)}
  />
));

/** Props of `GroupFinished`. */
export type GroupFinishedProps = {
  /** The finished group. */
  group: Group;
  /** The next group with something to do. `undefined` when all is done. */
  next: Group | undefined;
  /** Whether the group was finished just now. */
  celebrating: boolean;
  /** Called with the ID of the next group. */
  onSelect: (groupId: string) => void;
};

/** Shown under a finished group: a word of praise and where to go next. */
export function GroupFinished({
  group,
  next,
  celebrating,
  onSelect,
}: GroupFinishedProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (celebrating) {
      ref.current?.scrollIntoView({ block: 'end' });
    }
  }, [celebrating]);

  return (
    <div ref={ref} className="scroll-mb-6">
      <output className="relative block px-2 pt-6 pb-4 text-center text-[22px] leading-tight font-extrabold wrap-break-word">
        {celebrating && (
          <span aria-hidden="true" className="motion-reduce:hidden">
            {dots}
          </span>
        )}
        {next === undefined
          ? 'Tout est fait. Merci !'
          : `${group.name} : c’est fini !`}
      </output>
      {next !== undefined && (
        <button
          type="button"
          onClick={() => onSelect(next.id)}
          className="flex min-h-17 w-full items-center gap-3 rounded-[22px] bg-ink px-5 py-2.5 text-left text-page"
        >
          <span className="min-w-0 flex-1 wrap-break-word">
            <span className="block text-[15px]">Ensuite</span>
            <span className="block text-[19px] leading-tight font-extrabold">
              {next.name}
            </span>
          </span>
          <span aria-hidden="true" className="text-3xl">
            {next.emoji}
          </span>
        </button>
      )}
    </div>
  );
}
