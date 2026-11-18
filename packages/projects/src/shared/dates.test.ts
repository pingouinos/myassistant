import { describe, expect, it } from 'vitest';
import { normalizeDueDate } from './dates';

describe('normalizeDueDate', () => {
  it('reads the day a Sheet date cell shows, whatever the timezone', () => {
    expect(normalizeDueDate('Tue Oct 27 2026 00:00:00 GMT+0100 (heure normale d’Europe centrale)')).toBe('2026-10-27');
    expect(normalizeDueDate('Fri Aug 28 2026 00:00:00 GMT+0200 (heure d’été d’Europe centrale)')).toBe('2026-08-28');
  });

  it('accepts ISO and French day-first entries', () => {
    expect(normalizeDueDate('2026-08-15')).toBe('2026-08-15');
    expect(normalizeDueDate('2026-08-15T00:00:00.000Z')).toBe('2026-08-15');
    expect(normalizeDueDate('5/9/2026')).toBe('2026-09-05');
  });

  it('keeps blank and unreadable values as they are', () => {
    expect(normalizeDueDate('')).toBe('');
    expect(normalizeDueDate(null)).toBe('');
    expect(normalizeDueDate('fin du mois')).toBe('fin du mois');
    expect(normalizeDueDate('31/02/2026')).toBe('31/02/2026');
  });
});
