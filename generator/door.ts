// The command-line door. It reads the words typed, builds a request, sends it and says what happened.
// Planning is a Query and writing is a Command, so --dry-run is the plan without the write.
import { MutexHeldError, type RequestContext } from '@garkpit/mediator';
import type { Generator } from './app';
import { ConflictError, UsageError } from './errors';
import { PlanCrudPack } from './features/plans/plan-crud-pack/PlanCrudPack';
import { PlanIndex } from './features/plans/plan-index/PlanIndex';
import { PlanSlice } from './features/plans/plan-slice/PlanSlice';
import { WritePlan } from './features/plans/write-plan/WritePlan';
import { DEFAULT_ROOT } from './input';
import type { FileStatus, Plan } from './plan';

/** What one run produced. Returned, not printed, so a test can read it. */
export interface CliResult {
  exitCode: 0 | 1 | 2;
  stdout: string;
  stderr: string;
}

type FlagKind = 'value' | 'switch';
const COMMON: ReadonlyArray<readonly [string, string]> = [
  ['--root <dir>', `The folder the feature areas live in. Default: ${DEFAULT_ROOT}.`],
  ['--dry-run', 'Show what would be written and write nothing.'],
  ['--force', 'Replace files that already exist with other contents.'],
  ['--json', 'Print the result as JSON.']
];

/** The one table the help text, the flag parser and the docs are made from. */
export const COMMANDS = [
  {
    name: 'crud',
    usage: 'crud <thing> [--fields <list>] [--plural <word>] [--area <folder>]',
    what: 'Write the five usual operations on one kind of thing: create, get, list, update, delete.',
    flags: [
      ['--fields <list>', 'The fields, as name:type pairs. Types: string, number, boolean. Default: name:string.'],
      ['--plural <word>', 'The plural, when adding "s" is wrong: --plural people.'],
      ['--area <folder>', 'The area folder to write into. Default: the plural.'],
      ...COMMON
    ],
    example: 'crud task --fields title:string,done:boolean'
  },
  {
    name: 'command',
    usage: 'command <area> <Name>',
    what: 'Write one new Command slice (it changes something), ready to fill in.',
    flags: COMMON,
    example: 'command billing MarkInvoicePaid'
  },
  {
    name: 'query',
    usage: 'query <area> <Name>',
    what: 'Write one new Query slice (it reads something), ready to fill in.',
    flags: COMMON,
    example: 'query billing GetInvoice'
  },
  {
    name: 'sync',
    usage: 'sync <area>',
    what: "Rebuild an area's index from the slice folders in it.",
    flags: COMMON,
    example: 'sync billing'
  },
  { name: 'help', usage: 'help [command]', what: 'Show this list, or one command in full.', flags: [], example: 'help crud' }
] as const;

const FLAG_KINDS: Record<string, FlagKind> = {
  '--fields': 'value',
  '--plural': 'value',
  '--area': 'value',
  '--root': 'value',
  '--dry-run': 'switch',
  '--force': 'switch',
  '--json': 'switch'
};

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const next = Math.min(row[j]! + 1, row[j - 1]! + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = row[j]!;
      row[j] = next;
    }
  }
  return row[b.length]!;
}

/** The closest of `known` to what was typed, when it is close enough to be a slip of the fingers. */
export function nearest(typed: string, known: readonly string[]): string | undefined {
  const [best] = known.map((name) => ({ name, d: distance(typed, name) })).sort((a, b) => a.d - b.d);
  return best !== undefined && best.d <= Math.max(2, Math.floor(best.name.length / 3)) ? best.name : undefined;
}

export function helpText(invokedAs: string, name?: string): string {
  const command = COMMANDS.find((c) => c.name === name);
  if (command) {
    const flags = command.flags.map(([flag, text]) => `  ${flag.padEnd(17)} ${text}`).join('\n');
    return `${invokedAs} ${command.usage}\n  ${command.what}\n${flags ? `\nFlags\n${flags}\n` : ''}\nExample\n  ${invokedAs} ${command.example}\n`;
  }
  return `The slice generator for @garkpit/mediator: writes Commands, Queries, handlers and tests, the same way every time.

Usage
  ${invokedAs} <command>

Commands
${COMMANDS.map((c) => `  ${c.name.padEnd(8)} ${c.what}`).join('\n')}

Files go under ${DEFAULT_ROOT} in the folder you run this from (change it with --root).
Run "${invokedAs} help <command>" for flags and an example.
Exit codes: 0 done, 1 failed, 2 usage error.
`;
}

interface Parsed {
  words: string[];
  flags: Record<string, string>;
}

function parse(command: string, args: readonly string[], invokedAs: string): Parsed {
  const allowed = new Set((COMMANDS.find((c) => c.name === command)?.flags ?? []).map(([flag]) => flag.split(' ')[0]!));
  const parsed: Parsed = { words: [], flags: {} };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (!arg.startsWith('-')) {
      parsed.words.push(arg);
      continue;
    }
    if (!allowed.has(arg)) {
      const near = nearest(arg, [...allowed]);
      throw new UsageError(`Unknown flag "${arg}" for ${command}.${near ? ` Did you mean ${near}?` : ''} Run "${invokedAs} help ${command}".`);
    }
    if (FLAG_KINDS[arg] === 'switch') parsed.flags[arg] = 'true';
    else if (args[i + 1] === undefined || args[i + 1]!.startsWith('--')) throw new UsageError(`${arg} needs a value. Run "${invokedAs} help ${command}".`);
    else parsed.flags[arg] = args[++i]!;
  }
  return parsed;
}

const COLOUR: Record<FileStatus | 'replace', string> = { new: '32', same: '2', update: '36', differs: '33', replace: '33' };

function listing(plan: Plan, options: { colour: boolean; force: boolean }): string {
  return plan.files
    .map((file) => {
      const label = file.status === 'differs' && options.force ? 'replace' : file.status;
      const padded = label.padEnd(8);
      return `  ${options.colour ? `\u001b[${COLOUR[label]}m${padded}\u001b[0m` : padded} ${file.path}`;
    })
    .join('\n');
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function createCli(app: Generator, options: { colour?: boolean; invokedAs?: string } = {}) {
  const invokedAs = options.invokedAs ?? 'bun generator/cli.ts';
  const colour = options.colour ?? false;
  const ctx: RequestContext = { actor: 'command-line' };

  return async (argv: readonly string[]): Promise<CliResult> => {
    const [command, ...rest] = argv;
    const json = rest.includes('--json');
    const out = (stdout: string): CliResult => ({ exitCode: 0, stdout, stderr: '' });

    try {
      if (command === undefined || command === '--help' || command === '-h') return out(helpText(invokedAs));
      if (command === 'help') return out(helpText(invokedAs, rest[0]));
      const known = COMMANDS.map((c) => c.name as string);
      if (!known.includes(command)) {
        const near = nearest(command, known);
        throw new UsageError(`Unknown command "${command}".${near ? ` Did you mean "${near}"?` : ''} Run "${invokedAs} help" for the list.`);
      }
      if (rest.includes('--help') || rest.includes('-h')) return out(helpText(invokedAs, command));

      const { words, flags } = parse(command, rest, invokedAs);
      const root = flags['--root'];
      const request =
        command === 'crud'
          ? PlanCrudPack.parse({ entity: words[0], fields: flags['--fields'], plural: flags['--plural'], area: flags['--area'], root })
          : command === 'sync'
            ? PlanIndex.parse({ area: words[0], root })
            : PlanSlice.parse({ kind: command, area: words[0], name: words[1], root });
      const expected = command === 'command' || command === 'query' ? 2 : 1;
      if (words.length > expected) throw new UsageError(`"${words[expected]}" is one word too many for ${command}. Run "${invokedAs} help ${command}".`);

      const plan = await app.mediator.send(request, ctx);
      const dryRun = flags['--dry-run'] !== undefined;
      const force = flags['--force'] !== undefined;
      const result = dryRun ? undefined : await app.mediator.send(new WritePlan(plan, force), ctx);

      if (json) {
        return out(`${JSON.stringify({ ok: true, dryRun, files: plan.files.map(({ path, status }) => ({ path, status })), notes: plan.notes, ...(result ?? {}) })}\n`);
      }
      const differs = plan.files.filter((file) => file.status === 'differs').length;
      const summary = result
        ? `Wrote ${count(result.written.length, 'file', 'files')}${result.unchanged.length > 0 ? `; ${result.unchanged.length} already up to date` : ''}.`
        : `Dry run: nothing written. ${count(plan.files.filter((file) => file.status === 'new').length, 'file', 'files')} would be new${differs > 0 ? `, and ${differs} already ${differs === 1 ? 'exists' : 'exist'} with other contents (--force replaces ${differs === 1 ? 'it' : 'them'})` : ''}.`;
      const notes = plan.notes.length > 0 ? `\nNext\n${plan.notes.map((note) => `  - ${note}`).join('\n')}\n` : '';
      return out(`${listing(plan, { colour, force })}\n\n${summary}\n${notes}`);
    } catch (error) {
      const usage = error instanceof UsageError;
      const code = usage ? 'USAGE' : error instanceof ConflictError ? 'CONFLICT' : error instanceof MutexHeldError ? 'BUSY' : 'FAILED';
      const message = error instanceof MutexHeldError ? 'Another write is still running. Try again when it has finished.' : error instanceof Error ? error.message : String(error);
      return { exitCode: usage ? 2 : 1, stdout: '', stderr: json ? `${JSON.stringify({ ok: false, error: { code, message } })}\n` : `${message}\n` };
    }
  };
}
