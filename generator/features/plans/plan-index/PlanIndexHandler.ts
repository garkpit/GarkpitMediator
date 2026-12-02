import type { Handler } from '@garkpit/mediator';
import { UsageError } from '../../../errors';
import { toPlan, type Plan } from '../../../plan';
import { slicesOnDisk } from '../../../scan';
import { areaIndexFile } from '../../../templates/areaIndex';
import type { PlansDeps } from '../deps';
import type { PlanIndex } from './PlanIndex';

export class PlanIndexHandler implements Handler<PlanIndex, Plan> {
  constructor(private readonly deps: PlansDeps) {}

  async handle(query: PlanIndex): Promise<Plan> {
    const slices = slicesOnDisk(this.deps.files, query.root, query.area);
    if (slices.length === 0) {
      throw new UsageError(`There are no slices in ${query.root}/${query.area}. A slice is a folder holding Name.ts and NameHandler.ts. Is --root right?`);
    }
    return toPlan(this.deps.files, [areaIndexFile(query.root, query.area, slices)]);
  }
}
