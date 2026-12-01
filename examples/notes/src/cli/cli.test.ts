import { expect, test } from 'bun:test';
import { createApp } from '../app';
import { createCli } from './cli';

test('the command-line door sends the same Commands and Queries, and marks its audit rows', async () => {
  const app = createApp();
  const note = createCli(app);

  expect(await note(['add', 'Shopping', '--body', 'Oat milk'], 'priya')).toEqual({ exitCode: 0, stdout: 'n1  Shopping\n', stderr: '' });
  expect((await note(['rename', 'n1', 'Groceries'], 'priya')).stdout).toBe('n1  Groceries\n');
  expect((await note(['show', 'n1'], 'priya')).stdout).toBe('n1  Groceries\n');

  const listed = await note(['list', '--json'], 'priya');
  expect(JSON.parse(listed.stdout)).toMatchObject([{ id: 'n1', title: 'Groceries', body: 'Oat milk' }]);

  expect(app.auditLog.map((row) => [row.action, row.actor, row.details.via])).toEqual([
    ['note.create', 'priya', 'command-line'],
    ['note.rename', 'priya', 'command-line']
  ]);
});

test('an empty list says so in words and is an empty array as JSON', async () => {
  const note = createCli(createApp());
  expect((await note(['list'], 'priya')).stdout).toBe('No notes yet.\n');
  expect((await note(['list', '--json'], 'priya')).stdout).toBe('[]\n');
});

test('exit code 1 when the request fails, 2 when the command line is wrong', async () => {
  const note = createCli(createApp());

  expect(await note(['show', 'n404'], 'priya')).toEqual({ exitCode: 1, stdout: '', stderr: 'Note n404 does not exist.\n' });

  const asJson = await note(['show', 'n404', '--json'], 'priya');
  expect(asJson.exitCode).toBe(1);
  expect(JSON.parse(asJson.stderr)).toEqual({ ok: false, error: { code: 'NOT_FOUND', message: 'Note n404 does not exist.' } });

  const noTitle = await note(['add'], 'priya');
  expect(noTitle.exitCode).toBe(2);
  expect(noTitle.stderr).toContain('"title"');

  const unknown = await note(['delete', 'n1'], 'priya');
  expect(unknown.exitCode).toBe(2);
  expect(unknown.stderr).toContain('Commands: add, list, show, rename.');
});
