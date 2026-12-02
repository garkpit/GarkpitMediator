import type { Handler } from '@garkpit/mediator';
import type { TasksDeps } from '../deps';
import type { Task } from '../Task';
import type { ListTasks } from './ListTasks';

export class ListTasksHandler implements Handler<ListTasks, Task[]> {
  constructor(private readonly deps: TasksDeps) {}

  async handle(_query: ListTasks): Promise<Task[]> {
    return this.deps.store.all();
  }
}
