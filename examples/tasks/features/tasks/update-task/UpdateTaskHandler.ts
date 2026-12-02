import type { Handler } from '@garkpit/mediator';
import type { TasksDeps } from '../deps';
import { TaskNotFoundError, type Task } from '../Task';
import type { UpdateTask } from './UpdateTask';

export class UpdateTaskHandler implements Handler<UpdateTask, Task> {
  constructor(private readonly deps: TasksDeps) {}

  async handle(command: UpdateTask): Promise<Task> {
    const updated = await this.deps.store.update(command.id, command.changes);
    if (!updated) throw new TaskNotFoundError(command.id);
    return updated;
  }
}
