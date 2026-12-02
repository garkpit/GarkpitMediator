import { expect, test } from 'bun:test';
import { createGenerator } from '../../../app';
import { UsageError } from '../../../errors';
import { memoryFiles } from '../../../files';
import { PlanIndex } from './PlanIndex';

const ctx = { actor: 'test' };
const slice = (area: string, folder: string, name: string) => ({
  [`src/features/${area}/${folder}/${name}.ts`]: '',
  [`src/features/${area}/${folder}/${name}Handler.ts`]: '',
  [`src/features/${area}/${folder}/${name}.test.ts`]: ''
});

test('PlanIndex rebuilds the index from the slice folders, in name order, ignoring folders that are not slices', async () => {
  const files = memoryFiles({ ...slice('stock', 'receive-stock', 'ReceiveStock'), ...slice('stock', 'count-stock', 'CountStock'), 'src/features/stock/notes/README.md': '' });
  const plan = await createGenerator({ files }).mediator.send(PlanIndex.parse({ area: 'stock' }), ctx);
  expect(plan.files).toHaveLength(1);
  const index = plan.files[0]?.content ?? '';
  expect(index.indexOf('CountStockHandler(deps)')).toBeLessThan(index.indexOf('ReceiveStockHandler(deps)'));
  expect(index).toContain('export function registerStock(mediator: MediatorPort, deps: StockDeps): void {');
  expect(index).toContain('export { CountStock, ReceiveStock };');
  expect(index).not.toContain('README');
});

test('an index written by hand shows as "differs", so it is only replaced with --force', async () => {
  const files = memoryFiles({ ...slice('stock', 'count-stock', 'CountStock'), 'src/features/stock/index.ts': '// mine\n' });
  const plan = await createGenerator({ files }).mediator.send(PlanIndex.parse({ area: 'stock' }), ctx);
  expect(plan.files[0]?.status).toBe('differs');
});

test('PlanIndex says so when the area has no slices', async () => {
  const error = await createGenerator({ files: memoryFiles() }).mediator.send(PlanIndex.parse({ area: 'stock' }), ctx).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(UsageError);
  expect((error as Error).message).toContain('There are no slices in src/features/stock');
});
