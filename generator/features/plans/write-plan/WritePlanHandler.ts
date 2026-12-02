import type { Handler } from '@garkpit/mediator';
import { ConflictError } from '../../../errors';
import { statusOf } from '../../../plan';
import type { PlansDeps } from '../deps';
import type { WritePlan, WriteResult } from './WritePlan';

export class WritePlanHandler implements Handler<WritePlan, WriteResult> {
  constructor(private readonly deps: PlansDeps) {}

  async handle(command: WritePlan): Promise<WriteResult> {
    const { files } = this.deps;
    // Compare with the disk as it is now, not as it was when the plan was made.
    const now = command.plan.files.map((file) => ({ file, status: statusOf(file, files.read(file.path)) }));
    const conflicts = now.filter(({ status }) => status === 'differs');
    if (conflicts.length > 0 && !command.force) throw new ConflictError(conflicts.map(({ file }) => file.path));

    const result: WriteResult = { written: [], unchanged: [] };
    for (const { file, status } of now) {
      if (status === 'same') result.unchanged.push(file.path);
      else {
        files.write(file.path, file.content);
        result.written.push(file.path);
      }
    }
    return result;
  }
}
