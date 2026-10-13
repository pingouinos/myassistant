import { describe, expect, it } from 'vitest';
import { gmailErrorHint, planLabelsRefresh, planProjectRefresh, resolveLabelRefs, resolveProjectRef, userLabels } from './projects';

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

describe('userLabels colors', () => {
  it('keeps the colors chosen in Gmail, and none for an uncolored label', () => {
    expect(userLabels([
      { id: 'a', name: 'Rouge', type: 'user', color: { backgroundColor: '#fb4c2f', textColor: '#ffffff' } },
      { id: 'b', name: 'Sans', type: 'user' }
    ])).toEqual([
      { id: 'a', name: 'Rouge', backgroundColor: '#fb4c2f', textColor: '#ffffff' },
      { id: 'b', name: 'Sans' }
    ]);
  });
});

describe('gmailErrorHint', () => {
  it('tells to recopy the manifest when the Gmail service is not enabled', () => {
    expect(gmailErrorHint('ReferenceError: Gmail is not defined')).toMatch(/appsscript\.json/);
  });

  it('keeps the raw message for anything unexpected', () => {
    expect(gmailErrorHint('boom')).toContain('boom');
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

describe('planLabelsRefresh', () => {
  it('follows renamed labels and learns missing ids, keeping the rest in place', () => {
    const patches = planLabelsRefresh([
      { id: 'ACT-1', names: ['PLM/Migr', 'Hors Gmail', 'PLM/Capital'], ids: ['Label_1', '', ''] },
      { id: 'ACT-2', names: ['PLM/Migration'], ids: ['Label_1'] }
    ], LABELS);
    expect(patches).toEqual([
      { id: 'ACT-1', names: ['PLM/Migration', 'Hors Gmail', 'PLM/Capital'], ids: ['Label_1', '', 'Label_2'] }
    ]);
  });
});

describe('resolveLabelRefs', () => {
  it('records each Gmail label with its id, without duplicates or blanks', () => {
    expect(resolveLabelRefs(['PLM/Capital', '', 'PLM/Migration', 'PLM/Capital'], null, LABELS))
      .toEqual({ names: ['PLM/Capital', 'PLM/Migration'], ids: ['Label_2', 'Label_1'] });
  });

  it('keeps a historical label already on the action but refuses a new unknown one', () => {
    const current = { names: ['Ancien'], ids: [''] };
    expect(resolveLabelRefs(['Ancien'], current, LABELS)).toEqual(current);
    expect(() => resolveLabelRefs(['Nouveau'], current, LABELS)).toThrow(/label/);
  });
});
