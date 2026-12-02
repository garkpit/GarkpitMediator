// The two ways a run can fail that the caller can do something about.

/** The request itself was wrong: a bad name, an unknown field type. The message says how to put it right. */
export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'UsageError';
  }
}

/** Files already exist with different contents, so nothing was written. */
export class ConflictError extends Error {
  constructor(readonly paths: readonly string[]) {
    super(`${paths.length === 1 ? 'A file already exists' : `${paths.length} files already exist`} with different contents, so nothing was written: ${paths.join(', ')}. Run with --dry-run to see the plan, or with --force to replace ${paths.length === 1 ? 'it' : 'them'}.`);
    this.name = 'ConflictError';
  }
}
