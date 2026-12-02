import type { Handler } from '@garkpit/mediator';
import type { TasksDeps } from '../deps';
import { TaskNotFoundError } from '../Task';
import type { DeleteTask } from './DeleteTask';

export class DeleteTaskHandler implements Handler<DeleteTask, void> {
  constructor(private readonly deps: TasksDeps) {}

  async handle(command: DeleteTask): Promise<void> {
    if (!(await this.deps.store.remove(command.id))) throw new TaskNotFoundError(command.id);
  }
}
