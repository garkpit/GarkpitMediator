// The generator's output is kept in the repository, where it is type-checked and its tests run with
// everything else. These tests fail when a template changes and the kept copy has not been rebuilt.
import { expect, test } from 'bun:test';
import { createGenerator } from './app';
import { createCli } from './door';
import { REPO, TASKS_EXAMPLE } from './examples';
import { diskFiles } from './files';

const run = createCli(createGenerator({ files: diskFiles(REPO) }));

const stale = async (argv: readonly string[]) => {
  const result = await run([...argv, '--dry-run', '--json']);
  expect(result.stderr).toBe('');
  return (JSON.parse(result.stdout) as { files: { path: string; status: string }[] }).files.filter((file) => file.status !== 'same');
};

test('examples/tasks is exactly what the generator writes today (rebuild it with: bun run slice:examples)', async () => {
  for (const argv of TASKS_EXAMPLE) expect(await stale(argv)).toEqual([]);
});

test("the generator's own index is one it would write itself", async () => {
  expect(await stale(['sync', 'plans', '--root', 'generator/features'])).toEqual([]);
});
