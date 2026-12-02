# Example: what the slice generator writes

Everything under `features/` here was written by the [slice generator](../../docs/generating-slices.md),
and nothing in it has been edited since. It is kept in the repository so you can read exactly what you
would get, and so that it is type-checked and tested with everything else.

It was made by two commands, run from the repository's root:

```sh
bun run slice crud task --fields title:string,done:boolean,priority:number --root examples/tasks/features
bun run slice query tasks CountOpenTasks --root examples/tasks/features
```

The first wrote the data shape, the store, and five complete slices with passing tests. The second
added one Query with nothing in it yet (`count-open-tasks/`): its handler throws until someone writes
it and its test is marked to do, which is what a new slice looks like before you fill it in.

```sh
bun test examples/tasks       # 10 tests pass, 1 is marked to do
bun run slice:examples        # write the example again after changing a template
```

`bun run check` fails if these files are not what the generator writes today.

For a small app written by hand on the same pattern, with HTTP, command-line, chat and MCP doors, see
[`examples/notes`](../notes/README.md).
