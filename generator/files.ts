// The only code in the generator that touches the disk. Handlers receive a Files and are tested with
// the in-memory one.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export interface Files {
  /** The file's text, or undefined when there is no such file. */
  read(path: string): string | undefined;
  /** Writes the file, creating its folders. */
  write(path: string, content: string): void;
  /** Names of the folders directly inside `dir`, sorted. Empty when `dir` does not exist. */
  folders(dir: string): string[];
  /** Names of the files directly inside `dir`, sorted. Empty when `dir` does not exist. */
  files(dir: string): string[];
}

/** Real files. Relative paths are read from `base`, by default the folder the command was run in. */
export function diskFiles(base: string = process.cwd()): Files {
  const at = (path: string) => resolve(base, path);
  const entries = (dir: string, folders: boolean) =>
    existsSync(at(dir))
      ? readdirSync(at(dir), { withFileTypes: true }).filter((entry) => entry.isDirectory() === folders).map((entry) => entry.name).sort()
      : [];
  return {
    read: (path) => (existsSync(at(path)) ? readFileSync(at(path), 'utf8') : undefined),
    write: (path, content) => {
      mkdirSync(dirname(at(path)), { recursive: true });
      writeFileSync(at(path), content);
    },
    folders: (dir) => entries(dir, true),
    files: (dir) => entries(dir, false)
  };
}

/** Files held in memory, for tests. `snapshot()` returns everything written so far. */
export function memoryFiles(initial: Record<string, string> = {}): Files & { snapshot(): Record<string, string> } {
  const store = new Map(Object.entries(initial));
  const children = (dir: string, folders: boolean) => {
    const prefix = `${dir.replace(/\/+$/, '')}/`;
    const names = new Set<string>();
    for (const path of store.keys()) {
      if (!path.startsWith(prefix)) continue;
      const [first, ...rest] = path.slice(prefix.length).split('/');
      if (first !== undefined && (rest.length > 0) === folders) names.add(first);
    }
    return [...names].sort();
  };
  return {
    read: (path) => store.get(path),
    write: (path, content) => void store.set(path, content),
    folders: (dir) => children(dir, true),
    files: (dir) => children(dir, false),
    snapshot: () => Object.fromEntries([...store.entries()].sort(([a], [b]) => a.localeCompare(b)))
  };
}
