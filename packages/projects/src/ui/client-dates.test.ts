import { describe, expect, it } from 'vitest';
import { clientSource } from './client-source';

// Numéro de semaine ISO du calendrier des dates, extrait de la source du client.
function isoWeek(iso: string): number {
  const m = clientSource().match(/function isoWeek\(iso\) \{[\s\S]*?\n\}/);
  if (!m) throw new Error('isoWeek() introuvable dans le client');
  return new Function('iso', m[0] + '; return isoWeek(iso);')(iso);
}

describe('isoWeek', () => {
  it('follows ISO 8601 (week 1 holds the first Thursday)', () => {
    expect(isoWeek('2026-11-09')).toBe(46);
    expect(isoWeek('2026-01-01')).toBe(1);
    expect(isoWeek('2027-01-01')).toBe(53); // vendredi : dernière semaine de 2026
    expect(isoWeek('2026-12-28')).toBe(53);
    expect(isoWeek('2024-12-30')).toBe(1); // lundi de la semaine 1 de 2025
    expect(isoWeek('2021-01-03')).toBe(53);
  });
});
