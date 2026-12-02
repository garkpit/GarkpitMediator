// The task data shape, and the one place untyped input becomes task data.

export interface Task {
  id: string;
  title: string;
  done: boolean;
  priority: number;
}

/** What a caller supplies. The store adds the id. */
export type TaskFields = Omit<Task, 'id'>;

export class TaskNotFoundError extends Error {
  constructor(readonly id: string) {
    super(`There is no task with the id ${id}.`);
    this.name = 'TaskNotFoundError';
  }
}

export class TaskValidationError extends Error {
  constructor(message: string, readonly field: string) {
    super(message);
    this.name = 'TaskValidationError';
  }
}

const read = (input: unknown, field: string): unknown =>
  typeof input === 'object' && input !== null ? (input as Record<string, unknown>)[field] : undefined;

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new TaskValidationError(`"${field}" must be a non-empty string.`, field);
  return value.trim();
}

function asNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new TaskValidationError(`"${field}" must be a number.`, field);
  return value;
}

function asBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new TaskValidationError(`"${field}" must be true or false.`, field);
  return value;
}

/** Reads the id from untyped input. */
export function parseTaskId(input: unknown): string {
  return asString(read(input, 'id'), 'id');
}

/** Reads every field from untyped input, or throws a TaskValidationError naming the first that is wrong. */
export function parseTaskFields(input: unknown): TaskFields {
  return {
    title: asString(read(input, 'title'), 'title'),
    done: asBoolean(read(input, 'done'), 'done'),
    priority: asNumber(read(input, 'priority'), 'priority')
  };
}

/** Reads only the fields that are present: the changes for an update. At least one is needed. */
export function parseTaskChanges(input: unknown): Partial<TaskFields> {
  const changes: Partial<TaskFields> = {};
  if (read(input, 'title') !== undefined) changes.title = asString(read(input, 'title'), 'title');
  if (read(input, 'done') !== undefined) changes.done = asBoolean(read(input, 'done'), 'done');
  if (read(input, 'priority') !== undefined) changes.priority = asNumber(read(input, 'priority'), 'priority');
  if (Object.keys(changes).length === 0) throw new TaskValidationError('Give at least one field to change: title, done, priority.', 'title');
  return changes;
}
