// A plan is the list of files a request would write, each compared with what is on disk now.
// Planning only reads. Writing a plan is a separate Command.
import type { Files } from './files';

export interface NewFile {
  /** Where the file goes, from the folder the command was run in. Always with forward slashes. */
  path: string;
  content: string;
  /**
   * Set on a file the generator rebuilds whenever its area changes (the index). When the file on
   * disk starts with this line, the generator wrote it, and replacing it is expected.
   */
  rebuiltFrom?: string;
}

/**
 * `new`: no such file yet. `same`: already there, identical. `update`: a file the generator wrote
 * before and now rebuilds. `differs`: there with other contents, and not ours to replace.
 */
export type FileStatus = 'new' | 'same' | 'update' | 'differs';

/** How a wanted file compares with what is on disk now. */
export function statusOf(file: NewFile, current: string | undefined): FileStatus {
  if (current === undefined) return 'new';
  if (current === file.content) return 'same';
  return file.rebuiltFrom !== undefined && current.startsWith(file.rebuiltFrom) ? 'update' : 'differs';
}

export interface PlannedFile extends NewFile {
  status: FileStatus;
}

export interface Plan {
  files: PlannedFile[];
  /** Things the person has to do by hand, in plain words. */
  notes: string[];
}

/** Compares the wanted files with the disk. Files are listed in path order, so a plan reads the same every time. */
export function toPlan(files: Files, wanted: readonly NewFile[], notes: readonly string[] = []): Plan {
  const planned = wanted.map((file): PlannedFile => ({ ...file, status: statusOf(file, files.read(file.path)) }));
  return { files: planned.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0)), notes: [...notes] };
}
