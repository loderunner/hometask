# Ménage 41

A household cleaning checklist for exactly two people. One writes it at `/edit`,
the other ticks it off at `/` from a phone while cleaning. The interface is in
French; code, comments and docs are in English. The conventions come from
[mcp-decoy](https://github.com/TryColibri/mcp-decoy).

The writer can also have an AI assistant edit the list through the public API.

## Product decisions

These are settled. Don't change them without asking.

- No accounts, no multi-tenancy, no history.
- `/` shows **one group at a time**. It must stay obvious to someone who has
  never seen it: large rows, tap to mark done, tap again to undo. A done task
  fades in place; nothing moves under the finger.
- `/` works offline and **never mentions it**. `/edit` needs a connection: it
  shows a notice and stops accepting changes without one.
- A tick made offline wins over a reset that happened before it synced.
- Hidden tasks stay hidden after a reset.
- `/` is always the list and `/edit` always the editor, on every phone. The
  editor finds `/edit` through the home screen icon, and shares `/` from its
  menu. `/` never links to `/edit` or mentions it.
- In `/edit`, everything that isn't about one task or one group is in the
  header's menu. It must never need scrolling to reach.
- The API is public, with no key. `GET` never changes anything: link previews
  open addresses by themselves.
- Destructive actions happen at once and offer an undo, with no confirmation.
- The list refreshes when the page opens, is shown again or reconnects. No
  polling: Vercel Blob bills every operation.

---

# Tech stack

| Concern         | Choice                                                                                   |
| --------------- | ---------------------------------------------------------------------------------------- |
| Shape           | Vite + React 19 + TypeScript SPA, and one Vercel Function running a Hono app             |
| Persistence     | One JSON file in a private Vercel Blob store. A local file in development                |
| API             | `/api/v1`, Zod schemas in `src/shared/api/` as the contract, RFC 9457 errors             |
| API client      | Hono's typed client (`hc`) in `src/shared/client/`                                       |
| SPA routing     | React Router as a client-side library (declarative mode)                                 |
| SPA data        | `useSWR` for reads; writes go through `change()` in `src/ui/checklist/`                  |
| Styling         | Tailwind CSS v4, tokens in `src/ui/styles.css`                                           |
| UI primitives   | Base UI for dialogs, dnd-kit for dragging                                                |
| Icons and fonts | `@phosphor-icons/react`; `@fontsource-variable/nunito` (bundled, works offline)          |
| Bundling        | `vite build`, `tsdown` and `vercel-output.ts` write `.vercel/output/` (Build Output API) |
| Package manager | pnpm: always `pnpm add`/`pnpm remove`, never edit dependencies by hand. Exact versions   |
| Checks          | Vitest, oxfmt, oxlint (type-aware), `tsc -b` with TypeScript 7                           |

- No TanStack package, no shadcn, no Next.js, no SSR.
- `src/ui/**` never imports `src/server/**`. `src/shared/**` imports nothing
  from either, except `src/shared/client/`, which may `import type` from
  `src/server/api/`. The oxlint config enforces this.
- Packages compiled into the SPA are `devDependencies`.
- CI calls `package.json` scripts and may only extend them with flags.

---

# Architecture

`GET /checklist` returns everything. `POST /checklist/changes` applies a list of
**changes** (`Change` in `src/shared/api/checklist.ts`) and returns the result.

`applyChange` in `src/shared/checklist/` is the only place that knows what a
change does. The server runs it on the stored checklist. The SPA runs it on the
last checklist it received, to show pending changes at once.

- **Every change must give the same result when applied twice**, because a phone
  that loses the response sends the change again. So a change says "set done to
  true", never "toggle"; and clients generate IDs. `apply-change.test.ts` checks
  every type.
- A change whose target is gone does nothing.
- `GET /docs` is the API's guide for AI assistants (`src/server/api/docs.ts`).
  `/edit` shares a short prompt that points to it. Keep details in the guide:
  assistants keep the prompt they were sent.
- `src/ui/checklist/sync.ts` keeps pending changes in `localStorage`, sends them
  in batches and retries. Only a 400 or 422 drops them.
- `blob-store.ts` writes with the ETag it read (`ifMatch`) and reapplies the
  changes if someone else wrote first. It reads with `useCache: false`, since
  the CDN can serve an old version for a minute.
- The service worker (`src/ui/service-worker.ts`) downloads the built files on
  the first visit, and then serves them first: a new version only shows on the
  second opening, or with "Recharger l’application" in `/edit`. A plugin in
  `vite.config.ts` writes their list into it. The emoji list is left out: only
  `/edit` uses it, and it is large.
- The function is bundled with its dependencies, so Vercel compiles nothing and
  deploys exactly what `pnpm build` wrote.
- `/` and `/edit` each have a web app manifest in `src/ui/public/`, so a home
  screen icon opens the page it was added from. The build writes `edit.html`, a
  copy of `index.html` with the second manifest: iPhones ignore a manifest
  swapped by a script. The scope of the second is `/edit`, or an installed
  editor would catch links to `/` on Android. The PNG icons are renders of
  `icons/icon.svg`; the maskable and Apple ones have square corners.

```
src/
  shared/   api/ (schemas and types)  checklist/ (applyChange)  client/
  server/   api/ (Hono routes)  checklist/ (service, stores)  dev.ts  vercel.ts
  ui/       checklist/ (data and sync)  components/ (shared by routes)
            routes/tasks/ (`/`)  routes/edit/ (`/edit`)  service-worker.ts
```

A module with several files exposes its public API through its `index.ts`. Tests
live next to the code: `*.test.ts` mocks its collaborators,
`*.integration.test.ts` uses the real ones and mocks only the outside world.

---

# Coding standards

## Guiding principle

> Clear is better than clever.
>
> — Rob Pike, Go Proverbs

## Naming conventions

### Boolean variables

Use adjective-based names for `boolean` variables, not verb-based.

```ts
// correct
const hidden = true;
const outdated = false;
const closing = true;

// incorrect
const isHidden = true;
const shouldUpdate = false;
const willClose = true;
```

### Acronyms in camelCase and PascalCase

Put acronyms in all uppercase, except when the acronym starts a camelCase name.

```ts
// camelCase
(url, urlError, handleURL, encodeURLComponent, jsonSchema, parseYAML);

// PascalCase
(URL, URLHandler, EncryptedURL, JSONSchema, YAMLParser);

// incorrect
(handleUrl, createUrlHandler, JsonSchema, YamlParser);
```

## Functions

### Closures

When defining a closure inside a function body, prefer assigning an arrow
function to a `const` variable over a nested `function` declaration.

An inline arrow callback is fine when the whole callback is three lines or fewer
(counting the line that contains `=>` and any continuation lines), for example
in `filter`, `map`, `reduce`, or Vitest `expect` helpers. If it grows past that,
assign it to a `const` (or extract a named function) instead of inlining.

```ts
// correct — short enough to inline
function processItems(items: string[]) {
  return items.map((item: string) => item.trim().toLowerCase());
}

// correct — named when you want a stable reference or clearer call site
function processItems(items: string[]) {
  const format = (item: string) => item.trim().toLowerCase();
  return items.map(format);
}

// incorrect — nested function declaration
function processItems(items: string[]) {
  function format(item: string) {
    return item.trim().toLowerCase();
  }
  return items.map(format);
}
```

### Arguments & return types

When a function takes or returns an object, define it as a named type rather
than inlining the shape at the call site. Named types are easier to document,
reuse, and refactor.

```ts
// correct
type CreateUserParams = {
  name: string;
  email: string;
  role: "admin" | "student";
};

type CreateUserResult = {
  id: string;
  createdAt: Date;
};

function createUser(params: CreateUserParams): CreateUserResult { ... }

// incorrect
function createUser(params: {
  name: string;
  email: string;
  role: "admin" | "student";
}): { id: string; createdAt: Date } { ... }
```

Destructure object parameters in the function signature, not the body.

```ts
// correct
function createUser({ name, email, role }: CreateUserParams): CreateUserResult { ... }

// incorrect
function createUser(params: CreateUserParams): CreateUserResult {
  const { name, email, role } = params;
  ...
}
```

## Component composition

When a component accepts content that ends up in the DOM, accept it as
**children** (or as a named-slot subcomponent), not as a string prop. String
props that render into DOM elements are a leaky interface — the parent ends up
reaching across the primitive to customize a grandchild's text, icon, or class.

```tsx
// incorrect — leaky string props
<Button label="Start journey" icon={ArrowRightIcon} onClick={…} />
<Header title="Limits and continuity" />

// correct — children-based composition
<Button onClick={…}>
  <ArrowRightIcon size={15} weight="bold" />
  {t('startJourney')}
</Button>

<ChatPageShell.Header>
  <Title>{chapter.title}</Title>
</ChatPageShell.Header>
```

When composition gets complex enough to warrant explicit slots, use the
**named-slot subcomponent pattern**:

```tsx
<Shell>
  <Shell.Header>…</Shell.Header>
  <Shell.Sidebar>…</Shell.Sidebar>
  <Shell.Content>…</Shell.Content>
</Shell>
```

Slots are exposed as static properties on the parent (e.g.
`Shell.Header = function ShellHeader(…)`), and the parent inspects its children
— or simply renders the subcomponents in fixed positions — to lay them out.

Data-driven props are still fine where the content is intrinsically structured
(e.g. a list of chapters, a table of rows). Rendering each item via `children`
would push every caller into hand-rolling the same item markup, which is the
duplication this rule exists to prevent.

## Reusable components

Every reusable component (anything in `src/ui/components/`) must:

- accept `className` and merge it into the top-level element's classes with
  `twMerge` (from `tailwind-merge`), the caller's classes last so they win;
- accept `ref` and forward it to the top-level element. React 19 passes `ref` as
  a regular prop, so extend `ComponentProps<'tag'>` and spread the rest onto the
  element; no `forwardRef`.

## Type narrowing

Do not cast with `as`. Use type predicates (`value is Foo`) or type assertion
functions (`asserts value is Foo`) instead.

## Types and definitions

Do not create `types.ts` files. Define types close to their point of usage.

## Project structure

Organize files around feature concerns, not code categories. Prefer directories
named after what the code _does_ (`auth/`, `billing/`) over what it _is_
(`components/`, `hooks/`, `adapters/`).

### Source directory boundary

No source files live outside `src/`. Config and setup files (`*.config.ts`,
`vitest.setup.ts`, `oxlint-plugin.ts`, etc.) may remain at the repository root,
but all application source belongs under `src/server/`, `src/shared/` or
`src/ui/`.

## Documentation

Document exported TypeScript symbols with JSDoc. Document properties
individually on object types. Document function parameters. Add examples where
useful. Do not document unexported symbols.

## JSX

Keep JSX clean. Inline JavaScript is fine for simple expressions — string
interpolation, short ternaries, mapping a list to simple elements. When the
logic gets heavy, pull it out.

Two signals that logic belongs outside the JSX:

- It would span more than ~5 lines inside the expression.
- It produces nested component structure (conditionally rendered subtrees, lists
  of lists, etc.).

In those cases, extract a named `const` above the `return`, or a separate
component.

```tsx
// ✅ simple interpolation — fine inline
<p>Hello, {user.name}</p>

// ✅ short ternary — fine inline
<button>{loading ? 'Loading...' : 'Submit'}</button>

// ✅ list of simple elements — fine inline
<ul>
  {items.map((item) => (
    <li key={item.id}>{item.label}</li>
  ))}
</ul>

// ❌ conditional subtree with nesting — extract it
<div>
  {user.role === "admin" ? (
    <div>
      <h2>Admin panel</h2>
      <p>{user.email}</p>
      <button onClick={handleRevoke}>Revoke access</button>
    </div>
  ) : (
    <div>
      <h2>Member</h2>
      <p>{user.email}</p>
    </div>
  )}
</div>

// ✅ extracted — readable
const panel =
  user.role === "admin" ? (
    <AdminPanel email={user.email} onRevoke={handleRevoke} />
  ) : (
    <MemberPanel email={user.email} />
  );

return <div>{panel}</div>;
```

## CSS

Do not use `!important`.

## Icons

Size Phosphor icons with Tailwind `size-*` classes in `className`, never with
the numeric `size` prop.

```tsx
// correct
<TrashIcon className="size-4" aria-hidden="true" />

// incorrect
<TrashIcon size={16} aria-hidden="true" />
```

## Logging

Log levels:

- `error` — something went wrong, the program could not function correctly
- `warning` — functioned as expected, but something warrants attention
- `info` — the program did something as expected
- `debug` — extra detail, or "the program is about to do something"

Never emit an `error`-level log and then rethrow. Either handle the error or
throw it — not both. Logging before rethrowing causes duplicate log lines for
the same error and false positives when errors are caught higher in the stack.

## JSON validation and serialization

Use Zod schemas at every JSON boundary. Parse untrusted input with the schema
after `JSON.parse` or `req.json()`. Run trusted output through the schema before
`JSON.stringify` or `Response.json()` — this validates shape and strips fields
the schema does not allow.

Write each type explicitly with JSDoc and type its schema as `z.ZodType<T>`, so
TypeScript enforces that they match. Use `z.strictObject`.

## Testing

### Test structure

Group tests by exported symbol, then by method or scenario, using nested
`describe` blocks. Each `it` block must be fully independent — no test may rely
on state left behind by a sibling.

```ts
describe('UserService', () => {
  describe('createUser', () => {
    it('creates a user with valid input', async () => { ... });
    it('throws when email is already taken', async () => { ... });
  });

  describe('deleteUser', () => {
    it('deletes an existing user', async () => { ... });
  });
});
```

Use `beforeEach` to produce a fresh instance or mock for every test. Use
`beforeAll`/`afterAll` only for expensive shared resources that are genuinely
read-only within the suite (e.g. a started server).

### Mocking in unit tests

Declare all `vi.mock()` calls at the top of the file, after all imports. Extract
mocked exports into named `const mock*` variables with `vi.mocked()`, then call
mock function methods on those variables. Prefer this over returning a mock
object from the `vi.mock` factory — it keeps setup close to the test and avoids
hidden state.

```ts
import { send } from './mailer';

vi.mock('./mailer');

const mockSend = vi.mocked(send);

describe('UserService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a welcome email on creation', async () => {
    mockSend.mockResolvedValueOnce({ messageId: 'abc' });

    await new UserService().createUser('a@b.com');

    expect(mockSend).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ to: 'a@b.com' }),
    );
  });
});
```

Rules:

- Extract mocked exports into `const mock*` variables with `vi.mocked()`; prefer
  calling mock function methods on those over returning a mock object from the
  `vi.mock` factory.
- Name mock variables with a `mock` prefix: `mockDB`, `mockClient`, `mockUser`.
- Call `vi.clearAllMocks()` in `beforeEach` to prevent state bleed between
  tests.
- Use `vi.useFakeTimers()` / `vi.useRealTimers()` in `beforeAll`/`afterAll` when
  the module under test uses `Date`, `setTimeout`, or `setInterval`.

### Assertions

Use `expect` from Vitest. Prefer the most specific matcher available — it
produces a better failure message than a generic `toBe(true)`.

```ts
// correct
expect(result).toEqual({ id: 1, name: 'Dan' });
expect(fn).toHaveBeenCalledExactlyOnceWith('arg');
await expect(promise).rejects.toThrow('error message');
expect(items).toHaveLength(3);
expect(str).toContain('substring');

// incorrect — prefer specific matchers
expect(result !== null).toBe(true);
expect(fn.mock.calls.length).toBe(1);
```

## Git

Keep commit messages to a single line, maximum 80 characters.
