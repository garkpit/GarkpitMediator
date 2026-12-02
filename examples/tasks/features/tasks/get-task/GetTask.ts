import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parseTaskId, type Task } from '../Task';

/** Get one task by its id. Fails with TaskNotFoundError when there is none. */
export class GetTask extends Query<Task> {
  constructor(readonly id: string) {
    super();
  }

  /** The one place untyped input becomes a GetTask. Every door uses it. */
  static parse(input: unknown): GetTask {
    return new GetTask(parseTaskId(input));
  }
}

/** GetTask as a plain function: `getTask(mediator)(id, ctx)`. */
export const getTask =
  (mediator: MediatorPort) =>
  (id: string, ctx: RequestContext): Promise<Task> =>
    mediator.send(new GetTask(id), ctx);
