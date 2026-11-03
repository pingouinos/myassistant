import { describe, expect, it } from 'vitest';
// Comme network.js, dashboard.js n'est pas un module : il expose sa partie pure sur l'objet global.
import './dashboard.js';

interface Group { key: string; label: string; none: boolean; total: number; done: number; late: number; percent: number; states: Record<string, number> }
interface Result {
  groupBy: string;
  counters: { total: number; open: number; done: number; late: number; blocked: number; waiting: number; percent: number };
  groups: Group[];
}
interface DashboardMap {
  compute(board: unknown, keep: Record<string, boolean> | null, groupBy: string): Result;
  groupOptions(board: unknown): Array<{ id: string; name?: string }>;
}

const D = (globalThis as unknown as { ProjectsDashboardMap: DashboardMap }).ProjectsDashboardMap;

function task(id: string, parentId = '', extra: Record<string, unknown> = {}) {
  return { id, parentId, title: id, state: 'Not started', priority: 'P2', tags: [] as string[], owners: [], inPlanning: false, start: '', end: '', due: '', order: 0, fields: {}, occurrence: null, ...extra };
}

function board(tasks: unknown[], extra: Record<string, unknown> = {}) {
  return { today: '2026-11-03', tasks, tags: [], fields: [], ...extra };
}

describe('dashboard counters', () => {
  it('counts leaves only, skips recurring occurrences', () => {
    const b = board([
      task('lot'),
      task('a', 'lot', { state: 'Done' }),
      task('b', 'lot', { state: 'Blocked' }),
      task('serie', 'lot'),
      task('occ1', 'serie', { occurrence: { series: 'serie', n: 1 } }),
      task('solo', '', { state: 'Waiting' })
    ]);
    const c = D.compute(b, null, 'tag').counters;
    expect(c).toEqual({ total: 3, open: 2, done: 1, late: 0, blocked: 1, waiting: 1, percent: 33 });
  });

  it('is late on a past due date, or a past planned end when no due date', () => {
    const b = board([
      task('due', '', { due: '2026-11-02' }),
      task('end', '', { inPlanning: true, end: '2026-11-01' }),
      task('endOff', '', { inPlanning: false, end: '2026-11-01' }),
      task('doneLate', '', { due: '2026-10-01', state: 'Done' }),
      task('today', '', { due: '2026-11-03' })
    ]);
    expect(D.compute(b, null, 'tag').counters.late).toBe(2);
  });

  it('with filters, counts a leaf when it or an ancestor matches', () => {
    const b = board([task('lot'), task('a', 'lot'), task('b', 'lot'), task('c')]);
    expect(D.compute(b, { lot: true }, 'tag').counters.total).toBe(2);
    expect(D.compute(b, { c: true }, 'tag').counters.total).toBe(1);
  });
});

describe('dashboard groups', () => {
  it('groups by tag, inherited from ancestors, in the project tag order, untagged last', () => {
    const b = board([
      task('lot', '', { tags: ['Infra'] }),
      task('a', 'lot', { state: 'Done', tags: ['Recette'] }),
      task('b', 'lot'),
      task('c')
    ], { tags: [{ name: 'Recette' }, { name: 'infra' }] });
    const g = D.compute(b, null, 'tag').groups;
    expect(g.map(x => [x.label, x.total, x.done, x.none])).toEqual([
      ['Recette', 1, 1, false],
      ['Infra', 2, 1, false],
      ['', 1, 0, true]
    ]);
    expect(g[1].percent).toBe(50);
    expect(g[1].states).toMatchObject({ Done: 1, 'Not started': 1 });
  });

  it('groups by top-level parent task in tree order, lone top-level tasks apart', () => {
    const b = board([
      task('alone'),
      task('L2', '', { title: 'Lot 2', order: 2 }),
      task('L1', '', { title: 'Lot 1', order: 1 }),
      task('x', 'L2'),
      task('y', 'L1'),
      task('sub', 'L1'),
      task('z', 'sub')
    ]);
    expect(D.compute(b, null, 'lot').groups.map(x => [x.label, x.total])).toEqual([['Lot 1', 2], ['Lot 2', 1], ['', 1]]);
  });

  it('groups by owner (a task counts for each) and by priority', () => {
    const b = board([
      task('a', '', { owners: [{ name: 'Ana', email: 'ana@x' }, { name: 'Bob', email: 'bob@x' }], priority: 'P1' }),
      task('b', '', { owners: [{ name: 'Ana', email: 'ANA@x' }], priority: 'P0' }),
      task('c', '', { priority: '' })
    ]);
    expect(D.compute(b, null, 'owner').groups.map(x => [x.label, x.total])).toEqual([['Ana', 2], ['Bob', 1], ['', 1]]);
    expect(D.compute(b, null, 'priority').groups.map(x => x.label)).toEqual(['P0', 'P1', '']);
  });

  it('groups by a select custom field, inherited, in option order; unknown criteria fall back to tag', () => {
    const fields = [{ id: 'F1', name: 'Thème', type: 'select', options: ['Réseau', 'Appli'] }, { id: 'F2', name: 'Note', type: 'text', options: [] }];
    const b = board([
      task('lot', '', { fields: { F1: 'Appli' } }),
      task('a', 'lot'),
      task('b', '', { fields: { F1: 'Réseau' } })
    ], { fields });
    expect(D.groupOptions(b).map(o => o.id)).toEqual(['tag', 'lot', 'owner', 'priority', 'field:F1']);
    expect(D.compute(b, null, 'field:F1').groups.map(x => x.label)).toEqual(['Réseau', 'Appli']);
    expect(D.compute(b, null, 'field:F2').groupBy).toBe('tag');
  });
});
