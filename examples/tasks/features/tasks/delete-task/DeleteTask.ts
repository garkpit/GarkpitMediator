import { Command, type AuditInfo, type HasAuditInfo, type HasMutexKey, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parseTaskId } from '../Task';

/** Delete one task. Locked per task, so it cannot run in the middle of a change to the same one. Audited. */
export class DeleteTask extends Command<void> implements HasMutexKey, HasAuditInfo {
  constructor(readonly id: string) {
    super();
  }

  mutexKey(): string {
    return `task:${this.id}`;
  }

  auditInfo(): AuditInfo {
    return { action: 'task.delete', resourceId: this.id, details: {} };
  }

  /** The one place untyped input becomes a DeleteTask. Every door uses it. */
  static parse(input: unknown): DeleteTask {
    return new DeleteTask(parseTaskId(input));
  }
}

/** DeleteTask as a plain function: `deleteTask(mediator)(id, ctx)`. */
export const deleteTask =
  (mediator: MediatorPort) =>
  (id: string, ctx: RequestContext): Promise<void> =>
    mediator.send(new DeleteTask(id), ctx);
