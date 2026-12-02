// Where tasks are kept. TaskStore is what the handlers depend on. InMemoryTaskStore is a first
// version of it, good for tests and a first run: write one over your database that implements
// TaskStore, and pass that to registerTasks instead.
import type { Task, TaskFields } from './Task';

export interface TaskStore {
  insert(fields: TaskFields): Promise<Task>;
  find(id: string): Promise<Task | undefined>;
  all(): Promise<Task[]>;
  update(id: string, changes: Partial<TaskFields>): Promise<Task | undefined>;
  /** True when there was one to remove. */
  remove(id: string): Promise<boolean>;
}

export class InMemoryTaskStore implements TaskStore {
  private readonly rows = new Map<string, Task>();
  private nextId = 1;

  async insert(fields: TaskFields): Promise<Task> {
    const row: Task = { id: `task-${this.nextId++}`, ...fields };
    this.rows.set(row.id, row);
    return row;
  }

  async find(id: string): Promise<Task | undefined> {
    return this.rows.get(id);
  }

  async all(): Promise<Task[]> {
    return [...this.rows.values()];
  }

  async update(id: string, changes: Partial<TaskFields>): Promise<Task | undefined> {
    const row = this.rows.get(id);
    if (!row) return undefined;
    const updated: Task = { ...row, ...changes };
    this.rows.set(id, updated);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    return this.rows.delete(id);
  }
}
