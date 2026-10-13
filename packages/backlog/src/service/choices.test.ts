import { describe, expect, it } from 'vitest';
import { normalizeChoice } from './choices';

describe('normalizeChoice', () => {
  it('turns former French entries into the English value', () => {
    expect(normalizeChoice('frequency', 'Hebdo')).toBe('Weekly');
    expect(normalizeChoice('frequency', ' récurrente ')).toBe('Recurring');
    expect(normalizeChoice('type', 'Technique')).toBe('Technical');
  });

  it('fixes the case of an English value', () => {
    expect(normalizeChoice('frequency', 'weekly')).toBe('Weekly');
    expect(normalizeChoice('type', 'RISK')).toBe('Risk');
  });

  it('keeps an unknown value and empties a blank one', () => {
    expect(normalizeChoice('frequency', 'Bi-weekly')).toBe('Bi-weekly');
    expect(normalizeChoice('type', '  ')).toBe('');
    expect(normalizeChoice('type', undefined)).toBe('');
  });
});
