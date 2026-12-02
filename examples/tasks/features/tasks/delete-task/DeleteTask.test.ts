import { expect, test } from 'bun:test';
import { TaskNotFoundError } from '../Task';
import { createTasksTestApp, SAMPLE_FIELDS } from '../testing';
import { DeleteTask } from './DeleteTask';

test('DeleteTask removes the task and audits the removal', async () => {
  const app = createTasksTestApp();
  const { id } = await app.store.insert(SAMPLE_FIELDS);
  await app.mediator.send(new DeleteTask(id), { actor: 'priya' });
  expect(await app.store.find(id)).toBeUndefined();
  expect(app.auditLog.at(-1)).toMatchObject({ action: 'task.delete', actor: 'priya', outcome: 'ok', resourceId: id });
});

test('DeleteTask fails with TaskNotFoundError when there is no such task', async () => {
  const app = createTasksTestApp();
  const error = await app.mediator.send(new DeleteTask('missing'), { actor: 'priya' }).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(TaskNotFoundError);
});
