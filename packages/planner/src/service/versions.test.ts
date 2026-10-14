import { describe, it, expect } from 'vitest';
import { VERSION_HEADERS, buildVersionRows, computeDrift, daysBetween, nextVersionId, parseVersions } from './versions';
import type { Task } from '../scheduling';

function task(id: string, start: string, end: string, name = 'T' + id): Task {
  return { id, name, start, end, progress: 0, dependencies: [], resource: '', color: '', parent: '', locked: false, conflict: false, tags: [], extra: {} };
}

const V1 = { id: 'V1', name: 'Lancement', parentId: '', frozenAt: '2026-10-01T09:00:00', frozenBy: 'seb@example.com', note: '' };

describe('versions', () => {
  it('numbers versions after the highest one', () => {
    expect(nextVersionId([])).toBe('V1');
    expect(nextVersionId(['V1', 'V7', 'X3'])).toBe('V8');
  });

  it('counts calendar days', () => {
    expect(daysBetween('2026-10-01', '2026-10-15')).toBe(14);
    expect(daysBetween('2026-10-15', '2026-10-01')).toBe(-14);
    expect(daysBetween('', '2026-10-01')).toBe(0);
  });

  it('round-trips a frozen version through the sheet rows', () => {
    const rows = buildVersionRows(V1, [task('1', '2026-10-01', '2026-10-10'), task('2', '2026-10-11', '2026-10-20')]);
    const { versions, tasksByVersion } = parseVersions([VERSION_HEADERS, ...rows]);
    expect(versions).toEqual([{ ...V1, taskCount: 2 }]);
    expect(tasksByVersion.V1.map(t => [t.id, t.start, t.end])).toEqual([['1', '2026-10-01', '2026-10-10'], ['2', '2026-10-11', '2026-10-20']]);
  });

  it('keeps the tree through parentId, in freeze order', () => {
    const rows = [
      ...buildVersionRows(V1, [task('1', '2026-10-01', '2026-10-10')]),
      ...buildVersionRows({ ...V1, id: 'V2', name: 'Scénario B', parentId: 'V1' }, [task('1', '2026-10-01', '2026-10-12')])
    ];
    expect(parseVersions([VERSION_HEADERS, ...rows]).versions.map(v => [v.id, v.parentId])).toEqual([['V1', ''], ['V2', 'V1']]);
  });

  it('measures drift per task and for the project end', () => {
    const baseline = parseVersions([VERSION_HEADERS, ...buildVersionRows(V1, [
      task('1', '2026-10-01', '2026-10-10'),
      task('2', '2026-10-11', '2026-10-20'),
      task('3', '2026-10-05', '2026-10-06')
    ])]).tasksByVersion.V1;
    const drift = computeDrift({ ...V1, taskCount: 3 }, [
      task('1', '2026-10-01', '2026-10-10'),
      task('2', '2026-10-14', '2026-10-27'),
      task('4', '2026-10-02', '2026-10-03')
    ], baseline);
    expect(drift.byTask['1']).toMatchObject({ status: 'same', endShift: 0 });
    expect(drift.byTask['2']).toMatchObject({ status: 'moved', startShift: 3, endShift: 7, baseEnd: '2026-10-20' });
    expect(drift.byTask['4'].status).toBe('added');
    expect(drift.removed.map(t => t.id)).toEqual(['3']);
    expect(drift.summary).toEqual({ baselineEnd: '2026-10-20', currentEnd: '2026-10-27', endShift: 7, slipped: 1, advanced: 0, added: 1, removed: 1 });
  });
});
