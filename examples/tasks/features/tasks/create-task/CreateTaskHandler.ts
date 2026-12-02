import type { Handler } from '@garkpit/mediator';
import type { TasksDeps } from '../deps';
import type { Task } from '../Task';
import type { CreateTask } from './CreateTask';

export class CreateTaskHandler implements Handler<CreateTask, Task> {
  constructor(private readonly deps: TasksDeps) {}

  async handle(command: CreateTask): Promise<Task> {
    const created = await this.deps.store.insert(command.fields);
    command.createdId = created.id;
    return created;
  }
}
