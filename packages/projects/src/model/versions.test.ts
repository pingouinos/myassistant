import { describe, expect, it } from 'vitest';
import { VERSIONS_HEADERS, buildVersionRows, parseVersions } from './versions';

describe('versions figées : liens et ordre', () => {
  const version = { id: 'V1', name: 'Base', parentId: '', frozenAt: '2026-02-01T10:00:00', frozenBy: 'a@b.c', note: '' };

  it('relit les liens et l\'ordre écrits au figeage', () => {
    const rows = buildVersionRows(version, [
      { id: 'A', title: 'A', parentId: '', start: '2026-03-02', end: '2026-03-06', progress: 50, milestone: false, dependencies: [], order: 2 },
      { id: 'B', title: 'B', parentId: '', start: '2026-03-09', end: '2026-03-09', progress: 0, milestone: true, dependencies: ['A', 'C:SS+2'], order: 1.5 }
    ]);
    expect(rows[0].length).toBe(VERSIONS_HEADERS.length);
    const { versions, tasksByVersion } = parseVersions(rows);
    expect(versions[0].taskCount).toBe(2);
    expect(tasksByVersion.V1[1].dependencies).toEqual(['A', 'C:SS+2']);
    expect(tasksByVersion.V1[1].order).toBe(1.5);
    expect(tasksByVersion.V1[1].milestone).toBe(true);
  });

  it('lit une version figée avant le modèle v9 (colonnes vides) sans liens ni ordre', () => {
    const row = ['V1', 'Base', '', '2026-02-01T10:00:00', 'a@b.c', '', 'A', 'A', '', '2026-03-02', '2026-03-06', '0', '', '', ''];
    const { tasksByVersion } = parseVersions([row]);
    expect(tasksByVersion.V1[0].dependencies).toEqual([]);
    expect(tasksByVersion.V1[0].order).toBeNull();
  });
});
