import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { UsageError } from '../../../errors';
import { optionalText, readArea, readFields, readRoot, requiredText } from '../../../input';
import { fromWords, pluralWords, toNames, toWords } from '../../../naming';
import type { Plan } from '../../../plan';
import type { CrudSpec } from '../../../templates/crud';

/** Plan the five usual operations on one kind of thing: create, get, list, update, delete. Reads only. */
export class PlanCrudPack extends Query<Plan> {
  constructor(readonly root: string, readonly spec: CrudSpec) {
    super();
  }

  /** The one place untyped input becomes a PlanCrudPack. Every door uses it. */
  static parse(input: unknown): PlanCrudPack {
    const given = requiredText(input, 'entity', 'the name of the thing, singular, for example: crud task');
    const entity = toNames(given, 'thing');
    const pluralGiven = optionalText(input, 'plural');
    const plural = pluralGiven !== undefined ? toNames(pluralGiven, 'plural') : fromWords(pluralWords(toWords(given)));
    if (plural.pascal === entity.pascal) {
      throw new UsageError(`The plural of "${entity.kebab}" cannot be the same word, or the list and get operations would share a name. Give another with --plural.`);
    }
    const area = readArea(optionalText(input, 'area') ?? plural.kebab);
    return new PlanCrudPack(readRoot(input), { entity, plural, area, fields: readFields(optionalText(input, 'fields')) });
  }
}

/** PlanCrudPack as a plain function: `planCrudPack(mediator)(root, spec, ctx)`. */
export const planCrudPack =
  (mediator: MediatorPort) =>
  (root: string, spec: CrudSpec, ctx: RequestContext): Promise<Plan> =>
    mediator.send(new PlanCrudPack(root, spec), ctx);
