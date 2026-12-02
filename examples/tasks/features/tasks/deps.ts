import type { TaskStore } from './TaskStore';

/** What the tasks handlers need from outside. The app builds one and passes it to registerTasks. */
export interface TasksDeps {
  store: TaskStore;
}
