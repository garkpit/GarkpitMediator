import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import type { Task } from '../Task';

/** List every task. */
export class ListTasks extends Query<Task[]> {
  /** The one place untyped input becomes a ListTasks. Every door uses it. */
  static parse(_input: unknown): ListTasks {
    return new ListTasks();
  }
}

/** ListTasks as a plain function: `listTasks(mediator)(ctx)`. */
export const listTasks =
  (mediator: MediatorPort) =>
  (ctx: RequestContext): Promise<Task[]> =>
    mediator.send(new ListTasks(), ctx);
