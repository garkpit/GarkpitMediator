import { expect, test } from 'bun:test';
import { createTasksTestApp, SAMPLE_FIELDS } from '../testing';
import { ListTasks } from './ListTasks';

test('ListTasks returns every task, and an empty list when there are none', async () => {
  const app = createTasksTestApp();
  expect(await app.mediator.send(new ListTasks(), { actor: 'priya' })).toEqual([]);
  const one = await app.store.insert(SAMPLE_FIELDS);
  const two = await app.store.insert(SAMPLE_FIELDS);
  expect(await app.mediator.send(new ListTasks(), { actor: 'priya' })).toEqual([one, two]);
});
