// The command-line door. Like the HTTP door, each command does three things and nothing else: turn the
// words typed into a Command or Query, send it, and say what happened. No command touches the store.
import type { RequestContext } from '@garkpit/mediator';
import type { App } from '../app';
import { toApiError } from '../errors';
import { CreateNote, GetNote, ListNotes, RenameNote } from '../features/notes';
import type { Note } from '../store';

/** What one run produced. It is returned, not printed, so a test can read it without a child process. */
export interface CliResult {
  /** 0 done, 1 the request failed, 2 the command line itself was wrong. */
  exitCode: 0 | 1 | 2;
  stdout: string;
  stderr: string;
}

/** The one table the help text is written from. */
export const NOTE_COMMANDS = [
  { usage: 'add <title> [--body <text>]', what: 'Create a note.' },
  { usage: 'list', what: 'List every note, most recently changed first.' },
  { usage: 'show <id>', what: 'Show one note.' },
  { usage: 'rename <id> <title>', what: 'Give a note a new title.' }
] as const;

const asText = (data: Note | Note[]): string => {
  const notes = Array.isArray(data) ? data : [data];
  return notes.length === 0 ? 'No notes yet.\n' : `${notes.map((note) => `${note.id}  ${note.title}`).join('\n')}\n`;
};

export function createCli(app: App): (argv: readonly string[], actor: string) => Promise<CliResult> {
  const { mediator } = app;

  return async (argv, actor) => {
    const json = argv.includes('--json');
    const bodyAt = argv.indexOf('--body');
    const body = bodyAt === -1 ? undefined : argv[bodyAt + 1];
    const [command, ...words] = argv.filter((word, i) => word !== '--json' && (bodyAt === -1 || (i !== bodyAt && i !== bodyAt + 1)));
    // A real tool takes the actor from whoever is signed in. `via` marks the audit row with the door used.
    const ctx: RequestContext = { actor, correlationId: crypto.randomUUID(), audit: { via: 'command-line' } };
    const done = (data: Note | Note[]): CliResult => ({ exitCode: 0, stdout: json ? `${JSON.stringify(data)}\n` : asText(data), stderr: '' });

    try {
      if (command === 'add') return done(await mediator.send(CreateNote.parse({ title: words[0], ...(body !== undefined ? { body } : {}) }), ctx));
      if (command === 'list') return done(await mediator.send(new ListNotes(), ctx));
      if (command === 'show') return done(await mediator.send(GetNote.parse({ id: words[0] }), ctx));
      if (command === 'rename') return done(await mediator.send(RenameNote.parse({ id: words[0], title: words[1] }), ctx));
      return { exitCode: 2, stdout: '', stderr: `Unknown note command "${command ?? ''}". Commands: add, list, show, rename.\n` };
    } catch (error) {
      // The same mapping the HTTP door uses, so both doors report a failure with the same code and words.
      const failure = toApiError(error);
      return {
        exitCode: failure.code === 'VALIDATION_FAILED' ? 2 : 1,
        stdout: '',
        stderr: json ? `${JSON.stringify({ ok: false, error: failure })}\n` : `${failure.message}\n`
      };
    }
  };
}
