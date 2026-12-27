import { Menu } from '@base-ui/react/menu';
import {
  ArrowClockwiseIcon,
  ArrowCounterClockwiseIcon,
  ArrowsDownUpIcon,
  CaretDownIcon,
  ExportIcon,
  ListIcon,
  PlusIcon,
  RobotIcon,
} from '@phosphor-icons/react';
import { type ReactNode } from 'react';

import { Button } from '@/ui/components/button';

import { assistantPrompt } from './assistant-prompt';
import { share } from './share';
import { updateApp } from './update-app';

type ItemProps = {
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

function Item({ disabled = false, onClick, children }: ItemProps) {
  return (
    <Menu.Item
      disabled={disabled}
      onClick={onClick}
      className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl px-3.5 font-bold outline-none data-disabled:cursor-not-allowed data-disabled:opacity-50 data-highlighted:bg-page [&>svg]:size-5.5 [&>svg]:shrink-0"
    >
      {children}
    </Menu.Item>
  );
}

function Separator() {
  return <Menu.Separator className="mx-3.5 my-1 h-0.5 bg-line" />;
}

/** Props of `EditMenu`. */
export type EditMenuProps = {
  /** Whether a task is done, so there is something to reset. */
  resettable: boolean;
  /** Whether there are several groups to put in order. */
  sortable: boolean;
  /** Called to mark every task not done. */
  onReset: () => void;
  /** Called to create a group. */
  onNewGroup: () => void;
  /** Called to change the order of the groups. */
  onSort: () => void;
  /** Called with a message to show. */
  onNotice: (message: string) => void;
};

/** The editor's menu: everything that isn't about one task or one group. */
export function EditMenu({
  resettable,
  sortable,
  onReset,
  onNewGroup,
  onSort,
  onNotice,
}: EditMenuProps) {
  const url = new URL('/', window.location.href).href;

  const shareList = () =>
    share({
      shared: { url },
      copiedMessage: 'Lien de la liste copié',
      failedMessage: `Partage impossible. L’adresse : ${url}`,
      onNotice,
    });

  const shareAssistantPrompt = () =>
    share({
      shared: { text: assistantPrompt(window.location.origin) },
      copiedMessage: 'Message pour l’assistant copié',
      failedMessage: 'Partage impossible. Réessayez.',
      onNotice,
    });

  const reload = async () => {
    onNotice('Mise à jour de l’application…');
    await updateApp();
    window.location.reload();
  };

  return (
    <Menu.Root>
      <Menu.Trigger
        render={<Button className="shrink-0 max-sm:w-11 max-sm:px-0" />}
      >
        <span className="max-sm:sr-only">Menu</span>
        <ListIcon weight="bold" className="size-6 sm:hidden" aria-hidden />
        <CaretDownIcon
          weight="bold"
          className="size-4 max-sm:hidden"
          aria-hidden
        />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} collisionPadding={12}>
          <Menu.Popup className="max-h-(--available-height) overflow-y-auto rounded-[20px] bg-card p-1.5 text-ink shadow-xl ring-2 ring-line outline-none">
            <Item disabled={!resettable} onClick={onReset}>
              <ArrowCounterClockwiseIcon weight="bold" aria-hidden />
              Tout décocher
            </Item>
            <Separator />
            <Item onClick={onNewGroup}>
              <PlusIcon weight="bold" aria-hidden />
              Nouveau groupe
            </Item>
            <Item disabled={!sortable} onClick={onSort}>
              <ArrowsDownUpIcon weight="bold" aria-hidden />
              Changer l’ordre des groupes
            </Item>
            <Separator />
            <Item onClick={() => void shareList()}>
              <ExportIcon weight="bold" aria-hidden />
              Partager la liste
            </Item>
            <Item onClick={() => void shareAssistantPrompt()}>
              <RobotIcon weight="bold" aria-hidden />
              Configurer mon assistant IA
            </Item>
            <Item onClick={() => void reload()}>
              <ArrowClockwiseIcon weight="bold" aria-hidden />
              Recharger l’application
            </Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
