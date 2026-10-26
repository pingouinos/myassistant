import { describe, expect, it } from 'vitest';
import { FieldDef, fieldRow, mergeValues, moveField, normalizeFieldValue, parseFields, upsertField, valueChanges } from './fields';

let seq = 0;
const newId = () => 'F-' + (++seq);

const supplier: FieldDef = { id: 'F-s', name: 'Fournisseur', type: 'select', options: ['Acme', 'Globex'], onCard: true };
const cost: FieldDef = { id: 'F-c', name: 'Coût', type: 'number', options: [], onCard: false };
const signed: FieldDef = { id: 'F-d', name: 'Signé le', type: 'date', options: [], onCard: false };
const ok: FieldDef = { id: 'F-k', name: 'Validé', type: 'checkbox', options: [], onCard: false };
const note: FieldDef = { id: 'F-n', name: 'Note', type: 'text', options: [], onCard: false };
const all = [supplier, cost, signed, ok, note];

describe('custom field definitions', () => {
  it('round-trips through the Fields tab and skips unusable rows', () => {
    const rows = all.map(fieldRow);
    rows.push(['', 'Sans ID', 'text', '', false], ['F-x', 'Inconnu', 'formula', '', false]);
    expect(parseFields(rows)).toEqual(all);
    expect(fieldRow(supplier)).toEqual(['F-s', 'Fournisseur', 'select', 'Acme, Globex', true]);
  });

  it('creates a field, refuses duplicates, empty lists and type changes', () => {
    const next = upsertField([], { name: 'Lot', type: 'select', options: 'A, B, a' }, newId);
    expect(next).toEqual([{ id: 'F-1', name: 'Lot', type: 'select', options: ['A', 'B'], onCard: false }]);
    expect(() => upsertField(next, { name: 'lot', type: 'text' }, newId)).toThrow(/existe déjà/);
    expect(() => upsertField([], { name: 'Vide', type: 'select', options: '' }, newId)).toThrow(/au moins une valeur/);
    expect(() => upsertField([], { name: 'X', type: 'formula' }, newId)).toThrow(/Type/);
    expect(() => upsertField(next, { id: 'F-1', name: 'Lot', type: 'text' }, newId)).toThrow(/type/);
  });

  it('renames and edits a field in place, keeping its type and id', () => {
    const next = upsertField(all, { id: 'F-s', name: 'Supplier', options: ['Acme', 'Initech'] }, newId);
    expect(next[0]).toEqual({ id: 'F-s', name: 'Supplier', type: 'select', options: ['Acme', 'Initech'], onCard: true });
    expect(next.length).toBe(all.length);
  });

  it('moves a field one step, staying within bounds', () => {
    expect(moveField(all, 'F-c', -1).map(f => f.id)).toEqual(['F-c', 'F-s', 'F-d', 'F-k', 'F-n']);
    expect(moveField(all, 'F-s', -1)).toBe(all);
  });
});

describe('custom field values', () => {
  it('normalizes each type and rejects impossible values', () => {
    expect(normalizeFieldValue(cost, '1 200,5')).toBe(1200.5);
    expect(() => normalizeFieldValue(cost, 'beaucoup')).toThrow(/nombre/);
    expect(normalizeFieldValue(signed, '2026-11-03')).toBe('2026-11-03');
    expect(normalizeFieldValue(supplier, 'acme')).toBe('Acme');
    expect(() => normalizeFieldValue(supplier, 'Umbrella')).toThrow(/valeur/);
    expect(normalizeFieldValue(ok, true)).toBe(true);
    expect(normalizeFieldValue(ok, false)).toBeNull();
    expect(normalizeFieldValue(note, '  ')).toBeNull();
  });

  it('merges input into existing values, clearing empties and ignoring unknown fields', () => {
    const before = { 'F-s': 'Acme', 'F-c': 10, 'F-old': 'gardé' };
    const after = mergeValues(all, before, { 'F-s': '', 'F-c': '12', 'F-k': true, 'F-zzz': 'x' });
    expect(after).toEqual({ 'F-c': 12, 'F-k': true, 'F-old': 'gardé' });
  });

  it('keeps an unchanged value that has since left the list', () => {
    const shrunk = [{ ...supplier, options: ['Globex'] }];
    expect(mergeValues(shrunk, { 'F-s': 'Acme' }, { 'F-s': 'Acme' })).toEqual({ 'F-s': 'Acme' });
    expect(() => mergeValues(shrunk, { 'F-s': 'Acme' }, { 'F-s': 'Initech' })).toThrow();
  });

  it('logs changes under the field name', () => {
    expect(valueChanges(all, { 'F-s': 'Acme' }, { 'F-s': 'Globex', 'F-k': true })).toEqual([
      { field: 'cf:Fournisseur', before: 'Acme', after: 'Globex' },
      { field: 'cf:Validé', before: '', after: 'oui' }
    ]);
  });
});
