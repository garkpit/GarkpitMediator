import { expect, test } from 'bun:test';
import { createGenerator } from './app';
import { COMMANDS, createCli } from './door';
import { memoryFiles } from './files';

const setup = (initial: Record<string, string> = {}) => {
  const files = memoryFiles(initial);
  return { files, run: createCli(createGenerator({ files }), { invokedAs: 'slice' }) };
};

test('with no words, --help, -h or help, the door prints the command list and exits 0', async () => {
  const { run } = setup();
  for (const argv of [[], ['--help'], ['-h'], ['help']]) {
    const result = await run(argv);
    expect(result.exitCode).toBe(0);
    for (const command of COMMANDS) expect(result.stdout).toContain(command.name);
  }
});

test('every command has help with a usage line and an example, reached three ways', async () => {
  const { run } = setup();
  for (const command of COMMANDS) {
    const viaHelp = await run(['help', command.name]);
    expect(viaHelp.stdout).toContain(`slice ${command.usage}`);
    expect(viaHelp.stdout).toContain(`slice ${command.example}`);
    if (command.name !== 'help') {
      expect((await run([command.name, '--help'])).stdout).toBe(viaHelp.stdout);
      expect((await run([command.name, '-h'])).stdout).toBe(viaHelp.stdout);
    }
  }
});

test('crud --dry-run lists the files and writes none; without it the files are written', async () => {
  const { files, run } = setup();
  const dry = await run(['crud', 'task', '--fields', 'title:string,done:boolean', '--dry-run']);
  expect(dry.exitCode).toBe(0);
  expect(dry.stdout).toContain('new      src/features/tasks/create-task/CreateTask.ts');
  expect(dry.stdout).toContain('Dry run: nothing written. 20 files would be new.');
  expect(files.snapshot()).toEqual({});

  const real = await run(['crud', 'task', '--fields', 'title:string,done:boolean']);
  expect(real.stdout).toContain('Wrote 20 files.');
  expect(Object.keys(files.snapshot())).toHaveLength(20);

  const again = await run(['crud', 'task', '--fields', 'title:string,done:boolean']);
  expect(again.stdout).toContain('Wrote 0 files; 20 already up to date.');
});

test('command and query add a slice to an area, and sync rebuilds its index', async () => {
  const { files, run } = setup();
  expect((await run(['command', 'billing', 'MarkInvoicePaid', '--root', 'app/features'])).exitCode).toBe(0);
  expect((await run(['query', 'billing', 'get-invoice', '--root', 'app/features'])).stdout).toContain('update   app/features/billing/index.ts');
  expect(files.read('app/features/billing/index.ts')).toContain('getInvoice: getInvoice(mediator)');

  files.write('app/features/billing/void-invoice/VoidInvoice.ts', '');
  files.write('app/features/billing/void-invoice/VoidInvoiceHandler.ts', '');
  expect((await run(['sync', 'billing', '--root', 'app/features'])).exitCode).toBe(0);
  expect(files.read('app/features/billing/index.ts')).toContain('mediator.register(VoidInvoice, new VoidInvoiceHandler(deps));');
});

test('--json prints one line of JSON for a result and for an error', async () => {
  const { run } = setup();
  const ok = JSON.parse((await run(['query', 'billing', 'GetInvoice', '--dry-run', '--json'])).stdout);
  expect(ok).toMatchObject({ ok: true, dryRun: true, files: [{ path: 'src/features/billing/deps.ts', status: 'new' }, {}, {}, {}, {}] });
  const failed = await run(['crud', '--json']);
  expect(failed.exitCode).toBe(2);
  expect(JSON.parse(failed.stderr)).toMatchObject({ ok: false, error: { code: 'USAGE' } });
});

test('exit code 2 for a mistake in the command line, with the closest match suggested', async () => {
  const { run } = setup();
  expect(await run(['crudd', 'task'])).toMatchObject({ exitCode: 2, stderr: 'Unknown command "crudd". Did you mean "crud"? Run "slice help" for the list.\n' });
  expect((await run(['crud', 'task', '--feilds', 'a:string'])).stderr).toContain('Did you mean --fields?');
  expect((await run(['crud', 'task', '--fields'])).stderr).toContain('--fields needs a value');
  expect((await run(['sync', 'billing', '--fields', 'a:string'])).stderr).toContain('Unknown flag "--fields" for sync');
  expect((await run(['crud', 'task', 'extra'])).stderr).toContain('one word too many');
  expect((await run(['crud'])).exitCode).toBe(2);
});

test('exit code 1, and nothing written, when a file would be overwritten; --force replaces it', async () => {
  const { files, run } = setup({ 'src/features/tasks/Task.ts': '// edited by hand\n' });
  const refused = await run(['crud', 'task']);
  expect(refused.exitCode).toBe(1);
  expect(refused.stderr).toContain('src/features/tasks/Task.ts');
  expect(Object.keys(files.snapshot())).toEqual(['src/features/tasks/Task.ts']);

  const dry = await run(['crud', 'task', '--dry-run']);
  expect(dry.stdout).toContain('differs  src/features/tasks/Task.ts');
  expect(dry.stdout).toContain('1 already exists with other contents');

  expect((await run(['crud', 'task', '--force'])).exitCode).toBe(0);
  expect(files.read('src/features/tasks/Task.ts')).toContain('export interface Task {');
});
