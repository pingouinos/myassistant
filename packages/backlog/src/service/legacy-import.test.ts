import { describe, expect, it } from 'vitest';
import { columnIndexes, legacyRowToAction, filterAlreadyImported, normalizeHeader, legacyMarker } from './legacy-import';
import { matchCode } from './index';

const HEADERS = ['Project', 'Tags', 'Task ID', 'Action', 'Frequency', 'Nature', 'Owner/\nInvolved Persons', 'Status', 'Post date', 'Due Date', 'Priority', 'CW', 'File', 'Action Type', 'Notes'];

describe('normalizeHeader', () => {
  it('ignores case, spaces, line breaks and punctuation', () => {
    expect(normalizeHeader('Owner/\nInvolved Persons')).toBe('ownerinvolvedpersons');
  });
});

describe('legacyRowToAction', () => {
  const indexes = columnIndexes(HEADERS);

  it('maps the original backlog columns and keeps the extras in comments', () => {
    const row = ['PROP', 'PLM', 'T-12', 'Relancer le fournisseur', 'Weekly', 'Suivi', 'Alice, Bob', 'In progress', '01/09/2026', '15/10/2026', 'High', '42', 'https://drive/x', 'Follow-up', 'Voir CR'];
    expect(legacyRowToAction(row, indexes)).toEqual({
      legacyId: 'T-12',
      project: 'PROP',
      description: 'Relancer le fournisseur',
      owner: 'Alice, Bob',
      dueDate: '15/10/2026',
      status: 'In progress',
      priority: 'High',
      frequency: 'Weekly',
      type: 'Follow-up',
      comments: `Voir CR\nTags : PLM · Nature : Suivi · Créée le : 01/09/2026 · CW : 42 · Fichier : https://drive/x\n${legacyMarker('T-12')}`
    });
  });

  it('falls back to Nature for the type and skips rows without an action', () => {
    const row = new Array(HEADERS.length).fill('');
    expect(legacyRowToAction(row, indexes)).toBeNull();
    row[3] = 'Préparer le COPIL';
    row[5] = 'Réunion';
    expect(legacyRowToAction(row, indexes)?.type).toBe('Réunion');
  });

  it('does not confuse "Action" with "Action Type"', () => {
    expect(indexes.description).toBe(3);
    expect(indexes.actionType).toBe(13);
  });
});

describe('filterAlreadyImported', () => {
  const identity = (raw: string) => raw;
  const base = { project: 'P', owner: '', dueDate: '', status: '', priority: '', frequency: '', type: '', comments: '' };

  it('skips a row whose legacy ID was already imported, and dedups ID-less rows on (project, description)', () => {
    const existing = [
      { comments: `notes\n${legacyMarker('T-1')}`, projectCode: 'P', description: 'A' },
      { comments: '', projectCode: 'P', description: 'Sans id' }
    ];
    const candidates = [
      { ...base, legacyId: 'T-1', description: 'A modifiée' },
      { ...base, legacyId: 'T-2', description: 'B' },
      { ...base, legacyId: '', description: 'sans ID' },
      { ...base, legacyId: '', description: 'Nouvelle' }
    ];
    expect(filterAlreadyImported(candidates, existing, identity).map(c => c.description)).toEqual(['B', 'Nouvelle']);
  });
});

describe('matchCode', () => {
  const entries = [{ code: 'MIG', label: 'Migration' }];
  it('résout par code ou libellé, sans tenir compte de la casse', () => {
    expect(matchCode('mig', entries)).toBe('MIG');
    expect(matchCode(' migration ', entries)).toBe('MIG');
  });
  it('garde la valeur brute si rien ne correspond, y compris avec une table vide', () => {
    expect(matchCode('In progress', [])).toBe('In progress');
    expect(matchCode('', entries)).toBe('');
  });
});
