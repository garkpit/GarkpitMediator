import { expect, test } from 'bun:test';
import { createGenerator } from '../../../app';
import { UsageError } from '../../../errors';
import { memoryFiles } from '../../../files';
import { PlanCrudPack } from './PlanCrudPack';

const ctx = { actor: 'test' };

test('PlanCrudPack plans five slices, the shared files and the index, and writes nothing', async () => {
  const files = memoryFiles();
  const plan = await createGenerator({ files }).mediator.send(PlanCrudPack.parse({ entity: 'invoice-line', fields: 'amount:number' }), ctx);

  expect(plan.files.map((file) => file.path)).toEqual([
    'src/features/invoice-lines/InvoiceLine.ts',
    'src/features/invoice-lines/InvoiceLineStore.ts',
    'src/features/invoice-lines/create-invoice-line/CreateInvoiceLine.test.ts',
    'src/features/invoice-lines/create-invoice-line/CreateInvoiceLine.ts',
    'src/features/invoice-lines/create-invoice-line/CreateInvoiceLineHandler.ts',
    'src/features/invoice-lines/delete-invoice-line/DeleteInvoiceLine.test.ts',
    'src/features/invoice-lines/delete-invoice-line/DeleteInvoiceLine.ts',
    'src/features/invoice-lines/delete-invoice-line/DeleteInvoiceLineHandler.ts',
    'src/features/invoice-lines/deps.ts',
    'src/features/invoice-lines/get-invoice-line/GetInvoiceLine.test.ts',
    'src/features/invoice-lines/get-invoice-line/GetInvoiceLine.ts',
    'src/features/invoice-lines/get-invoice-line/GetInvoiceLineHandler.ts',
    'src/features/invoice-lines/index.ts',
    'src/features/invoice-lines/list-invoice-lines/ListInvoiceLines.test.ts',
    'src/features/invoice-lines/list-invoice-lines/ListInvoiceLines.ts',
    'src/features/invoice-lines/list-invoice-lines/ListInvoiceLinesHandler.ts',
    'src/features/invoice-lines/testing.ts',
    'src/features/invoice-lines/update-invoice-line/UpdateInvoiceLine.test.ts',
    'src/features/invoice-lines/update-invoice-line/UpdateInvoiceLine.ts',
    'src/features/invoice-lines/update-invoice-line/UpdateInvoiceLineHandler.ts'
  ]);
  expect(plan.files.every((file) => file.status === 'new')).toBe(true);
  expect(plan.notes.join(' ')).toContain('registerInvoiceLines(mediator, { store: new InMemoryInvoiceLineStore() })');
  expect(files.snapshot()).toEqual({});
});

test('the same request gives the same plan, byte for byte', async () => {
  const input = { entity: 'Person', plural: 'people', fields: 'name:string,age:number,active:boolean', root: 'lib/features/' };
  const first = await createGenerator({ files: memoryFiles() }).mediator.send(PlanCrudPack.parse(input), ctx);
  const second = await createGenerator({ files: memoryFiles() }).mediator.send(PlanCrudPack.parse(input), ctx);
  expect(second).toEqual(first);
  expect(first.files[0]?.path).toBe('lib/features/people/Person.ts');
  expect(first.files.map((file) => file.path)).toContain('lib/features/people/list-people/ListPeople.ts');
});

test('PlanCrudPack.parse refuses a missing name, and a plural that equals the singular', () => {
  expect(() => PlanCrudPack.parse({})).toThrow(UsageError);
  expect(() => PlanCrudPack.parse({ entity: 'sheep', plural: 'sheep' })).toThrow(/--plural/);
});
