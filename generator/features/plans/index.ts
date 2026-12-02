// Written by the slice generator from the folders beside this file. Do not edit it by hand:
// after adding or removing a slice folder, run the generator's "sync plans" command to rebuild it.
import type { MediatorPort } from '@garkpit/mediator';
import type { PlansDeps } from './deps';
import { PlanCrudPack, planCrudPack } from './plan-crud-pack/PlanCrudPack';
import { PlanCrudPackHandler } from './plan-crud-pack/PlanCrudPackHandler';
import { PlanIndex, planIndex } from './plan-index/PlanIndex';
import { PlanIndexHandler } from './plan-index/PlanIndexHandler';
import { PlanSlice, planSlice } from './plan-slice/PlanSlice';
import { PlanSliceHandler } from './plan-slice/PlanSliceHandler';
import { WritePlan, writePlan } from './write-plan/WritePlan';
import { WritePlanHandler } from './write-plan/WritePlanHandler';

/** Registers every plans handler. Call it once, where the app builds its mediator. */
export function registerPlans(mediator: MediatorPort, deps: PlansDeps): void {
  mediator.register(PlanCrudPack, new PlanCrudPackHandler(deps));
  mediator.register(PlanIndex, new PlanIndexHandler(deps));
  mediator.register(PlanSlice, new PlanSliceHandler(deps));
  mediator.register(WritePlan, new WritePlanHandler(deps));
}

/** Every plans request as a plain function, bound to one mediator. */
export function plansFunctions(mediator: MediatorPort) {
  return {
    planCrudPack: planCrudPack(mediator),
    planIndex: planIndex(mediator),
    planSlice: planSlice(mediator),
    writePlan: writePlan(mediator)
  };
}

export { PlanCrudPack, PlanIndex, PlanSlice, WritePlan };
