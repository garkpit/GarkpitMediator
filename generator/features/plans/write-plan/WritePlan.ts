import { Command, type HasMutexKey, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import type { Plan } from '../../../plan';

export interface WriteResult {
  /** Files created or replaced. */
  written: string[];
  /** Files that were already exactly as planned. */
  unchanged: string[];
}

/**
 * Write a plan's files. Locked, so two writes cannot interleave. Nothing is written if any file
 * already exists with other contents, unless `force` is set.
 */
export class WritePlan extends Command<WriteResult> implements HasMutexKey {
  constructor(readonly plan: Plan, readonly force: boolean = false) {
    super();
  }

  mutexKey(): string {
    return 'generator:write';
  }
}

/** WritePlan as a plain function: `writePlan(mediator)(plan, force, ctx)`. */
export const writePlan =
  (mediator: MediatorPort) =>
  (plan: Plan, force: boolean, ctx: RequestContext): Promise<WriteResult> =>
    mediator.send(new WritePlan(plan, force), ctx);
