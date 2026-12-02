import { expect, test } from 'bun:test';
import { TaskNotFoundError } from '../Task';
import { createTasksTestApp, SAMPLE_FIELDS } from '../testing';
import { GetTask } from './GetTask';

test('GetTask returns the task with that id', async () => {
  const app = createTasksTestApp();
  const stored = await app.store.insert(SAMPLE_FIELDS);
  expect(await app.mediator.send(new GetTask(stored.id), { actor: 'priya' })).toEqual(stored);
});

test('GetTask fails with TaskNotFoundError when there is no such task', async () => {
  const app = createTasksTestApp();
  const error = await app.mediator.send(new GetTask('missing'), { actor: 'priya' }).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(TaskNotFoundError);
});
