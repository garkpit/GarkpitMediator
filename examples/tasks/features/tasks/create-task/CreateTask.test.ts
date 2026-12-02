import { expect, test } from 'bun:test';
import { TaskValidationError } from '../Task';
import { createTasksTestApp, SAMPLE_FIELDS } from '../testing';
import { CreateTask } from './CreateTask';

test('CreateTask stores the task and writes one audit record that names it', async () => {
  const app = createTasksTestApp();
  const created = await app.mediator.send(new CreateTask(SAMPLE_FIELDS), { actor: 'priya' });
  expect(created).toEqual({ id: 'task-1', ...SAMPLE_FIELDS });
  expect(await app.store.find(created.id)).toEqual(created);
  expect(app.auditLog).toMatchObject([{ action: 'task.create', actor: 'priya', outcome: 'ok', resourceId: 'task-1' }]);
});

test('CreateTask.parse reads valid input and refuses input with a field missing', () => {
  expect(CreateTask.parse(SAMPLE_FIELDS).fields).toEqual(SAMPLE_FIELDS);
  expect(() => CreateTask.parse({})).toThrow(TaskValidationError);
});
