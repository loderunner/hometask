# Ménage 41

A household cleaning checklist for two people:

- `/edit` is where one person writes it: groups with an emoji and a color, tasks
  with an optional note, tasks hidden until needed, and one button to start
  over.
- `/` is where the other ticks it off on a phone, one group at a time. It keeps
  working offline and sends the ticks when the connection is back.

In the menu of `/edit`, **Partager la liste** sends the address of the list and
**Recharger l’application** installs the latest version at once.

**Configurer mon assistant IA**, in the same menu, shares a message to send to
an AI assistant. The message points to `/api/v1/docs`, a plain text guide to the
API, so the assistant can then read and edit the list. The assistant must be
able to send HTTP `POST` requests; one that only opens web pages can read the
list but not edit it.

The site can be added to a phone's home screen. An icon added from `/edit` opens
the editor; one added from `/` opens the list.

There are no accounts: **anyone with the address can read and change the list.**
Search engines are asked not to index it. Don't put alarm codes or the location
of keys in a task.

## Deploy to Vercel

1. In Vercel, import this repository as a new project. `vercel.json` has the
   build settings. The site opens after this step, but can't load the list yet.
2. In the project, open **Storage**, create a **Blob** store with **Private**
   access, and connect it to the project. Access can't be changed later. This
   sets the credentials as environment variables.
3. Redeploy, so the site gets the new variables.
4. Open `/edit` and create the first group.

Every push to `main` then deploys. Preview deployments use the same store but
their own list.

If a page asks for a Vercel login, use the production address, or turn off
**Deployment Protection** in the project's settings.

## Develop

Requires Node.js 24 and pnpm.

```sh
pnpm install
pnpm dev
```

Open <http://localhost:5173>. The list is saved in `.data/checklist.json`. The
service worker, and so opening the app offline, only exists in builds.

| Command          | What it does                         |
| ---------------- | ------------------------------------ |
| `pnpm fix`       | Formats and lints, with fixes        |
| `pnpm typecheck` | Checks types                         |
| `pnpm test`      | Runs the tests                       |
| `pnpm build`     | Builds the site in `.vercel/output/` |
