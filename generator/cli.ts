#!/usr/bin/env bun
// The file you run. It only connects the door to the process: real files, this terminal, an exit code.
import { createGenerator } from './app';
import { createCli } from './door';
import { diskFiles } from './files';

const colour = process.stdout.isTTY === true && process.env.NO_COLOR === undefined;
const result = await createCli(createGenerator({ files: diskFiles() }), { colour })(process.argv.slice(2));
process.stdout.write(result.stdout);
process.stderr.write(result.stderr);
process.exit(result.exitCode);
