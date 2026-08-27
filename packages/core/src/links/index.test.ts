/**
 * Le graphe lui-même (LinkGraph) passe par SheetRepository, donc par
 * SpreadsheetApp : il n'est pas testable hors GAS et n'est pas couvert ici.
 * Ce qui l'est, c'est le vocabulaire des relations — la partie que la spec
 * fige (§4.5) et qui, si elle dérive, casse silencieusement la traçabilité
 * des décisions plutôt que de faire échouer quoi que ce soit.
 */
import { describe, expect, it } from 'vitest';
import { RELATIONS, linksSheetName, linksReadOrder, linksPartitionSheets, LINKS_SCHEMA, LEGACY_LINKS_SHEET_NAME } from './index';
import { Ids } from '../ids';

describe('RELATIONS', () => {
  it('matches the eleven relations of ARCHITECTURE.md §4.5, in spec order', () => {
    expect([...RELATIONS]).toEqual([
      'derived_from',
      'confirmed_by',
      'supports',
      'contradicts',
      'supersedes',
      'implements',
      'addresses',
      'blocks',
      'documents',
      'replaces',
      'mentions'
    ]);
  });

  it('carries the four probative relations a decision needs to cite its evidence (§7)', () => {
    // Sans elles, une décision ne peut être que "liée" à sa source, pas
    // "proposée dans ce fil puis confirmée en réunion".
    expect(RELATIONS).toContain('derived_from');
    expect(RELATIONS).toContain('confirmed_by');
    expect(RELATIONS).toContain('supports');
    expect(RELATIONS).toContain('contradicts');
  });

  it('carries supersedes, without which a replaced decision loses its history (D-014)', () => {
    expect(RELATIONS).toContain('supersedes');
  });

  it('gives every relation its own edge identity for the same pair of entities', () => {
    // La garantie qui permet d'ajouter des relations sans risque : deux
    // arêtes de relations différentes entre les deux mêmes entités ne
    // peuvent pas se confondre, l'ID étant dérivé du triplet (D-003).
    const ids = RELATIONS.map(relation => Ids.linkId('DEC-000001', relation, 'CRV-0123456789ab'));
    expect(new Set(ids).size).toBe(RELATIONS.length);
  });
});

describe('partitioning (D-015)', () => {
  it('gives each Apps Script project its own physical sheet', () => {
    expect(linksSheetName('rag')).toBe('LINKS_RAG');
    expect(linksSheetName('backlog')).toBe('LINKS_BACKLOG');
    expect(linksSheetName('planner')).toBe('LINKS_PLANNER');
  });

  it('reads partitions before the legacy sheet, which mergePartitionRows turns into precedence', () => {
    // L'ordre n'est pas cosmétique : c'est lui qui fait qu'une arête
    // migrée dans une partition l'emporte sur sa copie encore présente
    // dans la feuille `LINKS` d'avant D-015.
    expect(linksReadOrder()).toEqual(['LINKS_RAG', 'LINKS_BACKLOG', 'LINKS_PLANNER', 'LINKS']);
    expect(linksReadOrder()[linksReadOrder().length - 1]).toBe(LEGACY_LINKS_SHEET_NAME);
  });

  it('lays out the three partitions for the installer, all on the same schema', () => {
    const sheets = linksPartitionSheets();
    expect(sheets.map(([name]) => name)).toEqual(['LINKS_RAG', 'LINKS_BACKLOG', 'LINKS_PLANNER']);
    sheets.forEach(([, schema]) => expect(schema).toBe(LINKS_SCHEMA));
  });
});
