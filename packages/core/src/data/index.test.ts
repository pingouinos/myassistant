import { describe, expect, it } from 'vitest';
import { deserializeValue, schemaColumns, serializeValue } from './index';

describe('serializeValue', () => {
  it('joins a stringArray with ", "', () => {
    expect(serializeValue(['a', 'b', 'c'], 'stringArray')).toBe('a, b, c');
  });

  it('JSON-stringifies "json" values', () => {
    expect(serializeValue({ a: 1 }, 'json')).toBe('{"a":1}');
  });

  it('coerces "boolean" to an actual boolean', () => {
    expect(serializeValue('anything truthy', 'boolean')).toBe(true);
    expect(serializeValue(0, 'boolean')).toBe(false);
  });

  it('coerces "number" to an actual number', () => {
    expect(serializeValue('42', 'number')).toBe(42);
  });

  it('stringifies "string"/"date" values as-is', () => {
    expect(serializeValue('2026-01-01', 'date')).toBe('2026-01-01');
    expect(serializeValue(42, 'string')).toBe('42');
  });

  it('serializes null/undefined to an empty string regardless of type', () => {
    expect(serializeValue(null, 'string')).toBe('');
    expect(serializeValue(undefined, 'number')).toBe('');
  });
});

describe('deserializeValue', () => {
  it('splits a stringArray on commas, trimming and dropping empties', () => {
    expect(deserializeValue('a, b ,, c', 'stringArray')).toEqual(['a', 'b', 'c']);
    expect(deserializeValue('', 'stringArray')).toEqual([]);
  });

  it('parses "json" values, returning null on invalid JSON rather than throwing', () => {
    expect(deserializeValue('{"a":1}', 'json')).toEqual({ a: 1 });
    expect(deserializeValue('not json', 'json')).toBeNull();
    expect(deserializeValue('', 'json')).toBeNull();
  });

  it('reads "boolean" from the literal boolean or the string "true" (case-insensitive)', () => {
    expect(deserializeValue(true, 'boolean')).toBe(true);
    expect(deserializeValue('TRUE', 'boolean')).toBe(true);
    expect(deserializeValue('false', 'boolean')).toBe(false);
    expect(deserializeValue('', 'boolean')).toBe(false);
  });

  it('reads "number", returning null for empty/missing rather than 0', () => {
    expect(deserializeValue('42', 'number')).toBe(42);
    expect(deserializeValue('', 'number')).toBeNull();
    expect(deserializeValue(null, 'number')).toBeNull();
  });

  it('reads "string"/"date" as a plain string, empty string for null/undefined', () => {
    expect(deserializeValue(42, 'string')).toBe('42');
    expect(deserializeValue(null, 'date')).toBe('');
    expect(deserializeValue(undefined, 'string')).toBe('');
  });
});

describe('schemaColumns', () => {
  it('extracts the column header for each field, in declaration order', () => {
    const schema = {
      id: { column: 'id', type: 'string' },
      title: { column: 'title', type: 'string' },
      active: { column: 'active', type: 'boolean' }
    };
    expect(schemaColumns(schema)).toEqual(['id', 'title', 'active']);
  });

  it('returns an empty array for an empty schema', () => {
    expect(schemaColumns({})).toEqual([]);
  });
});
