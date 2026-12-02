// Written by the slice generator from the folders beside this file. Do not edit it by hand:
// after adding or removing a slice folder, run the generator's "sync tasks" command to rebuild it.
import type { MediatorPort } from '@garkpit/mediator';
import type { TasksDeps } from './deps';
import { CountOpenTasks, countOpenTasks } from './count-open-tasks/CountOpenTasks';
import { CountOpenTasksHandler } from './count-open-tasks/CountOpenTasksHandler';
import { CreateTask, createTask } from './create-task/CreateTask';
import { CreateTaskHandler } from './create-task/CreateTaskHandler';
import { DeleteTask, deleteTask } from './delete-task/DeleteTask';
import { DeleteTaskHandler } from './delete-task/DeleteTaskHandler';
import { GetTask, getTask } from './get-task/GetTask';
import { GetTaskHandler } from './get-task/GetTaskHandler';
import { ListTasks, listTasks } from './list-tasks/ListTasks';
import { ListTasksHandler } from './list-tasks/ListTasksHandler';
import { UpdateTask, updateTask } from './update-task/UpdateTask';
import { UpdateTaskHandler } from './update-task/UpdateTaskHandler';

/** Registers every tasks handler. Call it once, where the app builds its mediator. */
export function registerTasks(mediator: MediatorPort, deps: TasksDeps): void {
  mediator.register(CountOpenTasks, new CountOpenTasksHandler(deps));
  mediator.register(CreateTask, new CreateTaskHandler(deps));
  mediator.register(DeleteTask, new DeleteTaskHandler(deps));
  mediator.register(GetTask, new GetTaskHandler(deps));
  mediator.register(ListTasks, new ListTasksHandler(deps));
  mediator.register(UpdateTask, new UpdateTaskHandler(deps));
}

/** Every tasks request as a plain function, bound to one mediator. */
export function tasksFunctions(mediator: MediatorPort) {
  return {
    countOpenTasks: countOpenTasks(mediator),
    createTask: createTask(mediator),
    deleteTask: deleteTask(mediator),
    getTask: getTask(mediator),
    listTasks: listTasks(mediator),
    updateTask: updateTask(mediator)
  };
}

export { CountOpenTasks, CreateTask, DeleteTask, GetTask, ListTasks, UpdateTask };
