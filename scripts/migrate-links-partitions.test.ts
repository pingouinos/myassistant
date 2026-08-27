import { describe, expect, it } from 'vitest';
// @ts-expect-error — script Node en JS pur, pas de types (même import que migrate-project-statuses.test.ts).
import { partitionFor, reorderRow } from './migrate-links-partitions.mjs';

describe('partitionFor', () => {
  it('routes the historical writer of the legacy sheet to LINKS_BACKLOG', () => {
    // Le seul écrivain de `LINKS` avant D-015 était le connecteur notes de
    // réunion de backlog (createActionFromConnector, 'backlog.sync').
    expect(partitionFor('backlog.sync')).toBe('LINKS_BACKLOG');
  });

  it.each([
    ['rag', 'LINKS_RAG'],
    ['rag.discovery', 'LINKS_RAG'],
    ['RAG.mail', 'LINKS_RAG'],
    ['planner', 'LINKS_PLANNER'],
    ['planner.scheduling', 'LINKS_PLANNER']
  ])('routes %j to %s', (createdBy, expected) => {
    expect(partitionFor(createdBy)).toBe(expected);
  });

  it.each([[''], [null], [undefined], ['saisie manuelle']])(
    'falls back to LINKS_BACKLOG for %j rather than dropping the row',
    createdBy => {
      // Un lien non routable doit atterrir quelque part : le perdre serait
      // pire qu'une partition discutable, l'union le lit de toute façon.
      expect(partitionFor(createdBy)).toBe('LINKS_BACKLOG');
    }
  );
});

describe('reorderRow', () => {
  const target = ['id', 'sourceId', 'targetId', 'relation', 'createdBy', 'createdAt', 'updatedAt', 'status'];

  it('remaps by header name, not by position', () => {
    // Le cas qui corromprait les données en silence : la feuille héritée
    // porte les mêmes colonnes dans un autre ordre.
    const sourceHeaders = ['relation', 'id', 'targetId', 'sourceId', 'status', 'createdBy', 'createdAt', 'updatedAt'];
    const row = ['derived_from', 'LNK-abc', 'THR-000042', 'ACT-000001', 'active', 'backlog.sync', 'd1', 'd2'];
    expect(reorderRow(row, sourceHeaders, target)).toEqual([
      'LNK-abc', 'ACT-000001', 'THR-000042', 'derived_from', 'backlog.sync', 'd1', 'd2', 'active'
    ]);
  });

  it('fills a column the legacy sheet does not have with an empty value', () => {
    const sourceHeaders = ['id', 'sourceId', 'targetId', 'relation'];
    const row = ['LNK-abc', 'ACT-000001', 'THR-000042', 'derived_from'];
    expect(reorderRow(row, sourceHeaders, target)).toEqual([
      'LNK-abc', 'ACT-000001', 'THR-000042', 'derived_from', '', '', '', ''
    ]);
  });

  it('fills a trailing cell the legacy row simply stops before', () => {
    // Sheets tronque les cellules vides de fin : une ligne peut être plus
    // courte que son en-tête, et `row[i]` vaut alors undefined.
    const sourceHeaders = [...target];
    const row = ['LNK-abc', 'ACT-000001', 'THR-000042', 'derived_from'];
    expect(reorderRow(row, sourceHeaders, target)).toEqual([
      'LNK-abc', 'ACT-000001', 'THR-000042', 'derived_from', '', '', '', ''
    ]);
  });
});
