import type { Files } from '../../files';

/** What the plans handlers need from outside: somewhere to read and write files. */
export interface PlansDeps {
  files: Files;
}
