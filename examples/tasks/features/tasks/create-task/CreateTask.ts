import { Command, type AuditInfo, type HasAuditInfo, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parseTaskFields, type Task, type TaskFields } from '../Task';

/** Create a task. Audited. No lock: nothing else can touch a task that does not exist yet. */
export class CreateTask extends Command<Task> implements HasAuditInfo {
  /** Set by the handler once the task exists, so the audit record can name it. */
  createdId: string | undefined;

  constructor(readonly fields: TaskFields) {
    super();
  }

  auditInfo(): AuditInfo {
    // Every field is recorded. Leave out any that should not be kept in an audit trail.
    return { action: 'task.create', ...(this.createdId !== undefined ? { resourceId: this.createdId } : {}), details: { ...this.fields } };
  }

  /** The one place untyped input becomes a CreateTask. Every door uses it. */
  static parse(input: unknown): CreateTask {
    return new CreateTask(parseTaskFields(input));
  }
}

/** CreateTask as a plain function: `createTask(mediator)(fields, ctx)`. */
export const createTask =
  (mediator: MediatorPort) =>
  (fields: TaskFields, ctx: RequestContext): Promise<Task> =>
    mediator.send(new CreateTask(fields), ctx);
