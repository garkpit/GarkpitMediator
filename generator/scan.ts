// Works out an area's index from the slice folders on disk plus any about to be written. Reads only.
import type { Files } from './files';
import type { NewFile } from './plan';
import { areaIndexFile, areaNames, INDEX_MARKER, type AreaSlice } from './templates/areaIndex';

/** Every slice folder in the area: a folder holding `Name.ts` and `NameHandler.ts`. */
export function slicesOnDisk(files: Files, root: string, area: string): AreaSlice[] {
  const found: AreaSlice[] = [];
  for (const folder of files.folders(`${root}/${area}`)) {
    const names = files.files(`${root}/${area}/${folder}`);
    for (const name of names) {
      const request = /^([A-Z][A-Za-z0-9]*)Handler\.ts$/.exec(name)?.[1];
      if (request !== undefined && names.includes(`${request}.ts`)) found.push({ folder, request });
    }
  }
  return found;
}

export interface IndexPlan {
  /** The index file to write, or nothing when the area's index was written by hand. */
  files: NewFile[];
  notes: string[];
}

/** The index for the area once `adding` exists. An index written by hand is never replaced here: the lines to add are given as a note instead. */
export function indexWith(files: Files, root: string, area: string, adding: readonly AreaSlice[]): IndexPlan {
  const all = [...slicesOnDisk(files, root, area).filter((slice) => !adding.some((added) => added.request === slice.request)), ...adding];
  const path = `${root}/${area}/index.ts`;
  const current = files.read(path);
  if (current === undefined || current.startsWith(INDEX_MARKER)) return { files: [areaIndexFile(root, area, all)], notes: [] };
  const lines = adding.map((slice) => `mediator.register(${slice.request}, new ${slice.request}Handler(deps));`).join(' ');
  return {
    files: [],
    notes: [`${path} was written by hand, so it is left as it is. Register the new ${adding.length === 1 ? 'slice' : 'slices'} there yourself: ${lines} Or run "sync ${area} --force" to replace it with a generated one (every handler must then take one ${areaNames(area).pascal}Deps argument).`]
  };
}
