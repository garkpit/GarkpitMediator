import type { Handler } from '@garkpit/mediator';
import type { TasksDeps } from '../deps';
import type { CountOpenTasks } from './CountOpenTasks';

export class CountOpenTasksHandler implements Handler<CountOpenTasks, unknown> {
  constructor(protected readonly deps: TasksDeps) {}

  async handle(_query: CountOpenTasks): Promise<unknown> {
    throw new Error('CountOpenTasks is not written yet.');
  }
}
