import { describe, expect, it } from 'vitest';
import { canonicalProjectStatus } from './migrate-project-statuses.mjs';

describe('canonicalProjectStatus', () => {
  it.each([
    ['', 'in_progress'],
    ['active', 'in_progress'],
    ['In progress', 'in_progress'],
    ['en cours', 'in_progress'],
    ['inactive', 'paused'],
    ['Paused', 'paused'],
    ['en pause', 'paused'],
    ['done', 'completed'],
    ['deployed', 'completed'],
    ['terminé', 'completed'],
    ['cancelled', 'cancelled'],
    ['canceled', 'cancelled'],
    ['abandonné', 'cancelled']
  ])('maps %j to %s', (legacy, canonical) => {
    expect(canonicalProjectStatus(legacy)).toBe(canonical);
  });

  it('returns null for a value that requires a human decision', () => {
    expect(canonicalProjectStatus('almost finished')).toBeNull();
    expect(canonicalProjectStatus(false)).toBeNull();
    expect(canonicalProjectStatus(0)).toBeNull();
  });
});
