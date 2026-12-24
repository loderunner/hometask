import { useEffect, useState } from 'react';
import { Link } from 'react-router';

import { type Change, type Checklist, type Group } from '@/shared/api';
import { rememberEditor } from '@/ui/api';
import {
  change,
  useChecklist,
  useDisconnected,
  visibleTasks,
} from '@/ui/checklist';
import { Button } from '@/ui/components/button';
import { GroupTabs } from '@/ui/components/group-tabs';
import { LoadStatus } from '@/ui/components/load-status';

import { GroupDialog } from './group-dialog';
import { GroupEditor } from './group-editor';
import { OrderDialog } from './order-dialog';
import { type Undoable, UndoToast } from './undo-toast';

type HeaderProps = {
  groups: Group[];
  onReset: (doneIds: string[]) => void;
};

function Header({ groups, onReset }: HeaderProps) {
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
      <Button
        variant="primary"
        disabled={doneIds.length === 0}
        onClick={() => onReset(doneIds)}
      >
        Tout remettre à faire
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
  const [undoable, setUndoable] = useState<Undoable>();
  const selected = groups.find(({ id }) => id === selectedId) ?? groups.at(0);

  const changeWithUndo = (item: Change, message: string, undo: Change) => {
    change(item);
    setUndoable({ message, undo });
  };

  const reset = (taskIds: string[]) => {
    changeWithUndo({ type: 'reset' }, 'Tout est remis à faire', {
      type: 'setDone',
      taskIds,
      done: true,
    });
  };

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col">
      <Header groups={groups} onReset={reset} />
      {selected !== undefined && (
        <GroupTabs
          groups={groups}
          selectedId={selected.id}
          onSelect={setSelectedId}
        />
      )}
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
        <div className="flex flex-wrap justify-between gap-2">
          <Button onClick={() => setDialog('new-group')}>Nouveau groupe</Button>
          {groups.length > 1 && (
            <Button onClick={() => setDialog('order')}>Changer l’ordre</Button>
          )}
        </div>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center self-center px-4 font-bold text-soft underline"
        >
          Voir la liste
        </Link>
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
      {undoable !== undefined && (
        <UndoToast undoable={undoable} onClose={() => setUndoable(undefined)} />
      )}
    </div>
  );
}

/** The checklist editor. It needs a connection, and says so without one. */
export function EditPage() {
  const { checklist, failed, retry } = useChecklist();
  const unsent = useDisconnected();
  const disconnected = unsent || failed;

  useEffect(() => {
    rememberEditor().catch(() => {
      // Offline: the next visit remembers it.
    });
  }, []);

  // An icon added to the home screen from here opens the editor.
  useEffect(() => {
    const link = document.querySelector('link[rel=manifest]');
    link?.setAttribute('href', '/manifest-edit.json');
    return () => link?.setAttribute('href', '/manifest.json');
  }, []);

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
