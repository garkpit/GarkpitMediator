import type { Handler } from '@garkpit/mediator';
import { toPlan, type Plan } from '../../../plan';
import { indexWith } from '../../../scan';
import { emptyDepsFile, sliceFiles } from '../../../templates/slice';
import type { PlansDeps } from '../deps';
import type { PlanSlice } from './PlanSlice';

export class PlanSliceHandler implements Handler<PlanSlice, Plan> {
  constructor(private readonly deps: PlansDeps) {}

  async handle(query: PlanSlice): Promise<Plan> {
    const { root, spec } = query;
    const { files } = this.deps;
    // An area that already has a dependencies file keeps it.
    const deps = files.read(`${root}/${spec.area}/deps.ts`) === undefined ? [emptyDepsFile(root, spec.area)] : [];
    const index = indexWith(files, root, spec.area, [{ folder: spec.name.kebab, request: spec.name.pascal }]);
    const todo = `${spec.name.pascal} is a skeleton: its handler throws until you write it, and its test is marked to do.`;
    return toPlan(files, [...sliceFiles(root, spec), ...deps, ...index.files], [...index.notes, todo]);
  }
}
