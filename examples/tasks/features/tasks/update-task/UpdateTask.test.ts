import { expect, test } from 'bun:test';
import { TaskNotFoundError, TaskValidationError } from '../Task';
import { CHANGED_FIELDS, createTasksTestApp, SAMPLE_FIELDS } from '../testing';
import { UpdateTask } from './UpdateTask';

test('UpdateTask changes the fields given, keeps the rest and audits the change', async () => {
  const app = createTasksTestApp();
  const { id } = await app.store.insert(SAMPLE_FIELDS);
  const updated = await app.mediator.send(new UpdateTask(id, CHANGED_FIELDS), { actor: 'priya' });
  expect(updated).toEqual({ id, ...SAMPLE_FIELDS, ...CHANGED_FIELDS });
  expect(app.auditLog.at(-1)).toMatchObject({ action: 'task.update', actor: 'priya', outcome: 'ok', resourceId: id });
});

test('UpdateTask is locked per task, and parse refuses a change with no fields', () => {
  expect(new UpdateTask('task-1', CHANGED_FIELDS).mutexKey()).toBe('task:task-1');
  expect(() => UpdateTask.parse({ id: 'task-1' })).toThrow(TaskValidationError);
});

test('UpdateTask fails with TaskNotFoundError when there is no such task, and the audit record says it failed', async () => {
  const app = createTasksTestApp();
  const error = await app.mediator.send(new UpdateTask('missing', CHANGED_FIELDS), { actor: 'priya' }).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(TaskNotFoundError);
  expect(app.auditLog.at(-1)).toMatchObject({ outcome: 'fail', error: { code: 'TaskNotFoundError' } });
});
