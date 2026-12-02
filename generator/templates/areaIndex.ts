// The index of one area: a registration line and a plain function per slice. It is worked out from
// the slice folders alone, so it can always be rebuilt and never needs editing by hand.
import { fromWords, toWords, type Names } from '../naming';
import type { NewFile } from '../plan';

/** The first line of every index this generator writes. An index without it was written by hand and is left alone. */
export const INDEX_MARKER = '// Written by the slice generator from the folders beside this file. Do not edit it by hand:';

export interface AreaSlice {
  /** The slice's folder, `create-task`. */
  folder: string;
  /** The request class, `CreateTask`. */
  request: string;
}

export const areaNames = (area: string): Names => fromWords(toWords(area));

export function areaIndexFile(root: string, area: string, slices: readonly AreaSlice[]): NewFile {
  const names = areaNames(area);
  const sorted = [...slices].sort((a, b) => (a.request < b.request ? -1 : a.request > b.request ? 1 : 0));
  const fn = (request: string) => request.charAt(0).toLowerCase() + request.slice(1);
  const lines = [
    INDEX_MARKER,
    `// after adding or removing a slice folder, run the generator's "sync ${area}" command to rebuild it.`,
    `import type { MediatorPort } from '@garkpit/mediator';`,
    `import type { ${names.pascal}Deps } from './deps';`,
    ...sorted.flatMap((slice) => [
      `import { ${slice.request}, ${fn(slice.request)} } from './${slice.folder}/${slice.request}';`,
      `import { ${slice.request}Handler } from './${slice.folder}/${slice.request}Handler';`
    ]),
    '',
    `/** Registers every ${area} handler. Call it once, where the app builds its mediator. */`,
    `export function register${names.pascal}(mediator: MediatorPort, deps: ${names.pascal}Deps): void {`,
    ...sorted.map((slice) => `  mediator.register(${slice.request}, new ${slice.request}Handler(deps));`),
    '}',
    '',
    `/** Every ${area} request as a plain function, bound to one mediator. */`,
    `export function ${names.camel}Functions(mediator: MediatorPort) {`,
    '  return {',
    sorted.map((slice) => `    ${fn(slice.request)}: ${fn(slice.request)}(mediator)`).join(',\n'),
    '  };',
    '}',
    '',
    `export { ${sorted.map((slice) => slice.request).join(', ')} };`,
    ''
  ];
  return { path: `${root}/${area}/index.ts`, content: lines.join('\n'), rebuiltFrom: INDEX_MARKER };
}
