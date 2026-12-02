// One slice with nothing in it yet: the request, its handler and a test to write. Pure: names in, files out.
import type { Names } from '../naming';
import type { NewFile } from '../plan';
import { areaNames } from './areaIndex';

export interface SliceSpec {
  kind: 'command' | 'query';
  /** The area folder, `billing`. */
  area: string;
  name: Names;
}

/** The dependencies file of an area that has none yet. */
export function emptyDepsFile(root: string, area: string): NewFile {
  const names = areaNames(area);
  return {
    path: `${root}/${area}/deps.ts`,
    content: `/** What the ${area} handlers need from outside: a store, a clock, another service. Add a field when a handler needs one. */
export interface ${names.pascal}Deps {}
`
  };
}

export function sliceFiles(root: string, spec: SliceSpec): NewFile[] {
  const { pascal, camel, kebab } = spec.name;
  const area = areaNames(spec.area);
  const folder = `${root}/${spec.area}/${kebab}`;
  const isCommand = spec.kind === 'command';
  const result = isCommand ? 'void' : 'unknown';

  const request = isCommand
    ? `import { Command, type AuditInfo, type HasAuditInfo, type MediatorPort, type RequestContext } from '@garkpit/mediator';

/** TODO: say in one line what ${pascal} changes. */
export class ${pascal} extends Command<${result}> implements HasAuditInfo {
  // Add what the command needs as constructor parameters, and read them in parse() below.
  // To stop two of these running at once on the same thing, add a mutexKey() method.

  auditInfo(): AuditInfo {
    return { action: '${spec.area}.${kebab}', details: {} };
  }

  /** The one place untyped input becomes a ${pascal}. Every door uses it. */
  static parse(_input: unknown): ${pascal} {
    return new ${pascal}();
  }
}
`
    : `import { Query, type MediatorPort, type RequestContext } from '@garkpit/mediator';

/** TODO: say in one line what ${pascal} reads. */
export class ${pascal} extends Query<${result}> {
  // Add what the query needs as constructor parameters, and read them in parse() below.
  // Replace \`unknown\` above, in the handler and in the function below with the type it returns.

  /** The one place untyped input becomes a ${pascal}. Every door uses it. */
  static parse(_input: unknown): ${pascal} {
    return new ${pascal}();
  }
}
`;

  const wrapper = `
/** ${pascal} as a plain function: \`${camel}(mediator)(ctx)\`. */
export const ${camel} =
  (mediator: MediatorPort) =>
  (ctx: RequestContext): Promise<${result}> =>
    mediator.send(new ${pascal}(), ctx);
`;

  const handler = `import type { Handler } from '@garkpit/mediator';
import type { ${area.pascal}Deps } from '../deps';
import type { ${pascal} } from './${pascal}';

export class ${pascal}Handler implements Handler<${pascal}, ${result}> {
  constructor(protected readonly deps: ${area.pascal}Deps) {}

  async handle(_${spec.kind}: ${pascal}): Promise<${result}> {
    throw new Error('${pascal} is not written yet.');
  }
}
`;

  const test = `import { test } from 'bun:test';

test.todo('${pascal} does what its one-line description says');
`;

  return [
    { path: `${folder}/${pascal}.ts`, content: request + wrapper },
    { path: `${folder}/${pascal}Handler.ts`, content: handler },
    { path: `${folder}/${pascal}.test.ts`, content: test }
  ];
}
