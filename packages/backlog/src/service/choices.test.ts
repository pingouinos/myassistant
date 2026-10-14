import { describe, expect, it } from 'vitest';
import { normalizeChoice } from './choices';

describe('normalizeChoice', () => {
  it('turns former French entries into the English value', () => {
    expect(normalizeChoice('frequency', 'Hebdo')).toBe('Weekly');
    expect(normalizeChoice('type', 'Réunion')).toBe('Meeting');
  });

  it('drops the former Recurring frequency, which has no rhythm', () => {
    expect(normalizeChoice('frequency', 'Recurring')).toBe('');
    expect(normalizeChoice('frequency', ' récurrente ')).toBe('');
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

describe('normalizeChoice priority', () => {
  it('maps High/Medium/Low and their French spellings onto P1/P2/P3', () => {
    expect(normalizeChoice('priority', 'High')).toBe('P1');
    expect(normalizeChoice('priority', 'Moyenne')).toBe('P2');
    expect(normalizeChoice('priority', 'basse')).toBe('P3');
  });

  it('keeps P0–P3 as they are, whatever the case', () => {
    expect(normalizeChoice('priority', 'p0')).toBe('P0');
    expect(normalizeChoice('priority', 'P3')).toBe('P3');
  });

  it('maps critical/urgent onto P0', () => {
    expect(normalizeChoice('priority', 'Critique')).toBe('P0');
  });
});

describe('normalizeChoice type without the source', () => {
  it('drops "Google Tasks", which says where the action came from, not what to do', () => {
    expect(normalizeChoice('type', 'Google Tasks')).toBe('');
    expect(normalizeChoice('type', 'Email, Google Tasks')).toBe('Email');
  });
});
