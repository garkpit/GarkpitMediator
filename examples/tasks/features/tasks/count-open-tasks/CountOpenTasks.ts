import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';

/** TODO: say in one line what CountOpenTasks reads. */
export class CountOpenTasks extends Query<unknown> {
  // Add what the query needs as constructor parameters, and read them in parse() below.
  // Replace `unknown` above, in the handler and in the function below with the type it returns.

  /** The one place untyped input becomes a CountOpenTasks. Every door uses it. */
  static parse(_input: unknown): CountOpenTasks {
    return new CountOpenTasks();
  }
}

/** CountOpenTasks as a plain function: `countOpenTasks(mediator)(ctx)`. */
export const countOpenTasks =
  (mediator: MediatorPort) =>
  (ctx: RequestContext): Promise<unknown> =>
    mediator.send(new CountOpenTasks(), ctx);
