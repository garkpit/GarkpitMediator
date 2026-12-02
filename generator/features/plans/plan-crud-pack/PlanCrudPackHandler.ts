import type { Handler } from '@garkpit/mediator';
import { toPlan, type Plan } from '../../../plan';
import { indexWith } from '../../../scan';
import { areaNames } from '../../../templates/areaIndex';
import { crudFiles, crudSlices } from '../../../templates/crud';
import type { PlansDeps } from '../deps';
import type { PlanCrudPack } from './PlanCrudPack';

export class PlanCrudPackHandler implements Handler<PlanCrudPack, Plan> {
  constructor(private readonly deps: PlansDeps) {}

  async handle(query: PlanCrudPack): Promise<Plan> {
    const { root, spec } = query;
    const index = indexWith(this.deps.files, root, spec.area, crudSlices(spec));
    const area = areaNames(spec.area).pascal;
    const register = `Where the app builds its mediator, add: register${area}(mediator, { store: new InMemory${spec.entity.pascal}Store() }). Both come from ${root}/${spec.area}.`;
    return toPlan(this.deps.files, [...crudFiles(root, spec), ...index.files], [...index.notes, register]);
  }
}
