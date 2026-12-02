// The five usual operations on one kind of thing: create, get, list, update, delete. Each is a slice
// of its own; the data shape, the store they share and a test helper sit beside them in the area
// folder. Pure: a spec in, files out, the same every time.
import type { Names } from '../naming';
import type { NewFile } from '../plan';
import { areaNames, type AreaSlice } from './areaIndex';

export type FieldType = 'string' | 'number' | 'boolean';

export interface Field {
  name: string;
  type: FieldType;
}

export interface CrudSpec {
  /** The thing, singular: `task`. */
  entity: Names;
  /** The same, plural: `tasks`. */
  plural: Names;
  /** The area folder. By default the plural. */
  area: string;
  fields: readonly Field[];
}

const READER: Record<FieldType, string> = { string: 'asString', number: 'asNumber', boolean: 'asBoolean' };
const sample = (field: Field): string => (field.type === 'string' ? `'Sample ${field.name}'` : field.type === 'number' ? '1' : 'true');
const changed = (field: Field): string => (field.type === 'string' ? `'Changed ${field.name}'` : field.type === 'number' ? '2' : 'false');

/** The five slices of a pack, as the area index needs them. */
export function crudSlices(spec: CrudSpec): AreaSlice[] {
  const { entity, plural } = spec;
  return [
    { folder: `create-${entity.kebab}`, request: `Create${entity.pascal}` },
    { folder: `delete-${entity.kebab}`, request: `Delete${entity.pascal}` },
    { folder: `get-${entity.kebab}`, request: `Get${entity.pascal}` },
    { folder: `list-${plural.kebab}`, request: `List${plural.pascal}` },
    { folder: `update-${entity.kebab}`, request: `Update${entity.pascal}` }
  ];
}

export function crudFiles(root: string, spec: CrudSpec): NewFile[] {
  const E = spec.entity.pascal;
  const k = spec.entity.kebab;
  const P = spec.plural.pascal;
  const A = areaNames(spec.area).pascal;
  const words = k.replace(/-/g, ' ');
  const pluralWords = spec.plural.kebab.replace(/-/g, ' ');
  const a = /^[aeiou]/.test(words) ? 'an' : 'a';
  const dir = `${root}/${spec.area}`;
  const types = new Set(spec.fields.map((field) => field.type));
  const first = spec.fields[0]!;
  const fieldList = spec.fields.map((field) => field.name).join(', ');

  const shape = `// The ${words} data shape, and the one place untyped input becomes ${words} data.

export interface ${E} {
  id: string;
${spec.fields.map((field) => `  ${field.name}: ${field.type};`).join('\n')}
}

/** What a caller supplies. The store adds the id. */
export type ${E}Fields = Omit<${E}, 'id'>;

export class ${E}NotFoundError extends Error {
  constructor(readonly id: string) {
    super(\`There is no ${words} with the id \${id}.\`);
    this.name = '${E}NotFoundError';
  }
}

export class ${E}ValidationError extends Error {
  constructor(message: string, readonly field: string) {
    super(message);
    this.name = '${E}ValidationError';
  }
}

const read = (input: unknown, field: string): unknown =>
  typeof input === 'object' && input !== null ? (input as Record<string, unknown>)[field] : undefined;

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new ${E}ValidationError(\`"\${field}" must be a non-empty string.\`, field);
  return value.trim();
}
${types.has('number') ? `
function asNumber(value: unknown, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new ${E}ValidationError(\`"\${field}" must be a number.\`, field);
  return value;
}
` : ''}${types.has('boolean') ? `
function asBoolean(value: unknown, field: string): boolean {
  if (typeof value !== 'boolean') throw new ${E}ValidationError(\`"\${field}" must be true or false.\`, field);
  return value;
}
` : ''}
/** Reads the id from untyped input. */
export function parse${E}Id(input: unknown): string {
  return asString(read(input, 'id'), 'id');
}

/** Reads every field from untyped input, or throws a ${E}ValidationError naming the first that is wrong. */
export function parse${E}Fields(input: unknown): ${E}Fields {
  return {
${spec.fields.map((field) => `    ${field.name}: ${READER[field.type]}(read(input, '${field.name}'), '${field.name}')`).join(',\n')}
  };
}

/** Reads only the fields that are present: the changes for an update. At least one is needed. */
export function parse${E}Changes(input: unknown): Partial<${E}Fields> {
  const changes: Partial<${E}Fields> = {};
${spec.fields.map((field) => `  if (read(input, '${field.name}') !== undefined) changes.${field.name} = ${READER[field.type]}(read(input, '${field.name}'), '${field.name}');`).join('\n')}
  if (Object.keys(changes).length === 0) throw new ${E}ValidationError('Give at least one field to change: ${fieldList}.', '${first.name}');
  return changes;
}
`;

  const store = `// Where ${pluralWords} are kept. ${E}Store is what the handlers depend on. InMemory${E}Store is a first
// version of it, good for tests and a first run: write one over your database that implements
// ${E}Store, and pass that to register${A} instead.
import type { ${E}, ${E}Fields } from './${E}';

export interface ${E}Store {
  insert(fields: ${E}Fields): Promise<${E}>;
  find(id: string): Promise<${E} | undefined>;
  all(): Promise<${E}[]>;
  update(id: string, changes: Partial<${E}Fields>): Promise<${E} | undefined>;
  /** True when there was one to remove. */
  remove(id: string): Promise<boolean>;
}

export class InMemory${E}Store implements ${E}Store {
  private readonly rows = new Map<string, ${E}>();
  private nextId = 1;

  async insert(fields: ${E}Fields): Promise<${E}> {
    const row: ${E} = { id: \`${k}-\${this.nextId++}\`, ...fields };
    this.rows.set(row.id, row);
    return row;
  }

  async find(id: string): Promise<${E} | undefined> {
    return this.rows.get(id);
  }

  async all(): Promise<${E}[]> {
    return [...this.rows.values()];
  }

  async update(id: string, changes: Partial<${E}Fields>): Promise<${E} | undefined> {
    const row = this.rows.get(id);
    if (!row) return undefined;
    const updated: ${E} = { ...row, ...changes };
    this.rows.set(id, updated);
    return updated;
  }

  async remove(id: string): Promise<boolean> {
    return this.rows.delete(id);
  }
}
`;

  const deps = `import type { ${E}Store } from './${E}Store';

/** What the ${spec.area} handlers need from outside. The app builds one and passes it to register${A}. */
export interface ${A}Deps {
  store: ${E}Store;
}
`;

  const testing = `// For the ${spec.area} tests: a real mediator with the lock and audit steps, over the in-memory store.
import { AuditBehavior, createMediator, MutexBehavior, type AuditEntry, type Mediator } from '@garkpit/mediator';
import type { ${E}Fields } from './${E}';
import { InMemory${E}Store } from './${E}Store';
import { register${A} } from './index';

/** Valid fields for one ${words}. */
export const SAMPLE_FIELDS: ${E}Fields = { ${spec.fields.map((field) => `${field.name}: ${sample(field)}`).join(', ')} };

/** A valid change to SAMPLE_FIELDS. */
export const CHANGED_FIELDS: Partial<${E}Fields> = { ${first.name}: ${changed(first)} };

export interface ${A}TestApp {
  mediator: Mediator;
  store: InMemory${E}Store;
  /** Every audit record written so far. */
  auditLog: AuditEntry[];
}

export function create${A}TestApp(): ${A}TestApp {
  const store = new InMemory${E}Store();
  const auditLog: AuditEntry[] = [];
  const mediator = createMediator({
    behaviors: [
      new MutexBehavior(),
      new AuditBehavior({
        appendEntry: async (entry) => {
          auditLog.push(entry);
        },
        mapError: (error) => ({ code: error instanceof Error ? error.name : 'INTERNAL' })
      })
    ]
  });
  register${A}(mediator, { store });
  return { mediator, store, auditLog };
}
`;

  const handlerHead = (request: string, result: string, extra = '') => `import type { Handler } from '@garkpit/mediator';
import type { ${A}Deps } from '../deps';
${extra}import type { ${request} } from './${request}';

export class ${request}Handler implements Handler<${request}, ${result}> {
  constructor(private readonly deps: ${A}Deps) {}
`;

  const testHead = (request: string, imports: string, fromEntity = '') => `import { expect, test } from 'bun:test';
${fromEntity ? `import { ${fromEntity} } from '../${E}';\n` : ''}import { ${imports} } from '../testing';
import { ${request} } from './${request}';
`;

  const create: NewFile[] = [
    {
      path: `${dir}/create-${k}/Create${E}.ts`,
      content: `import { Command, type AuditInfo, type HasAuditInfo, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parse${E}Fields, type ${E}, type ${E}Fields } from '../${E}';

/** Create ${a} ${words}. Audited. No lock: nothing else can touch ${a} ${words} that does not exist yet. */
export class Create${E} extends Command<${E}> implements HasAuditInfo {
  /** Set by the handler once the ${words} exists, so the audit record can name it. */
  createdId: string | undefined;

  constructor(readonly fields: ${E}Fields) {
    super();
  }

  auditInfo(): AuditInfo {
    // Every field is recorded. Leave out any that should not be kept in an audit trail.
    return { action: '${k}.create', ...(this.createdId !== undefined ? { resourceId: this.createdId } : {}), details: { ...this.fields } };
  }

  /** The one place untyped input becomes a Create${E}. Every door uses it. */
  static parse(input: unknown): Create${E} {
    return new Create${E}(parse${E}Fields(input));
  }
}

/** Create${E} as a plain function: \`create${E}(mediator)(fields, ctx)\`. */
export const create${E} =
  (mediator: MediatorPort) =>
  (fields: ${E}Fields, ctx: RequestContext): Promise<${E}> =>
    mediator.send(new Create${E}(fields), ctx);
`
    },
    {
      path: `${dir}/create-${k}/Create${E}Handler.ts`,
      content: `${handlerHead(`Create${E}`, E, `import type { ${E} } from '../${E}';\n`)}
  async handle(command: Create${E}): Promise<${E}> {
    const created = await this.deps.store.insert(command.fields);
    command.createdId = created.id;
    return created;
  }
}
`
    },
    {
      path: `${dir}/create-${k}/Create${E}.test.ts`,
      content: `${testHead(`Create${E}`, `create${A}TestApp, SAMPLE_FIELDS`, `${E}ValidationError`)}
test('Create${E} stores the ${words} and writes one audit record that names it', async () => {
  const app = create${A}TestApp();
  const created = await app.mediator.send(new Create${E}(SAMPLE_FIELDS), { actor: 'priya' });
  expect(created).toEqual({ id: '${k}-1', ...SAMPLE_FIELDS });
  expect(await app.store.find(created.id)).toEqual(created);
  expect(app.auditLog).toMatchObject([{ action: '${k}.create', actor: 'priya', outcome: 'ok', resourceId: '${k}-1' }]);
});

test('Create${E}.parse reads valid input and refuses input with a field missing', () => {
  expect(Create${E}.parse(SAMPLE_FIELDS).fields).toEqual(SAMPLE_FIELDS);
  expect(() => Create${E}.parse({})).toThrow(${E}ValidationError);
});
`
    }
  ];

  const get: NewFile[] = [
    {
      path: `${dir}/get-${k}/Get${E}.ts`,
      content: `import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parse${E}Id, type ${E} } from '../${E}';

/** Get one ${words} by its id. Fails with ${E}NotFoundError when there is none. */
export class Get${E} extends Query<${E}> {
  constructor(readonly id: string) {
    super();
  }

  /** The one place untyped input becomes a Get${E}. Every door uses it. */
  static parse(input: unknown): Get${E} {
    return new Get${E}(parse${E}Id(input));
  }
}

/** Get${E} as a plain function: \`get${E}(mediator)(id, ctx)\`. */
export const get${E} =
  (mediator: MediatorPort) =>
  (id: string, ctx: RequestContext): Promise<${E}> =>
    mediator.send(new Get${E}(id), ctx);
`
    },
    {
      path: `${dir}/get-${k}/Get${E}Handler.ts`,
      content: `${handlerHead(`Get${E}`, E, `import { ${E}NotFoundError, type ${E} } from '../${E}';\n`)}
  async handle(query: Get${E}): Promise<${E}> {
    const found = await this.deps.store.find(query.id);
    if (!found) throw new ${E}NotFoundError(query.id);
    return found;
  }
}
`
    },
    {
      path: `${dir}/get-${k}/Get${E}.test.ts`,
      content: `${testHead(`Get${E}`, `create${A}TestApp, SAMPLE_FIELDS`, `${E}NotFoundError`)}
test('Get${E} returns the ${words} with that id', async () => {
  const app = create${A}TestApp();
  const stored = await app.store.insert(SAMPLE_FIELDS);
  expect(await app.mediator.send(new Get${E}(stored.id), { actor: 'priya' })).toEqual(stored);
});

test('Get${E} fails with ${E}NotFoundError when there is no such ${words}', async () => {
  const app = create${A}TestApp();
  const error = await app.mediator.send(new Get${E}('missing'), { actor: 'priya' }).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(${E}NotFoundError);
});
`
    }
  ];

  const list: NewFile[] = [
    {
      path: `${dir}/list-${spec.plural.kebab}/List${P}.ts`,
      content: `import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import type { ${E} } from '../${E}';

/** List every ${words}. */
export class List${P} extends Query<${E}[]> {
  /** The one place untyped input becomes a List${P}. Every door uses it. */
  static parse(_input: unknown): List${P} {
    return new List${P}();
  }
}

/** List${P} as a plain function: \`list${P}(mediator)(ctx)\`. */
export const list${P} =
  (mediator: MediatorPort) =>
  (ctx: RequestContext): Promise<${E}[]> =>
    mediator.send(new List${P}(), ctx);
`
    },
    {
      path: `${dir}/list-${spec.plural.kebab}/List${P}Handler.ts`,
      content: `${handlerHead(`List${P}`, `${E}[]`, `import type { ${E} } from '../${E}';\n`)}
  async handle(_query: List${P}): Promise<${E}[]> {
    return this.deps.store.all();
  }
}
`
    },
    {
      path: `${dir}/list-${spec.plural.kebab}/List${P}.test.ts`,
      content: `${testHead(`List${P}`, `create${A}TestApp, SAMPLE_FIELDS`)}
test('List${P} returns every ${words}, and an empty list when there are none', async () => {
  const app = create${A}TestApp();
  expect(await app.mediator.send(new List${P}(), { actor: 'priya' })).toEqual([]);
  const one = await app.store.insert(SAMPLE_FIELDS);
  const two = await app.store.insert(SAMPLE_FIELDS);
  expect(await app.mediator.send(new List${P}(), { actor: 'priya' })).toEqual([one, two]);
});
`
    }
  ];

  const update: NewFile[] = [
    {
      path: `${dir}/update-${k}/Update${E}.ts`,
      content: `import { Command, type AuditInfo, type HasAuditInfo, type HasMutexKey, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parse${E}Changes, parse${E}Id, type ${E}, type ${E}Fields } from '../${E}';

/** Change some fields of one ${words}. Locked per ${words}, so two changes to the same one cannot interleave. Audited. */
export class Update${E} extends Command<${E}> implements HasMutexKey, HasAuditInfo {
  constructor(readonly id: string, readonly changes: Partial<${E}Fields>) {
    super();
  }

  mutexKey(): string {
    return \`${k}:\${this.id}\`;
  }

  auditInfo(): AuditInfo {
    // Every changed field is recorded. Leave out any that should not be kept in an audit trail.
    return { action: '${k}.update', resourceId: this.id, details: { ...this.changes } };
  }

  /** The one place untyped input becomes an Update${E}. Every door uses it. */
  static parse(input: unknown): Update${E} {
    return new Update${E}(parse${E}Id(input), parse${E}Changes(input));
  }
}

/** Update${E} as a plain function: \`update${E}(mediator)(id, changes, ctx)\`. */
export const update${E} =
  (mediator: MediatorPort) =>
  (id: string, changes: Partial<${E}Fields>, ctx: RequestContext): Promise<${E}> =>
    mediator.send(new Update${E}(id, changes), ctx);
`
    },
    {
      path: `${dir}/update-${k}/Update${E}Handler.ts`,
      content: `${handlerHead(`Update${E}`, E, `import { ${E}NotFoundError, type ${E} } from '../${E}';\n`)}
  async handle(command: Update${E}): Promise<${E}> {
    const updated = await this.deps.store.update(command.id, command.changes);
    if (!updated) throw new ${E}NotFoundError(command.id);
    return updated;
  }
}
`
    },
    {
      path: `${dir}/update-${k}/Update${E}.test.ts`,
      content: `${testHead(`Update${E}`, `CHANGED_FIELDS, create${A}TestApp, SAMPLE_FIELDS`, `${E}NotFoundError, ${E}ValidationError`)}
test('Update${E} changes the fields given, keeps the rest and audits the change', async () => {
  const app = create${A}TestApp();
  const { id } = await app.store.insert(SAMPLE_FIELDS);
  const updated = await app.mediator.send(new Update${E}(id, CHANGED_FIELDS), { actor: 'priya' });
  expect(updated).toEqual({ id, ...SAMPLE_FIELDS, ...CHANGED_FIELDS });
  expect(app.auditLog.at(-1)).toMatchObject({ action: '${k}.update', actor: 'priya', outcome: 'ok', resourceId: id });
});

test('Update${E} is locked per ${words}, and parse refuses a change with no fields', () => {
  expect(new Update${E}('${k}-1', CHANGED_FIELDS).mutexKey()).toBe('${k}:${k}-1');
  expect(() => Update${E}.parse({ id: '${k}-1' })).toThrow(${E}ValidationError);
});

test('Update${E} fails with ${E}NotFoundError when there is no such ${words}, and the audit record says it failed', async () => {
  const app = create${A}TestApp();
  const error = await app.mediator.send(new Update${E}('missing', CHANGED_FIELDS), { actor: 'priya' }).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(${E}NotFoundError);
  expect(app.auditLog.at(-1)).toMatchObject({ outcome: 'fail', error: { code: '${E}NotFoundError' } });
});
`
    }
  ];

  const remove: NewFile[] = [
    {
      path: `${dir}/delete-${k}/Delete${E}.ts`,
      content: `import { Command, type AuditInfo, type HasAuditInfo, type HasMutexKey, type MediatorPort, type RequestContext } from '@garkpit/mediator';
import { parse${E}Id } from '../${E}';

/** Delete one ${words}. Locked per ${words}, so it cannot run in the middle of a change to the same one. Audited. */
export class Delete${E} extends Command<void> implements HasMutexKey, HasAuditInfo {
  constructor(readonly id: string) {
    super();
  }

  mutexKey(): string {
    return \`${k}:\${this.id}\`;
  }

  auditInfo(): AuditInfo {
    return { action: '${k}.delete', resourceId: this.id, details: {} };
  }

  /** The one place untyped input becomes a Delete${E}. Every door uses it. */
  static parse(input: unknown): Delete${E} {
    return new Delete${E}(parse${E}Id(input));
  }
}

/** Delete${E} as a plain function: \`delete${E}(mediator)(id, ctx)\`. */
export const delete${E} =
  (mediator: MediatorPort) =>
  (id: string, ctx: RequestContext): Promise<void> =>
    mediator.send(new Delete${E}(id), ctx);
`
    },
    {
      path: `${dir}/delete-${k}/Delete${E}Handler.ts`,
      content: `${handlerHead(`Delete${E}`, 'void', `import { ${E}NotFoundError } from '../${E}';\n`)}
  async handle(command: Delete${E}): Promise<void> {
    if (!(await this.deps.store.remove(command.id))) throw new ${E}NotFoundError(command.id);
  }
}
`
    },
    {
      path: `${dir}/delete-${k}/Delete${E}.test.ts`,
      content: `${testHead(`Delete${E}`, `create${A}TestApp, SAMPLE_FIELDS`, `${E}NotFoundError`)}
test('Delete${E} removes the ${words} and audits the removal', async () => {
  const app = create${A}TestApp();
  const { id } = await app.store.insert(SAMPLE_FIELDS);
  await app.mediator.send(new Delete${E}(id), { actor: 'priya' });
  expect(await app.store.find(id)).toBeUndefined();
  expect(app.auditLog.at(-1)).toMatchObject({ action: '${k}.delete', actor: 'priya', outcome: 'ok', resourceId: id });
});

test('Delete${E} fails with ${E}NotFoundError when there is no such ${words}', async () => {
  const app = create${A}TestApp();
  const error = await app.mediator.send(new Delete${E}('missing'), { actor: 'priya' }).catch((e: unknown) => e);
  expect(error).toBeInstanceOf(${E}NotFoundError);
});
`
    }
  ];

  return [
    { path: `${dir}/${E}.ts`, content: shape },
    { path: `${dir}/${E}Store.ts`, content: store },
    { path: `${dir}/deps.ts`, content: deps },
    { path: `${dir}/testing.ts`, content: testing },
    ...create,
    ...get,
    ...list,
    ...update,
    ...remove
  ];
}
