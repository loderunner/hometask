import { type ReactNode, useState } from 'react';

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

import { EditMenu } from './edit-menu';
import { GroupDialog } from './group-dialog';
import { GroupEditor } from './group-editor';
import { OrderDialog } from './order-dialog';
import { type Notice, Toast } from './toast';

type HeaderProps = {
  groups: Group[];
  children: ReactNode;
};

function Header({ groups, children }: HeaderProps) {
  const visible = groups.flatMap(visibleTasks);
  const count = visible.filter((task) => task.done).length;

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
      {children}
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
  const doneIds = groups
    .flatMap(({ tasks }) => tasks)
    .filter((task) => task.done)
    .map(({ id }) => id);

  const changeWithUndo = (item: Change, message: string, undo: Change) => {
    change(item);
    setNotice({ message, undo });
  };

  const reset = () => {
    changeWithUndo({ type: 'reset' }, 'Tout est décoché', {
      type: 'setDone',
      taskIds: doneIds,
      done: true,
    });
  };

  return (
    <div className="mx-auto flex h-full max-w-xl flex-col">
      <Header groups={groups}>
        <EditMenu
          resettable={doneIds.length > 0}
          sortable={groups.length > 1}
          onReset={reset}
          onNewGroup={() => setDialog('new-group')}
          onSort={() => setDialog('order')}
          onNotice={(message) => setNotice({ message })}
        />
      </Header>
      {selected !== undefined && (
        <GroupTabs
          groups={groups}
          selectedId={selected.id}
          onSelect={setSelectedId}
        />
      )}
      <main className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-3.5 pt-1 pb-24">
        {selected === undefined ? (
          <div className="flex flex-col items-center gap-5 px-4 py-10">
            <p className="text-center text-lg font-bold">
              Créez un premier groupe, par exemple « Cuisine » ou « Linge ».
            </p>
            <Button variant="primary" onClick={() => setDialog('new-group')}>
              Nouveau groupe
            </Button>
          </div>
        ) : (
          <GroupEditor
            key={selected.id}
            group={selected}
            groups={groups}
            onChangeWithUndo={changeWithUndo}
          />
        )}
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
