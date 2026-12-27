import { ExportIcon, RobotIcon } from '@phosphor-icons/react';
import { useState } from 'react';

import { type Change, type Checklist, type Group } from '@/shared/api';
import {
  change,
  useChecklist,
  useDisconnected,
  visibleTasks,
} from '@/ui/checklist';
import { Button } from '@/ui/components/button';
import { GroupTabs } from '@/ui/components/group-tabs';
import { LoadStatus } from '@/ui/components/load-status';

import { assistantPrompt } from './assistant-prompt';
import { GroupDialog } from './group-dialog';
import { GroupEditor } from './group-editor';
import { OrderDialog } from './order-dialog';
import { ShareButton } from './share-button';
import { type Notice, Toast } from './toast';

type HeaderProps = {
  groups: Group[];
  onReset: (doneIds: string[]) => void;
  onNotice: (message: string) => void;
};

function Header({ groups, onReset, onNotice }: HeaderProps) {
  const url = new URL('/', window.location.href).href;
  const visible = groups.flatMap(visibleTasks);
  const count = visible.filter((task) => task.done).length;
  const doneIds = groups
    .flatMap(({ tasks }) => tasks)
    .filter((task) => task.done)
    .map(({ id }) => id);

  return (
    <header className="flex items-center gap-2 px-4 pt-4 pb-1">
      <div className="min-w-0 flex-1">
        <h1 className="text-[22px] leading-tight font-extrabold whitespace-nowrap">
          Ménage 41
        </h1>
        <p className="text-[15px] text-soft">
          {count} sur {visible.length} faites
        </p>
      </div>
      <ShareButton
        aria-label="Partager la liste"
        shared={{ url }}
        copiedMessage="Lien de la liste copié"
        failedMessage={`Partage impossible. L’adresse : ${url}`}
        onNotice={onNotice}
        className="w-11 shrink-0 px-0"
      >
        <ExportIcon weight="bold" className="size-5.5" />
      </ShareButton>
      <Button
        variant="primary"
        disabled={doneIds.length === 0}
        onClick={() => onReset(doneIds)}
      >
        Tout décocher
      </Button>
    </header>
  );
}

type EditorProps = {
  checklist: Checklist;
};

function Editor({ checklist }: EditorProps) {
  const { groups } = checklist;
  const [selectedId, setSelectedId] = useState<string>();
  const [dialog, setDialog] = useState<'new-group' | 'order'>();
  const [notice, setNotice] = useState<Notice>();
  const selected = groups.find(({ id }) => id === selectedId) ?? groups.at(0);

  const changeWithUndo = (item: Change, message: string, undo: Change) => {
    change(item);
    setNotice({ message, undo });
  };

  const reset = (taskIds: string[]) => {
    changeWithUndo({ type: 'reset' }, 'Tout est décoché', {
      type: 'setDone',
      taskIds,
      done: true,
    });
  };

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col">
      <Header
        groups={groups}
        onReset={reset}
        onNotice={(message) => setNotice({ message })}
      />
      {selected !== undefined && (
        <GroupTabs
          groups={groups}
          selectedId={selected.id}
          onSelect={setSelectedId}
        />
      )}
      <div className="flex shrink-0 gap-2 px-3.5 pt-1 pb-2.5">
        <Button className="flex-1" onClick={() => setDialog('new-group')}>
          Nouveau groupe
        </Button>
        {groups.length > 1 && (
          <Button className="flex-1" onClick={() => setDialog('order')}>
            Changer l’ordre
          </Button>
        )}
      </div>
      <main className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-3.5 pt-1 pb-24">
        {selected === undefined ? (
          <p className="px-4 py-10 text-center text-lg font-bold">
            Créez un premier groupe, par exemple « Cuisine » ou « Linge ».
          </p>
        ) : (
          <GroupEditor
            key={selected.id}
            group={selected}
            groups={groups}
            onChangeWithUndo={changeWithUndo}
          />
        )}
        <ShareButton
          shared={{ text: assistantPrompt(window.location.origin) }}
          copiedMessage="Message pour l’assistant copié"
          failedMessage="Partage impossible. Réessayez."
          onNotice={(message) => setNotice({ message })}
          className="mt-4 self-center"
        >
          <RobotIcon weight="bold" className="size-5" aria-hidden="true" />
          Configurer mon assistant IA
        </ShareButton>
      </main>
      {dialog === 'new-group' && (
        <GroupDialog
          onClose={() => setDialog(undefined)}
          onSave={(values) => {
            const id = crypto.randomUUID();
            const group = { id, ...values, tasks: [] };
            change({ type: 'addGroup', group, beforeId: null });
            setSelectedId(id);
          }}
        />
      )}
      {dialog === 'order' && (
        <OrderDialog groups={groups} onClose={() => setDialog(undefined)} />
      )}
      {notice !== undefined && (
        <Toast notice={notice} onClose={() => setNotice(undefined)} />
      )}
    </div>
  );
}

/** The checklist editor. It needs a connection, and says so without one. */
export function EditPage() {
  const { checklist, failed, retry } = useChecklist();
  const unsent = useDisconnected();
  const disconnected = unsent || failed;

  if (checklist === undefined) {
    return <LoadStatus failed={failed} onRetry={retry} />;
  }
  return (
    <div className="flex h-full flex-col">
      {disconnected && (
        <output className="block bg-notice px-4 py-2 text-center text-[15px] font-bold">
          Pas de connexion. Les modifications reprendront dès son retour.
        </output>
      )}
      <div inert={disconnected} className="min-h-0 flex-1 inert:opacity-50">
        <Editor checklist={checklist} />
      </div>
    </div>
  );
}
