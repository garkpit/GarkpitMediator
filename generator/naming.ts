// Names, worked out once: every spelling the templates need comes from the words of the name given.
// Pure functions: the same input always gives the same names.
import { UsageError } from './errors';

export interface Names {
  /** `InvoiceLine`: classes and types. */
  pascal: string;
  /** `invoiceLine`: functions. */
  camel: string;
  /** `invoice-line`: folders, lock keys and audit actions. */
  kebab: string;
}

/** Class names the generated code already uses or that TypeScript defines; a slice may not take one. */
const TAKEN = new Set(['Array', 'Boolean', 'Command', 'Date', 'Error', 'Function', 'Handler', 'Map', 'Number', 'Object', 'Omit', 'Partial', 'Promise', 'Query', 'Record', 'Request', 'Set', 'String', 'Symbol']);

/** Splits `InvoiceLine`, `invoiceLine`, `invoice-line` or `invoice_line` into `['invoice', 'line']`. */
export function toWords(name: string): string[] {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[\s_-]+/)
    .filter((word) => word !== '')
    .map((word) => word.toLowerCase());
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export function fromWords(words: readonly string[]): Names {
  const pascal = words.map(capital).join('');
  return { pascal, camel: pascal.charAt(0).toLowerCase() + pascal.slice(1), kebab: words.join('-') };
}

/** Reads a name given on the command line, or throws a UsageError that says what a name may be. */
export function toNames(name: string, what: string): Names {
  if (!/^[A-Za-z][A-Za-z0-9_-]*$/.test(name)) {
    throw new UsageError(`The ${what} "${name}" is not a usable name. Use letters, digits and hyphens, starting with a letter: invoice-line or InvoiceLine.`);
  }
  const names = fromWords(toWords(name));
  if (TAKEN.has(names.pascal)) throw new UsageError(`The ${what} "${name}" would make a class called ${names.pascal}, which is already taken. Pick a more specific name.`);
  return names;
}

/** The plural of the last word, by the three common English rules. Anything irregular is given with --plural. */
export function pluralWords(words: readonly string[]): string[] {
  const last = words[words.length - 1] ?? '';
  const plural = /[^aeiou]y$/.test(last) ? `${last.slice(0, -1)}ies` : /(s|x|z|ch|sh)$/.test(last) ? `${last}es` : `${last}s`;
  return [...words.slice(0, -1), plural];
}
