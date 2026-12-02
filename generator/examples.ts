// The commands that made examples/tasks, in one place. Run this file to rebuild that example after a
// template changes: `bun run slice:examples`. The check fails until the kept copy matches.
import { resolve } from 'node:path';
import { createGenerator } from './app';
import { createCli } from './door';
import { diskFiles } from './files';

export const REPO = resolve(import.meta.dir, '..');

export const TASKS_EXAMPLE = [
  ['crud', 'task', '--fields', 'title:string,done:boolean,priority:number', '--root', 'examples/tasks/features'],
  ['query', 'tasks', 'CountOpenTasks', '--root', 'examples/tasks/features']
] as const;

if (import.meta.main) {
  const run = createCli(createGenerator({ files: diskFiles(REPO) }));
  for (const argv of TASKS_EXAMPLE) {
    const result = await run([...argv, '--force']);
    process.stdout.write(result.stdout);
    process.stderr.write(result.stderr);
    if (result.exitCode !== 0) process.exit(result.exitCode);
  }
}
