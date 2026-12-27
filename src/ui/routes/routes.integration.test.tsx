import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SWRConfig } from 'swr';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type Checklist, type Task } from '@/shared/api';
import { applyChanges } from '@/shared/checklist';
import { fetchChecklist, sendChanges } from '@/ui/api';
import { flush } from '@/ui/checklist/sync';

import { EditPage } from './edit/edit-page';
import { TasksPage } from './tasks/tasks-page';

vi.mock('@/ui/api', { spy: true });

const mockFetchChecklist = vi.mocked(fetchChecklist);
const mockSendChanges = vi.mocked(sendChanges);

const task = (title: string, overrides: Partial<Task> = {}): Task => ({
  id: title,
  title,
  note: '',
  done: false,
  hidden: false,
  ...overrides,
});

const initial: Checklist = {
  groups: [
    {
      id: 'kitchen',
      name: 'Cuisine',
      emoji: '🍳',
      color: 'orange',
      tasks: [
        task('Évier', { done: true }),
        task('Plaque'),
        task('Frigo', { hidden: true }),
      ],
    },
    {
      id: 'laundry',
      name: 'Linge',
      emoji: '🧺',
      color: 'pink',
      tasks: [task('Repasser')],
    },
  ],
};

let server = initial;

beforeEach(async () => {
  vi.resetAllMocks();
  localStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
  server = initial;
  mockFetchChecklist.mockImplementation(async () => server);
  mockSendChanges.mockImplementation(async (changes) => {
    server = applyChanges(server, changes);
    return server;
  });
  // The module's cache outlives a test: start from this test's checklist.
  const { mutate } = await import('swr');
  await mutate('checklist', initial, { revalidate: false });
});

const show = (page: React.ReactNode) =>
  render(<SWRConfig value={{ dedupingInterval: 0 }}>{page}</SWRConfig>);
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('TasksPage', () => {
  it('opens the first unfinished group without hidden tasks', async () => {
    show(<TasksPage />);
    expect(await screen.findByRole('heading')).toHaveTextContent('Cuisine');
    expect(screen.getByText('1 sur 2')).toBeVisible();
    expect(screen.queryByText('Frigo')).toBeNull();
    expect(button('Évier')).toHaveAttribute('aria-pressed', 'true');
  });

  it('leads from group to group until all is done', async () => {
    const user = userEvent.setup();
    show(<TasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Plaque' }));
    expect(screen.getByText('Cuisine : c’est fini !')).toBeVisible();

    await user.click(button(/Ensuite/));
    expect(screen.getByRole('heading')).toHaveTextContent('Linge');
    await user.click(button('Repasser'));
    expect(screen.getByText('Tout est fait. Merci !')).toBeVisible();

    await flush();
    const unfinished = server.groups
      .flatMap(({ tasks }) => tasks)
      .filter(({ done }) => !done);
    expect(unfinished.map(({ title }) => title)).toEqual(['Frigo']);
  });

  it('undoes a tick with a second tap', async () => {
    const user = userEvent.setup();
    show(<TasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Évier' }));
    expect(button('Évier')).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps ticks on screen offline and says nothing about it', async () => {
    mockSendChanges.mockRejectedValue(new TypeError('Failed to fetch'));
    const user = userEvent.setup();
    show(<TasksPage />);
    await user.click(await screen.findByRole('button', { name: 'Plaque' }));
    await flush();
    expect(button('Plaque')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByText(/connexion/i)).toBeNull();
  });
});

describe('EditPage', () => {
  const choose = async (name: string) => {
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: 'Menu' }));
    await user.click(await screen.findByRole('menuitem', { name }));
  };

  describe('sharing', () => {
    const mockShare = vi.fn<(data: ShareData) => Promise<void>>();
    const url = new URL('/', window.location.href).href;

    beforeEach(() => {
      Object.defineProperty(navigator, 'share', {
        value: mockShare,
        configurable: true,
      });
    });

    afterEach(() => {
      Reflect.deleteProperty(navigator, 'share');
    });

    const share = async (name = 'Partager la liste') => {
      show(<EditPage />);
      await choose(name);
    };

    it('shares only the address of the checklist', async () => {
      mockShare.mockResolvedValue(undefined);
      await share();
      expect(mockShare).toHaveBeenCalledExactlyOnceWith({ url });
    });

    it('shares a message for an AI assistant, with the address of the guide', async () => {
      mockShare.mockResolvedValue(undefined);
      await share('Configurer mon assistant IA');
      expect(mockShare).toHaveBeenCalledExactlyOnceWith({
        text: expect.stringContaining(`${url}api/v1/docs`),
      });
    });

    it('says nothing when the menu is closed without sharing', async () => {
      mockShare.mockRejectedValue(new DOMException('', 'AbortError'));
      await share();
      expect(mockShare).toHaveBeenCalledOnce();
      expect(screen.queryByText(/Partage impossible/)).toBeNull();
    });

    it('shows the address when sharing fails', async () => {
      mockShare.mockRejectedValue(new DOMException('', 'NotAllowedError'));
      await share();
      expect(await screen.findByText(/Partage impossible/)).toHaveTextContent(
        url,
      );
    });

    it('copies the address without a share menu', async () => {
      Reflect.deleteProperty(navigator, 'share');
      await share();
      expect(await screen.findByText('Lien de la liste copié')).toBeVisible();
      expect(await navigator.clipboard.readText()).toBe(url);
    });
  });

  it('marks a single task done', async () => {
    const user = userEvent.setup();
    show(<EditPage />);
    await user.click(
      await screen.findByRole('button', { name: 'Faite : Plaque' }),
    );
    expect(button('Faite : Plaque')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('2 sur 3 faites')).toBeVisible();
  });

  it('resets every task, and undoes it', async () => {
    const user = userEvent.setup();
    show(<EditPage />);
    await choose('Tout décocher');
    expect(screen.getByText('0 sur 3 faites')).toBeVisible();
    await user.click(button('Annuler'));
    expect(screen.getByText('1 sur 3 faites')).toBeVisible();
  });

  it('adds, edits and moves a task', async () => {
    const user = userEvent.setup();
    show(<EditPage />);
    await user.type(
      await screen.findByLabelText('Nouvelle tâche'),
      'Four{Enter}',
    );
    await user.click(button('Four'));
    const dialog = within(screen.getByRole('dialog'));
    await user.type(dialog.getByLabelText('Note'), 'Spray bleu');
    await user.selectOptions(dialog.getByLabelText('Groupe'), 'laundry');
    await user.click(dialog.getByRole('button', { name: 'Terminé' }));

    await flush();
    expect(server.groups[1]?.tasks[1]).toMatchObject({
      title: 'Four',
      note: 'Spray bleu',
    });
  });

  it('restores a removed task where it was', async () => {
    const user = userEvent.setup();
    show(<EditPage />);
    await user.click(await screen.findByRole('button', { name: 'Évier' }));
    await user.click(button('Supprimer'));
    await waitFor(() => expect(screen.queryByText('Évier')).toBeNull());
    await user.click(button('Annuler'));
    await flush();
    expect(server).toEqual(initial);
  });

  it('creates a group with any emoji', async () => {
    const user = userEvent.setup();
    show(<EditPage />);
    await choose('Nouveau groupe');
    await user.type(await screen.findByLabelText('Nom'), 'Chat');
    await user.click(button(/Changer l’emoji/));
    await user.type(await screen.findByLabelText('Chercher un emoji'), '🐈‍⬛');
    await user.click(await screen.findByRole('button', { name: '🐈‍⬛' }));
    await user.click(button('Créer'));
    await flush();
    expect(server.groups[2]).toMatchObject({ name: 'Chat', emoji: '🐈‍⬛' });
  });

  it('stops editing while changes cannot be sent', async () => {
    mockSendChanges.mockRejectedValue(new TypeError('Failed to fetch'));
    const user = userEvent.setup();
    show(<EditPage />);
    await user.click(
      await screen.findByRole('button', { name: 'Faite : Plaque' }),
    );
    await flush();
    expect(await screen.findByText(/Pas de connexion/)).toBeVisible();

    mockSendChanges.mockResolvedValue(initial);
    await flush();
    await waitFor(() =>
      expect(screen.queryByText(/Pas de connexion/)).toBeNull(),
    );
  });
});
