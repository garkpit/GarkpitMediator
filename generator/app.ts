// The composition root: the one place that builds the generator's mediator and registers its features.
import { createMediator, MutexBehavior, type Mediator } from '@garkpit/mediator';
import type { Files } from './files';
import { registerPlans } from './features/plans';

export interface Generator {
  mediator: Mediator;
}

export function createGenerator(options: { files: Files }): Generator {
  const mediator = createMediator({ behaviors: [new MutexBehavior()] });
  registerPlans(mediator, { files: options.files });
  return { mediator };
}
