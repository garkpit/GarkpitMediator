import { expect, test } from 'bun:test';
import { createGenerator } from '../../../app';
import { ConflictError } from '../../../errors';
import { memoryFiles } from '../../../files';
import { toPlan } from '../../../plan';
import { WritePlan } from './WritePlan';

const ctx = { actor: 'test' };
const wanted = [
  { path: 'a/One.ts', content: 'one\n' },
  { path: 'a/Two.ts', content: 'two\n' }
];

test('WritePlan writes new files and reports files already as planned as unchanged', async () => {
  const files = memoryFiles({ 'a/Two.ts': 'two\n' });
  const result = await createGenerator({ files }).mediator.send(new WritePlan(toPlan(files, wanted)), ctx);
  expect(result).toEqual({ written: ['a/One.ts'], unchanged: ['a/Two.ts'] });
  expect(files.snapshot()).toEqual({ 'a/One.ts': 'one\n', 'a/Two.ts': 'two\n' });
});

test('WritePlan writes nothing at all when one file exists with other contents, unless forced', async () => {
  const files = memoryFiles({ 'a/Two.ts': 'edited by hand\n' });
  const { mediator } = createGenerator({ files });
  const plan = toPlan(files, wanted);

  const error = await mediator.send(new WritePlan(plan), ctx).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ConflictError);
  expect((error as ConflictError).paths).toEqual(['a/Two.ts']);
  expect(files.snapshot()).toEqual({ 'a/Two.ts': 'edited by hand\n' });

  expect(await mediator.send(new WritePlan(plan, true), ctx)).toEqual({ written: ['a/One.ts', 'a/Two.ts'], unchanged: [] });
  expect(files.read('a/Two.ts')).toBe('two\n');
});

test('WritePlan checks the disk as it is when it runs, not as it was when the plan was made', async () => {
  const files = memoryFiles();
  const plan = toPlan(files, wanted);
  files.write('a/One.ts', 'someone got there first\n');
  const error = await createGenerator({ files }).mediator.send(new WritePlan(plan), ctx).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ConflictError);
});

test('a file the generator wrote before is replaced without --force; the same file edited into something else is not', async () => {
  const mine = { path: 'a/index.ts', content: '// generated\nnew\n', rebuiltFrom: '// generated' };
  const ours = memoryFiles({ 'a/index.ts': '// generated\nold\n' });
  expect(await createGenerator({ files: ours }).mediator.send(new WritePlan(toPlan(ours, [mine])), ctx)).toEqual({ written: ['a/index.ts'], unchanged: [] });

  const theirs = memoryFiles({ 'a/index.ts': '// written by hand\n' });
  const error = await createGenerator({ files: theirs }).mediator.send(new WritePlan(toPlan(theirs, [mine])), ctx).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(ConflictError);
});
