import type { Handler } from '@garkpit/mediator';
import type { TasksDeps } from '../deps';
import { TaskNotFoundError, type Task } from '../Task';
import type { GetTask } from './GetTask';

export class GetTaskHandler implements Handler<GetTask, Task> {
  constructor(private readonly deps: TasksDeps) {}

  async handle(query: GetTask): Promise<Task> {
    const found = await this.deps.store.find(query.id);
    if (!found) throw new TaskNotFoundError(query.id);
    return found;
  }
}
