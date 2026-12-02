import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { readArea, readRoot, requiredText } from '../../../input';
import type { Plan } from '../../../plan';

/** Plan a rebuilt index for one area, from the slice folders in it. Reads only. */
export class PlanIndex extends Query<Plan> {
  constructor(readonly root: string, readonly area: string) {
    super();
  }

  /** The one place untyped input becomes a PlanIndex. Every door uses it. */
  static parse(input: unknown): PlanIndex {
    return new PlanIndex(readRoot(input), readArea(requiredText(input, 'area', 'the area whose index to rebuild, for example: sync billing')));
  }
}

/** PlanIndex as a plain function: `planIndex(mediator)(root, area, ctx)`. */
export const planIndex =
  (mediator: MediatorPort) =>
  (root: string, area: string, ctx: RequestContext): Promise<Plan> =>
    mediator.send(new PlanIndex(root, area), ctx);
