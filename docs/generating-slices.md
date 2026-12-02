# Generating slices

Every slice has the same three files in the same shape, and that sameness is the point of the pattern.
It also means the files do not need writing by hand, or by an AI model. This repository carries a small
generator that writes them from a name: one new Command or Query ready to fill in, or the five usual
operations on one kind of thing (create, get, list, update, delete) complete with tests.

It is a script, not a model. The same command writes the same bytes every time, on any machine, so a
generated slice needs no review for shape, only for what you add to it. A coding agent should run it
too, and spend its effort on the logic that is particular to your app.

## Run it

The generator lives in the mediator's repository, in `generator/`. [Getting started](getting-started.md#install-copy-it-in)
has you clone that repository beside your project, so from your project's folder:

```sh
bun ../GarkpitMediator/generator/cli.ts crud task --fields title:string,done:boolean
bun ../GarkpitMediator/generator/cli.ts command billing MarkInvoicePaid
bun ../GarkpitMediator/generator/cli.ts query billing GetInvoice
bun ../GarkpitMediator/generator/cli.ts sync billing
bun ../GarkpitMediator/generator/cli.ts help crud
```

Files go under `src/features` in the folder you run it from; `--root <dir>` changes that. It has no
dependencies and needs no install step.

| Command | What it writes |
|---|---|
| `crud <thing>` | Five slices for one kind of thing, plus its data shape, a store, a test helper and the area's index. |
| `command <area> <Name>` | One Command slice, ready to fill in. A Command changes something. |
| `query <area> <Name>` | One Query slice, ready to fill in. A Query only reads. |
| `sync <area>` | The area's index again, from the slice folders in it. |

Every command takes `--dry-run` (show the plan, write nothing), `--force` (replace files that differ)
and `--json`.

## What `crud` writes

```sh
bun ../GarkpitMediator/generator/cli.ts crud task --fields title:string,done:boolean,priority:number
```

```tree
src/features/tasks/
  Task.ts                       the data shape, its two errors, and the checks on untyped input
  TaskStore.ts                  the store the handlers depend on, and an in-memory one to start with
  deps.ts                       what the handlers need from outside: here, the store
  index.ts                      registerTasks(mediator, deps) and tasksFunctions(mediator)
  testing.ts                    a real mediator over the in-memory store, for the tests
  create-task/
    CreateTask.ts               the Command, audited
    CreateTaskHandler.ts
    CreateTask.test.ts
  get-task/                     a Query
  list-tasks/                   a Query
  update-task/                  a Command, locked per task and audited
  delete-task/                  a Command, locked per task and audited
```

That is twenty files, and the tests pass as written. The exact output is kept in this repository as
[`examples/tasks`](../examples/tasks/README.md), where it is type-checked and tested with everything
else.

Fields are `name:type` pairs. The types are `string`, `number` and `boolean`; for anything richer,
pick the nearest and edit `Task.ts` afterwards. The plural is worked out by the common rules (`task`
to `tasks`, `category` to `categories`); give `--plural people` when the rules are wrong.

To switch the pack on, add one line where your app builds its mediator:

<!-- check:prelude
import { createMediator, type MediatorPort } from '@garkpit/mediator';
interface TaskStore { all(): Promise<unknown[]> }
declare class InMemoryTaskStore implements TaskStore { all(): Promise<unknown[]> }
declare function registerTasks(mediator: MediatorPort, deps: { store: TaskStore }): void;
const mediator = createMediator();
-->
```ts
registerTasks(mediator, { store: new InMemoryTaskStore() });
```

The in-memory store is there so the pack runs at once. Write a store over your database that
implements `TaskStore`, pass that instead, and no handler changes.

## Plain functions as well

Each request file also exports its request as a plain function, and the index gathers them. A caller
that prefers functions to `mediator.send(new CreateTask(...))` gets the same request through the same
pipeline:

<!-- check:prelude
import type { MediatorPort, RequestContext } from '@garkpit/mediator';
interface Task { id: string; title: string; done: boolean; priority: number }
type TaskFields = Omit<Task, 'id'>;
declare const mediator: MediatorPort;
declare function tasksFunctions(mediator: MediatorPort): {
  createTask(fields: TaskFields, ctx: RequestContext): Promise<Task>;
  updateTask(id: string, changes: Partial<TaskFields>, ctx: RequestContext): Promise<Task>;
  listTasks(ctx: RequestContext): Promise<Task[]>;
};
-->
```ts
const tasks = tasksFunctions(mediator);
const ctx = { actor: 'priya' };

const created = await tasks.createTask({ title: 'Write the report', done: false, priority: 2 }, ctx);
await tasks.updateTask(created.id, { done: true }, ctx);
const all = await tasks.listTasks(ctx);
```

The function sits in the same file as the request it wraps, so whoever changes the request's inputs
sees the function they must change with it.

## One new Command or Query

`command` and `query` write a slice with nothing in it yet: the request class with a `parse` to
complete, a handler that throws "not written yet", and a test marked to do. A Command starts with an
audit record; add `mutexKey()` if two must not run at once on the same thing.

```sh
bun ../GarkpitMediator/generator/cli.ts command billing MarkInvoicePaid --dry-run
```

```text
  new      src/features/billing/deps.ts
  new      src/features/billing/index.ts
  new      src/features/billing/mark-invoice-paid/MarkInvoicePaid.test.ts
  new      src/features/billing/mark-invoice-paid/MarkInvoicePaid.ts
  new      src/features/billing/mark-invoice-paid/MarkInvoicePaidHandler.ts

Dry run: nothing written. 5 files would be new.
```

## What it will and will not touch

- **It never replaces your work.** If a file already exists with other contents, nothing at all is
  written and the files in the way are named. `--force` replaces them; `--dry-run` shows the plan first.
- **It is safe to run twice.** A file already as planned is left alone and reported as up to date.
- **The index belongs to the generator.** An area's `index.ts` is worked out from the slice folders:
  one registration line and one plain function per folder that holds `Name.ts` and `NameHandler.ts`.
  Add or remove a slice by hand, run `sync`, and the index is right again.
- **An index you wrote yourself is left alone.** The generator recognises its own index by its first
  line. In an area whose index was written by hand, it writes the slice and tells you the line to add.
- **One rule makes the index possible:** every handler in a generated area takes a single argument, the
  area's dependencies (`deps.ts`). A handler that needs something new gets a new field there.

## The generator is built this way too

`generator/` is itself a small command-line app on the mediator. Working out what to write is a Query
(`PlanCrudPack`, `PlanSlice`, `PlanIndex`), writing it is a Command (`WritePlan`), and `--dry-run` is
the Query without the Command. Its command-line door is the kind described in
[command-line tools and background services](command-line.md), and its own index is one it wrote.

## Why not an existing scaffolding tool

We looked before writing one. The general tools (plop, hygen, scaffdog, Yeoman, Nx generators, Turbo's
generator) would each add between ninety and five hundred packages to a library that has none, two are
no longer maintained, and none knows this pattern. The scaffolders made for Command and Query code are
tied to other frameworks. So this one is a few hundred lines with no dependencies. Its rule for an
existing file (skip it if it is already right, never replace it otherwise) follows hygen and plop, and
its templates are plain TypeScript functions, which the compiler checks.
