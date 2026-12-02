import { Command, type AuditInfo, type HasAuditInfo, type HasMutexKey, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parseTaskChanges, parseTaskId, type Task, type TaskFields } from '../Task';

/** Change some fields of one task. Locked per task, so two changes to the same one cannot interleave. Audited. */
export class UpdateTask extends Command<Task> implements HasMutexKey, HasAuditInfo {
  constructor(readonly id: string, readonly changes: Partial<TaskFields>) {
    super();
  }

  mutexKey(): string {
    return `task:${this.id}`;
  }

  auditInfo(): AuditInfo {
    // Every changed field is recorded. Leave out any that should not be kept in an audit trail.
    return { action: 'task.update', resourceId: this.id, details: { ...this.changes } };
  }

  /** The one place untyped input becomes an UpdateTask. Every door uses it. */
  static parse(input: unknown): UpdateTask {
    return new UpdateTask(parseTaskId(input), parseTaskChanges(input));
  }
}

/** UpdateTask as a plain function: `updateTask(mediator)(id, changes, ctx)`. */
export const updateTask =
  (mediator: MediatorPort) =>
  (id: string, changes: Partial<TaskFields>, ctx: RequestContext): Promise<Task> =>
    mediator.send(new UpdateTask(id, changes), ctx);
