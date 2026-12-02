// For the tasks tests: a real mediator with the lock and audit steps, over the in-memory store.
import { AuditBehavior, createMediator, MutexBehavior, type AuditEntry, type Mediator } from '@garkpit/mediator';
import type { TaskFields } from './Task';
import { InMemoryTaskStore } from './TaskStore';
import { registerTasks } from './index';

/** Valid fields for one task. */
export const SAMPLE_FIELDS: TaskFields = { title: 'Sample title', done: true, priority: 1 };

/** A valid change to SAMPLE_FIELDS. */
export const CHANGED_FIELDS: Partial<TaskFields> = { title: 'Changed title' };

export interface TasksTestApp {
  mediator: Mediator;
  store: InMemoryTaskStore;
  /** Every audit record written so far. */
  auditLog: AuditEntry[];
}

export function createTasksTestApp(): TasksTestApp {
  const store = new InMemoryTaskStore();
  const auditLog: AuditEntry[] = [];
  const mediator = createMediator({
    behaviors: [
      new MutexBehavior(),
      new AuditBehavior({
        appendEntry: async (entry) => {
          auditLog.push(entry);
        },
        mapError: (error) => ({ code: error instanceof Error ? error.name : 'INTERNAL' })
      })
    ]
  });
  registerTasks(mediator, { store });
  return { mediator, store, auditLog };
}
