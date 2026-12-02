import { expect, test } from 'bun:test';
import { UsageError } from './errors';
import { readFields } from './input';
import { fromWords, pluralWords, toNames, toWords } from './naming';

test('a name can be given in any of the usual spellings and comes out the same', () => {
  for (const spelling of ['invoice-line', 'InvoiceLine', 'invoiceLine', 'invoice_line']) {
    expect(toNames(spelling, 'thing')).toEqual({ pascal: 'InvoiceLine', camel: 'invoiceLine', kebab: 'invoice-line' });
  }
  expect(toWords('HTTPRequestLog')).toEqual(['http', 'request', 'log']);
});

test('the plural follows the three common rules, on the last word only', () => {
  const plural = (name: string) => fromWords(pluralWords(toWords(name))).kebab;
  expect(['task', 'category', 'box', 'day', 'invoice-line'].map(plural)).toEqual(['tasks', 'categories', 'boxes', 'days', 'invoice-lines']);
});

test('a name that cannot be a class, or would take a name already in use, is refused with a reason', () => {
  expect(() => toNames('2fast', 'thing')).toThrow(UsageError);
  expect(() => toNames('query', 'thing')).toThrow(/already taken/);
});

test('fields are read from name:type pairs, and each mistake says how to put it right', () => {
  expect(readFields(undefined)).toEqual([{ name: 'name', type: 'string' }]);
  expect(readFields('title:string, done:boolean,count:number,note')).toEqual([
    { name: 'title', type: 'string' },
    { name: 'done', type: 'boolean' },
    { name: 'count', type: 'number' },
    { name: 'note', type: 'string' }
  ]);
  expect(() => readFields('title:text')).toThrow(/The types are string, number, boolean/);
  expect(() => readFields('id:string')).toThrow(/already has an "id"/);
  expect(() => readFields('a:string,a:number')).toThrow(/listed twice/);
  expect(() => readFields('Due-On:string')).toThrow(UsageError);
});
