import { expect, test } from 'bun:test';
import { createGenerator } from '../../../app';
import { UsageError } from '../../../errors';
import { memoryFiles } from '../../../files';
import { PlanCrudPack } from '../plan-crud-pack/PlanCrudPack';
import { WritePlan } from '../write-plan/WritePlan';
import { PlanSlice } from './PlanSlice';

const ctx = { actor: 'test' };

test('PlanSlice in a new area plans the slice, an empty dependencies file and the index', async () => {
  const { mediator } = createGenerator({ files: memoryFiles() });
  const plan = await mediator.send(PlanSlice.parse({ kind: 'command', area: 'billing', name: 'mark-invoice-paid' }), ctx);
  expect(plan.files.map((file) => `${file.status} ${file.path}`)).toEqual([
    'new src/features/billing/deps.ts',
    'new src/features/billing/index.ts',
    'new src/features/billing/mark-invoice-paid/MarkInvoicePaid.test.ts',
    'new src/features/billing/mark-invoice-paid/MarkInvoicePaid.ts',
    'new src/features/billing/mark-invoice-paid/MarkInvoicePaidHandler.ts'
  ]);
  const request = plan.files.find((file) => file.path.endsWith('MarkInvoicePaid.ts'))?.content ?? '';
  expect(request).toContain('export class MarkInvoicePaid extends Command<void> implements HasAuditInfo');
  expect(request).toContain("action: 'billing.mark-invoice-paid'");
  expect(request).toContain('export const markInvoicePaid =');
});

test('PlanSlice in an area the generator made keeps its dependencies file and updates its index', async () => {
  const { mediator } = createGenerator({ files: memoryFiles() });
  await mediator.send(new WritePlan(await mediator.send(PlanCrudPack.parse({ entity: 'task' }), ctx)), ctx);
  const plan = await mediator.send(PlanSlice.parse({ kind: 'query', area: 'tasks', name: 'CountOpenTasks' }), ctx);
  expect(plan.files.map((file) => `${file.status} ${file.path}`)).toEqual([
    'new src/features/tasks/count-open-tasks/CountOpenTasks.test.ts',
    'new src/features/tasks/count-open-tasks/CountOpenTasks.ts',
    'new src/features/tasks/count-open-tasks/CountOpenTasksHandler.ts',
    'update src/features/tasks/index.ts'
  ]);
  const index = plan.files.find((file) => file.path.endsWith('index.ts'))?.content ?? '';
  expect(index).toContain('mediator.register(CountOpenTasks, new CountOpenTasksHandler(deps));');
  expect(index).toContain('mediator.register(UpdateTask, new UpdateTaskHandler(deps));');
});

test('an index written by hand is left alone, and the plan says which line to add to it', async () => {
  const files = memoryFiles({ 'src/features/notes/index.ts': '// mine\nexport function registerNotes() {}\n' });
  const plan = await createGenerator({ files }).mediator.send(PlanSlice.parse({ kind: 'query', area: 'notes', name: 'SearchNotes' }), ctx);
  expect(plan.files.map((file) => file.path)).not.toContain('src/features/notes/index.ts');
  expect(plan.notes[0]).toContain('written by hand');
  expect(plan.notes[0]).toContain('mediator.register(SearchNotes, new SearchNotesHandler(deps));');
});

test('PlanSlice.parse refuses a missing name and an area that is not a folder name', () => {
  expect(() => PlanSlice.parse({ kind: 'command', area: 'billing' })).toThrow(UsageError);
  expect(() => PlanSlice.parse({ kind: 'command', area: 'Billing', name: 'Pay' })).toThrow(/lower-case words/);
});
