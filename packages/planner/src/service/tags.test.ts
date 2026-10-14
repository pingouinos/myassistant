import { describe, it, expect } from 'vitest';
import { planLabelRenames, renameTagsInCell } from './tags';

describe('planner tags follow Gmail label renames', () => {
  it('lists known labels whose name changed', () => {
    const known = { L1: 'Projet A', L2: 'Infra', L3: 'Old' };
    const labels = [{ id: 'L1', name: 'Projet Alpha' }, { id: 'L2', name: 'Infra' }, { id: 'L4', name: 'New' }];
    expect(planLabelRenames(known, labels)).toEqual([{ from: 'Projet A', to: 'Projet Alpha' }]);
    expect(planLabelRenames({}, labels)).toEqual([]);
  });

  it('renames tags in a cell, case-insensitively, without duplicates', () => {
    const renames = [{ from: 'Projet A', to: 'Projet Alpha' }];
    expect(renameTagsInCell('infra, projet a', renames)).toBe('infra,Projet Alpha');
    expect(renameTagsInCell('Projet A,Projet Alpha', renames)).toBe('Projet Alpha');
    expect(renameTagsInCell('infra', renames)).toBeNull();
    expect(renameTagsInCell('', renames)).toBeNull();
  });

  it('applies renames in one pass, so a swap works', () => {
    const renames = [{ from: 'A', to: 'B' }, { from: 'B', to: 'A' }];
    expect(renameTagsInCell('A,C,B', renames)).toBe('B,C,A');
  });
});
