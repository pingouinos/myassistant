import { describe, expect, it } from 'vitest';
import { TaskEntity } from './task';
import { ALL_DAYS } from './calendar';
import { duplicateOf, importDate, importRows, kindTagName, parseImportText } from './import-list';

describe('parseImportText', () => {
  it('reads the skill format: owner, title, description, tag, due date and priority', () => {
    const [line] = parseImportText('[Claire Martin] Relancer le fournisseur réseau : obtenir la date #infra échéance:15/11/2026 P1');
    expect(line).toEqual({
      kind: 'action', title: 'Relancer le fournisseur réseau', description: 'obtenir la date', ownerNames: ['Claire Martin'],
      tags: ['infra'], due: '2026-11-15', priority: 'P1', guessed: false
    });
  });

  it('reads Gemini "Next steps" lines, bullets and checkboxes included, and drops the group as owner', () => {
    const lines = parseImportText([
      'Next steps',
      '☐ [Paul LEROY] Update the plan: include load test feedback',
      '- [ ] [The group] Book the rehearsal: before the end of the year',
      '[ ] Préparer la répétition : à caler',
      '[Ann Lee, Bob Ray] Share the deck: with the business'
    ].join('\n'));
    expect(lines.map(l => [l.title, l.description, l.ownerNames])).toEqual([
      ['Update the plan', 'include load test feedback', ['Paul LEROY']],
      ['Book the rehearsal', 'before the end of the year', []],
      ['Préparer la répétition', 'à caler', []],
      ['Share the deck', 'with the business', ['Ann Lee', 'Bob Ray']]
    ]);
  });

  it('reads written decisions, and guesses unformatted ones only from their words', () => {
    const lines = parseImportText([
      'Décision : Bascule le 20/11 : go validé par le comité #bascule',
      'D: Keep the old VPN',
      '[Ann] Send minutes',
      'Routing breakpoints: the team agreed to keep two sites.',
      'We talked about the budget for a while.'
    ].join('\n'));
    expect(lines.map(l => [l.kind, l.title, l.guessed])).toEqual([
      ['decision', 'Bascule le 20/11', false],
      ['decision', 'Keep the old VPN', false],
      ['action', 'Send minutes', false],
      ['decision', 'Routing breakpoints', true]
    ]);
    expect(lines[0].tags).toEqual(['bascule']);
    expect(lines[3].description).toBe('the team agreed to keep two sites.');
  });

  it('reads a plain list as one action per line when nothing follows the format', () => {
    const lines = parseImportText('Relancer Paul\n\nRéserver la salle : jeudi\nhttps://example.com/x');
    expect(lines.map(l => [l.kind, l.title, l.description])).toEqual([
      ['action', 'Relancer Paul', ''],
      ['action', 'Réserver la salle', 'jeudi'],
      ['action', 'https://example.com/x', '']
    ]);
  });

  it('ignores code fences and headings', () => {
    expect(parseImportText('```\n[Ann] Do it\n```\nÉtapes suivantes :')).toHaveLength(1);
  });
});

describe('risks and kind tags', () => {
  it('reads risk lines, with an optional owner', () => {
    const lines = parseImportText('Risque : [Ann] Retard des switchs : livraison incertaine #infra\nRisk: Budget cut');
    expect(lines.map(l => [l.kind, l.title, l.description, l.ownerNames])).toEqual([
      ['risk', 'Retard des switchs', 'livraison incertaine', ['Ann']],
      ['risk', 'Budget cut', '', []]
    ]);
  });

  it('reuses the project tag of the kind, or names the one to create', () => {
    expect(kindTagName('decision', ['Infra', 'decisions'])).toEqual({ name: 'decisions', exists: true });
    expect(kindTagName('risk', ['Risks'])).toEqual({ name: 'Risks', exists: true });
    expect(kindTagName('risk', ['Risque projet'])).toEqual({ name: 'RISK', exists: false });
  });
});

describe('importDate', () => {
  it('takes French and ISO dates only', () => {
    expect(importDate('5/1/2027')).toBe('2027-01-05');
    expect(importDate('2026-11-15')).toBe('2026-11-15');
    expect(importDate('31/13/2026')).toBe('');
    expect(importDate('next week')).toBe('');
  });
});

describe('duplicateOf', () => {
  it('finds the same title or one that starts like it, ignoring case and accents', () => {
    expect(duplicateOf('Garder l\'ancien VPN jusqu\'en janvier', ['Autre', 'Garder l\'ancien VPN'])).toBe('Garder l\'ancien VPN');
    expect(duplicateOf('relancer le fournisseur', ['Relancer le FOURNISSEUR'])).toBe('Relancer le FOURNISSEUR');
    expect(duplicateOf('Faire', ['Faire le point'])).toBe('');
  });
});

describe('importRows', () => {
  const decision = {
    id: 'TPL', parentId: '', title: 'Décision', description: 'Contexte :\nOptions :', state: 'Not started', priority: 'P2', owner: '', ownerPeople: null,
    tags: ['Décision'], inPlanning: false, start: '2026-01-05', end: '2026-01-06', due: '2026-01-06', progress: null, order: 0, dependencies: [],
    milestone: true, locked: '', type: '', frequency: '', recurrence: null, source: '', sourceId: '', sourceUrl: '', tasksAccount: '', links: '',
    customFields: { 'F-1': 'Ouverte' }, template: true, activeFields: ['F-1'], watchers: null, effort: null, assignments: null, createdBy: 'a', updatedBy: 'a', createdAt: '', updatedAt: '', status: 'active'
  } as TaskEntity;
  let n = 0;
  const opts = {
    parentId: 'P', order: 3, inPlanning: true, source: 'Comité du 03/11/2026', sourceUrl: 'https://docs.google.com/document/d/x',
    knownTags: ['Infra', 'Décision'], templates: { decision }, kindTags: { decision: 'Décision', risk: 'Risque' }, by: 'me@x', newId: () => 'N' + (++n), cal: ALL_DAYS
  };

  it('builds actions with owners, known tags only, due date, origin and order', () => {
    n = 0;
    const [row] = importRows([{
      kind: 'action', title: ' Relancer ', description: 'vite', owners: [{ name: 'Ann', email: 'ann@x' }], tags: ['infra', 'inconnu'], due: '15/11/2026', priority: 'P1'
    }], opts);
    expect(row).toMatchObject({
      id: 'N1', parentId: 'P', title: 'Relancer', description: 'vite', owner: 'Ann', ownerPeople: [{ name: 'Ann', email: 'ann@x' }],
      tags: ['Infra'], due: '2026-11-15', priority: 'P1', inPlanning: true, order: 3, template: false,
      source: 'Comité du 03/11/2026', sourceUrl: 'https://docs.google.com/document/d/x', state: 'Not started'
    });
  });

  it('builds decisions from the Décision template, without its dates', () => {
    n = 0;
    const rows = importRows([{ kind: 'action', title: 'A' }, { kind: 'decision', title: 'Go', description: 'validé', tags: ['Infra'] }], opts);
    expect(rows[1]).toMatchObject({
      parentId: 'P', title: 'Go', description: 'validé\n\nContexte :\nOptions :', tags: ['Décision', 'Infra'], customFields: { 'F-1': 'Ouverte' },
      activeFields: ['F-1'], inPlanning: false, start: '', end: '', due: '', milestone: false, order: 4, template: false, source: 'Comité du 03/11/2026'
    });
    expect(rows[1].id).not.toBe('TPL');
  });

  it('makes plain cards for decisions when the project has no Décision template', () => {
    const [row, risk] = importRows([{ kind: 'decision', title: 'Go' }, { kind: 'risk', title: 'Retard', tags: ['infra'] }], { ...opts, templates: {} });
    expect(row).toMatchObject({ title: 'Go', tags: ['Décision'], priority: 'P2', inPlanning: true });
    expect(risk).toMatchObject({ title: 'Retard', tags: ['Risque', 'Infra'] });
  });

  it('refuses a line without title', () => {
    expect(() => importRows([{ kind: 'action', title: ' ' }], opts)).toThrow();
  });
});
