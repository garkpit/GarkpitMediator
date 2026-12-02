import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { UsageError } from '../../../errors';
import { field, readArea, readRoot, requiredText } from '../../../input';
import { toNames } from '../../../naming';
import type { Plan } from '../../../plan';
import type { SliceSpec } from '../../../templates/slice';

/** Plan one new slice with nothing in it yet: a Command or a Query, its handler and a test to write. Reads only. */
export class PlanSlice extends Query<Plan> {
  constructor(readonly root: string, readonly spec: SliceSpec) {
    super();
  }

  /** The one place untyped input becomes a PlanSlice. Every door uses it. */
  static parse(input: unknown): PlanSlice {
    const kind = field(input, 'kind');
    if (kind !== 'command' && kind !== 'query') throw new UsageError('A slice is either a command (it changes something) or a query (it reads something).');
    const area = readArea(requiredText(input, 'area', `the area and the name, for example: ${kind} billing ${kind === 'command' ? 'MarkInvoicePaid' : 'GetInvoice'}`));
    const name = toNames(requiredText(input, 'name', `a name for the ${kind} after the area, for example: ${kind} ${area} ${kind === 'command' ? 'MarkInvoicePaid' : 'GetInvoice'}`), kind);
    return new PlanSlice(readRoot(input), { kind, area, name });
  }
}

/** PlanSlice as a plain function: `planSlice(mediator)(root, spec, ctx)`. */
export const planSlice =
  (mediator: MediatorPort) =>
  (root: string, spec: SliceSpec, ctx: RequestContext): Promise<Plan> =>
    mediator.send(new PlanSlice(root, spec), ctx);
