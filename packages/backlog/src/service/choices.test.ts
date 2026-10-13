import { describe, expect, it } from 'vitest';
import { normalizeChoice } from './choices';

describe('normalizeChoice', () => {
  it('turns former French entries into the English value', () => {
    expect(normalizeChoice('frequency', 'Hebdo')).toBe('Weekly');
    expect(normalizeChoice('frequency', ' récurrente ')).toBe('Recurring');
    expect(normalizeChoice('type', 'Réunion')).toBe('Meeting');
  });

  it('fixes the case of an English value', () => {
    expect(normalizeChoice('frequency', 'weekly')).toBe('Weekly');
    expect(normalizeChoice('type', 'EMAIL')).toBe('Email');
  });

  it('cleans a list of types: spacing, case, duplicates', () => {
    expect(normalizeChoice('type', 'Email, Presentation , meeting')).toBe('Email, Presentation, Meeting');
    expect(normalizeChoice('type', 'Meeting, Email, meeting,')).toBe('Meeting, Email');
    expect(normalizeChoice('type', 'Email, Workshop')).toBe('Email, Workshop');
  });

  it('keeps an unknown value and empties a blank one', () => {
    expect(normalizeChoice('frequency', 'Bi-weekly')).toBe('Bi-weekly');
    expect(normalizeChoice('type', '  ')).toBe('');
    expect(normalizeChoice('type', undefined)).toBe('');
  });
});
