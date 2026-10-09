import { describe, expect, it } from 'vitest';
import { deserializeValue, serializeValue, mergePartitionRows, partitionSheetName, MODULE_WRITERS, Entity, checkSheetHeaders } from './index';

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

describe('partitionSheetName', () => {
  it('suffixes the logical name with the writer, uppercased', () => {
    expect(partitionSheetName('LINKS', 'backlog')).toBe('LINKS_BACKLOG');
    expect(partitionSheetName('ENTITY_LABELS', 'rag')).toBe('ENTITY_LABELS_RAG');
  });

  it('covers the three Apps Script projects, and only those', () => {
    expect([...MODULE_WRITERS]).toEqual(['rag', 'backlog', 'planner']);
  });
});

describe('mergePartitionRows', () => {
  const row = (id: string, extra: Partial<Entity> = {}): Entity =>
    ({ id, createdAt: '', updatedAt: '', status: 'active', ...extra });

  it('unions the partitions', () => {
    const merged = mergePartitionRows([[row('LNK-a')], [row('LNK-b')], [row('LNK-c')]]);
    expect(merged.map(r => r.id)).toEqual(['LNK-a', 'LNK-b', 'LNK-c']);
  });

  it('dedupes the same derived id written in two partitions', () => {
    // Deux modules peuvent relier les deux mêmes entités : l'ID étant
    // dérivé du triplet (D-003), c'est une seule arête, pas deux.
    const merged = mergePartitionRows([[row('LNK-a')], [row('LNK-a')]]);
    expect(merged).toHaveLength(1);
  });

  it('lets the first group win, so a partition overrides the legacy sheet', () => {
    const merged = mergePartitionRows([
      [row('LNK-a', { createdAt: 'partition' })],
      [row('LNK-a', { createdAt: 'legacy' })]
    ]);
    expect(merged[0].createdAt).toBe('partition');
  });

  it('lets a soft-deleted partition row mask its still-active legacy twin', () => {
    // Le cas qui casse silencieusement si le filtrage des `deleted` a lieu
    // avant la déduplication : l'arête retirée réapparaîtrait depuis la
    // feuille héritée et `unlink` semblerait sans effet.
    const merged = mergePartitionRows([
      [row('LNK-a', { status: 'deleted' })],
      [row('LNK-a', { status: 'active' })]
    ]);
    expect(merged).toEqual([]);
  });

  it('drops deleted rows that exist nowhere else', () => {
    const merged = mergePartitionRows([[row('LNK-a', { status: 'deleted' }), row('LNK-b')]]);
    expect(merged.map(r => r.id)).toEqual(['LNK-b']);
  });

  it('keeps rows whose status is absent (legacy sheets predate the column)', () => {
    const merged = mergePartitionRows([[{ id: 'LNK-a', createdAt: '', updatedAt: '' }]]);
    expect(merged.map(r => r.id)).toEqual(['LNK-a']);
  });
});

describe('checkSheetHeaders', () => {
  it('reports a missing tab', () => {
    expect(checkSheetHeaders('ACTIONS', ['id'], null)).toEqual({ sheet: 'ACTIONS', status: 'missing', missingColumns: [], rows: 0 });
  });

  it('lists expected headers absent from row 1, ignoring extra columns and spacing', () => {
    expect(checkSheetHeaders('RAID', ['id', 'type', 'owner'], [' id ', 'extra', 'type'], 4))
      .toEqual({ sheet: 'RAID', status: 'columns', missingColumns: ['owner'], rows: 4 });
  });

  it('is ok when every expected header is present', () => {
    expect(checkSheetHeaders('LOGS', ['a', 'b'], ['b', 'a'], 2).status).toBe('ok');
  });

  it('accepts aliases (case-insensitive) and autoCreate columns as present', () => {
    const expected = [{ column: 'id', autoCreate: true }, { column: 'description', aliases: ['Action'] }, { column: 'dueDate', aliases: ['Due Date'] }];
    expect(checkSheetHeaders('ACTIONS', expected, ['action', 'Due Date']).status).toBe('ok');
    expect(checkSheetHeaders('ACTIONS', expected, ['Due Date']).missingColumns).toEqual(['description']);
  });
});
