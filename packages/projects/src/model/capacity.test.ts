import { describe, expect, it } from 'vitest';
import { formatCapacity, mergeCapacity, parseCapacity, personKey } from './capacity';

describe('capacity', () => {
  it('keys a person by e-mail, else by name, in lower case', () => {
    expect(personKey({ name: 'Ana', email: 'Ana@X.com' })).toBe('ana@x.com');
    expect(personKey({ name: 'Prestataire ABC', email: '' })).toBe('prestataire abc');
  });

  it('reads only valid percentages and drops the 100 % default', () => {
    expect(parseCapacity('{"A@x.com": 50, "b": 100, "c": 150, "d": "x", "e": "30"}')).toEqual({ 'a@x.com': 50, e: 30 });
    expect(parseCapacity('')).toEqual({});
    expect(parseCapacity('not json')).toEqual({});
    expect(parseCapacity('[1,2]')).toEqual({});
  });

  it('merges changes, empty or 100 going back to the default', () => {
    expect(mergeCapacity({ a: 50, b: 20 }, { a: null, b: '100', c: 40, D: '0' })).toEqual({ c: 40, d: 0 });
    expect(() => mergeCapacity({}, { a: 120 })).toThrow(/entre 0 et 100/);
    expect(() => mergeCapacity({}, { a: 'abc' })).toThrow(/entre 0 et 100/);
  });

  it('writes nothing when everyone is at 100 %', () => {
    expect(formatCapacity({})).toBe('');
    expect(formatCapacity({ a: 50 })).toBe('{"a":50}');
  });
});
