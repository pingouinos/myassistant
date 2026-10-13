import { describe, expect, it } from 'vitest';
import { planProjectRefresh, resolveProjectRef, userLabels } from './projects';

const LABELS = [
  { id: 'Label_1', name: 'PLM/Migration' },
  { id: 'Label_2', name: 'PLM/Capital' }
];

describe('userLabels', () => {
  it('keeps only the labels the user created, not Gmail system labels', () => {
    expect(userLabels([
      { id: 'INBOX', name: 'INBOX', type: 'system' },
      { id: 'Label_1', name: 'PLM/Migration', type: 'user' }
    ])).toEqual([{ id: 'Label_1', name: 'PLM/Migration' }]);
  });

  it('sorts without caring about case and drops duplicates and blanks', () => {
    const names = userLabels([
      { id: 'a', name: 'zeta', type: 'user' },
      { id: 'b', name: 'Alpha', type: 'user' },
      { id: 'c', name: 'Alpha', type: 'user' },
      { id: 'd', name: '  ', type: 'user' }
    ]).map(l => l.name);
    expect(names).toEqual(['Alpha', 'zeta']);
  });
});

describe('planProjectRefresh', () => {
  it('follows a label renamed in Gmail', () => {
    const patches = planProjectRefresh([{ id: 'ACT-1', name: 'PLM/Migr', labelId: 'Label_1' }], LABELS);
    expect(patches).toEqual([{ id: 'ACT-1', name: 'PLM/Migration', labelId: 'Label_1' }]);
  });

  it('remembers the label id of a row typed in the sheet with an exact label name', () => {
    const patches = planProjectRefresh([{ id: 'ACT-1', name: 'PLM/Capital', labelId: '' }], LABELS);
    expect(patches).toEqual([{ id: 'ACT-1', name: 'PLM/Capital', labelId: 'Label_2' }]);
  });

  it('leaves rows that are already in sync, outside Gmail, or whose label was deleted', () => {
    const patches = planProjectRefresh([
      { id: 'ACT-1', name: 'PLM/Migration', labelId: 'Label_1' },
      { id: 'ACT-2', name: 'Ancien projet', labelId: '' },
      { id: 'ACT-3', name: 'Supprimé', labelId: 'Label_9' },
      { id: 'ACT-4', name: '', labelId: '' }
    ], LABELS);
    expect(patches).toEqual([]);
  });
});

describe('resolveProjectRef', () => {
  it('accepts a Gmail label and records its id', () => {
    expect(resolveProjectRef('PLM/Capital', null, LABELS)).toEqual({ name: 'PLM/Capital', labelId: 'Label_2' });
  });

  it('accepts an empty project', () => {
    expect(resolveProjectRef('  ', null, LABELS)).toEqual({ name: '', labelId: '' });
  });

  it('refuses a name that is not a Gmail label', () => {
    expect(() => resolveProjectRef('Nouveau', null, LABELS)).toThrow(/label/);
  });

  it('keeps an unchanged historical value so an old action can still be saved', () => {
    const current = { name: 'Ancien projet', labelId: '' };
    expect(resolveProjectRef('Ancien projet', current, LABELS)).toEqual(current);
  });
});
