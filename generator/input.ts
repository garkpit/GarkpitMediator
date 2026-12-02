// Reading what a door hands over: untyped values in, checked values out, or a UsageError that says
// how to put it right. Pure.
import { UsageError } from './errors';
import type { Field, FieldType } from './templates/crud';

export const DEFAULT_ROOT = 'src/features';
const FIELD_TYPES: readonly FieldType[] = ['string', 'number', 'boolean'];

export const field = (input: unknown, name: string): unknown =>
  typeof input === 'object' && input !== null ? (input as Record<string, unknown>)[name] : undefined;

export function requiredText(input: unknown, name: string, what: string): string {
  const value = field(input, name);
  if (typeof value !== 'string' || value.trim() === '') throw new UsageError(`Give ${what}.`);
  return value.trim();
}

export function optionalText(input: unknown, name: string): string | undefined {
  const value = field(input, name);
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;
}

/** The folder the feature areas live in, with forward slashes and no trailing slash. */
export function readRoot(input: unknown): string {
  const root = (optionalText(input, 'root') ?? DEFAULT_ROOT).replace(/\\/g, '/').replace(/\/+$/, '');
  if (root === '') throw new UsageError('--root needs a folder, for example --root src/features.');
  return root;
}

/** An area is a folder name: lower-case words joined by hyphens. */
export function readArea(value: string): string {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(value)) {
    throw new UsageError(`The area "${value}" is not a usable folder name. Use lower-case words joined by hyphens: billing or stock-levels.`);
  }
  return value;
}

/** Reads `title:string,done:boolean`. With nothing given, a thing has one field, `name`. */
export function readFields(list: string | undefined): Field[] {
  if (list === undefined) return [{ name: 'name', type: 'string' }];
  const fields = list.split(',').map((part): Field => {
    const [name = '', type = 'string', ...extra] = part.trim().split(':');
    if (extra.length > 0 || !/^[a-z][A-Za-z0-9]*$/.test(name)) {
      throw new UsageError(`"${part.trim()}" is not a usable field. Write each field as name:type, with the name in camelCase: title:string,dueOn:string,done:boolean.`);
    }
    if (name === 'id') throw new UsageError('Every thing already has an "id" field, added by the store. Leave it out of --fields.');
    if (!FIELD_TYPES.includes(type as FieldType)) {
      throw new UsageError(`The field "${name}" has the type "${type}". The types are ${FIELD_TYPES.join(', ')}. For anything else, pick the nearest one and edit the generated data shape.`);
    }
    return { name, type: type as FieldType };
  });
  const repeated = fields.find((one, index) => fields.findIndex((other) => other.name === one.name) !== index);
  if (repeated) throw new UsageError(`The field "${repeated.name}" is listed twice in --fields.`);
  return fields;
}
