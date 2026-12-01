# Command-line tools and background services

The mediator is not a web library. It knows nothing about HTTP, terminals or timers: it takes a
request, runs it through the pipeline and returns the result. So the same Commands and Queries serve
any kind of app. What changes from one kind to the next is only the **door**: the small piece of code
through which a request arrives.

| Kind of app | The door | What the door does |
|---|---|---|
| Web app | a route | reads the HTTP request, sends, wraps the result in the [envelope](http.md) |
| Command-line tool | the argument parser | reads the words typed, sends, prints the result and sets the exit code |
| Background service | a timer, a queue reader or a file watcher | decides when to run, sends, reports a failure |
| Assistant or MCP server | a tool call | see [the agentic interface](agentic-interface.md) |

A door holds no logic of its own. It never reads the database and never decides anything about the
feature. That rule is what lets an app grow a second door later without a second copy of the work.

## A command-line door

Each command does three things: turn the words into a request, send it, and say what happened.

<!-- check:prelude
import { Command, Query } from '@garkpit/mediator';
interface Note { id: string; title: string }
class CreateNote extends Command<Note> {
  constructor(readonly title: string) { super(); }
  static parse(input: unknown): CreateNote { return new CreateNote(String((input as { title: unknown }).title)); }
}
class ListNotes extends Query<Note[]> {}
declare function asText(data: unknown): string;
declare function toMessage(error: unknown): string;
-->
```ts
import type { MediatorPort, RequestContext } from '@garkpit/mediator';

/** What one run produced. Returned, not printed, so a test can read it. */
export interface CliResult {
  exitCode: 0 | 1 | 2;
  stdout: string;
  stderr: string;
}

export function createCli(mediator: MediatorPort) {
  return async (argv: readonly string[], actor: string): Promise<CliResult> => {
    const json = argv.includes('--json');
    const [command, ...words] = argv.filter((word) => word !== '--json');
    const ctx: RequestContext = { actor, audit: { via: 'command-line' } };
    const done = (data: unknown): CliResult => ({ exitCode: 0, stdout: `${json ? JSON.stringify(data) : asText(data)}\n`, stderr: '' });

    try {
      if (command === 'add') return done(await mediator.send(CreateNote.parse({ title: words[0] }), ctx));
      if (command === 'list') return done(await mediator.send(new ListNotes(), ctx));
      return { exitCode: 2, stdout: '', stderr: `Unknown command "${command ?? ''}". Commands: add, list.\n` };
    } catch (error) {
      return { exitCode: 1, stdout: '', stderr: `${toMessage(error)}\n` };
    }
  };
}
```

Three things to notice.

- **The door returns its output instead of printing it.** The file the user runs is then four lines,
  and a test can call the door directly and compare what comes back.
- **`CreateNote.parse` is the same function the web route uses.** Untyped input becomes a request in
  one place per feature, whichever door it came through.
- **`audit: { via: 'command-line' }`** adds the door's name to the audit row, so the audit trail shows
  who made a change and by which route.

The file the user runs only connects the door to the process:

<!-- check:prelude
import type { MediatorPort } from '@garkpit/mediator';
interface CliResult { exitCode: 0 | 1 | 2; stdout: string; stderr: string }
declare function createCli(mediator: MediatorPort): (argv: readonly string[], actor: string) => Promise<CliResult>;
declare const mediator: MediatorPort;
declare function signedInUser(): string;
-->
```ts
const result = await createCli(mediator)(process.argv.slice(2), signedInUser());
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exit(result.exitCode);
```

Because every read already returns plain data, `--json` costs one line. Because every change already
passes through the pipeline, the command line gets locking, the audit record and the log line without
writing any of them.

## A background service

A scheduled job is a Command like any other. The timer is the door: it knows when to run and nothing
about what the job does.

<!-- check:prelude
import type { MediatorPort } from '@garkpit/mediator';
declare const mediator: MediatorPort;
declare function report(error: unknown): void;
-->
```ts
import { Command, type AuditInfo, type HasAuditInfo, type HasMutexKey } from '@garkpit/mediator';

/** Remove notes nobody has opened for a year. Locked, so two runs cannot overlap; audited. */
export class TidyOldNotes extends Command<{ removed: number }> implements HasMutexKey, HasAuditInfo {
  mutexKey(): string {
    return 'job:tidy-old-notes';
  }

  auditInfo(): AuditInfo {
    return { action: 'notes.tidy', details: { olderThanDays: 365 } };
  }
}

const ONE_DAY = 24 * 60 * 60 * 1000;
setInterval(() => {
  mediator.send(new TidyOldNotes(), { actor: 'timer', audit: { via: 'schedule' } }).catch(report);
}, ONE_DAY);
```

The work is in the handler, so the same job can be run by hand from the command line, offered to an
assistant as a tool, and tested without waiting for a timer. A queue reader or a file watcher is the
same shape: when something arrives, build the request and send it.

## Why bother, for a small tool

A small tool rarely stays small, and it rarely keeps one door. The usual path is a script, then a
command with flags, then somebody wants the same thing on a web page or from an AI agent. If the work
lives in the argument parser, each new door needs its own copy. If the work is a list of Commands and
Queries, each new door is a short file.

It also keeps each feature small enough to read in one go. To change what `add` does, a person or a
coding agent opens one folder: the request, its handler and its test. Nothing about the terminal is
in there. See [working with AI coding agents](ai-coding-agents.md).

## See it working

[`examples/notes`](../examples/notes/README.md) has a command-line door beside its HTTP, chat and MCP
doors, in `src/cli/cli.ts`:

```sh
bun examples/notes/main.ts note add "Shopping" --json
bun examples/notes/main.ts help note
bun run example        # the tour uses all four doors and prints one audit trail
```
