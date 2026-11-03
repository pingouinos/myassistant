import { describe, expect, it } from 'vitest';
// Comme network.js, dashboard.js n'est pas un module : il expose sa partie pure sur l'objet global.
import './gantt.js';
import './dashboard.js';

interface Group { key: string; label: string; none: boolean; total: number; done: number; late: number; percent: number; states: Record<string, number> }
interface Result {
  groupBy: string;
  counters: { total: number; open: number; done: number; late: number; blocked: number; waiting: number; percent: number };
  groups: Group[];
}
interface Milestone { id: string; date: string; baseDate: string; shift: number | null; inherited: number; done: boolean; added: boolean }
interface DashboardMap {
  compute(board: unknown, keep: Record<string, boolean> | null, groupBy: string): Result;
  pastBoard(board: unknown, changes: unknown[], since: string, known?: Record<string, boolean>): { tasks: Array<Record<string, unknown>>; today: string };
  doneSince(board: unknown, past: unknown, keep: Record<string, boolean> | null): number;
  deltas(now: Result, past: Result, done: number): { counters: Record<string, number>; groups: Record<string, { percent: number; done: number; isNew: boolean }> };
  defaultWatched(board: unknown): string[];
  watchList(board: unknown, keep: Record<string, boolean> | null, watched: string[]): Array<{ id: string; tags: string[]; due: string; late: boolean }>;
  milestones(board: unknown, keep: Record<string, boolean> | null, baseline: unknown[] | null, G: unknown): Milestone[];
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

const G = (globalThis as unknown as { ProjectsGanttMap: unknown }).ProjectsGanttMap;
const change = (taskId: string, field: string, before: string, after: string, at: string) => ({ taskId, kind: 'change', field, before, after, at, text: '' });

describe('dashboard comparison', () => {
  const since = '2026-10-27T08:00:00.000Z';

  it('replays changes backwards and drops tasks created since', () => {
    const b = board([
      task('a', '', { state: 'Done', createdAt: '2026-10-01T00:00:00Z' }),
      task('b', '', { state: 'Blocked', due: '2026-11-10', createdAt: '2026-10-01T00:00:00Z' }),
      task('c', '', { createdAt: '2026-10-30T00:00:00Z' }),
      task('m', '', { inPlanning: true, milestone: true, end: '2026-11-20', createdAt: '2026-10-01T00:00:00Z' })
    ]);
    const changes = [
      change('a', 'state', 'In progress', 'Waiting', '2026-10-28T00:00:00Z'),
      change('a', 'state', 'Waiting', 'Done', '2026-10-29T00:00:00Z'),
      change('b', 'due', '2026-11-03', '2026-11-10', '2026-10-30T00:00:00Z'),
      change('b', 'state', 'Not started', 'Blocked', '2026-10-20T00:00:00Z'),
      change('m', 'inPlanning', 'non', 'oui', '2026-10-28T00:00:00Z')
    ];
    const past = D.pastBoard(b, changes, since);
    const by = Object.fromEntries(past.tasks.map(x => [x.id, x]));
    expect(Object.keys(by)).toEqual(['a', 'b', 'm']);
    expect(by.a.state).toBe('In progress');
    expect(by.b).toMatchObject({ state: 'Blocked', due: '2026-11-03' });
    expect(by.m.inPlanning).toBe(false);
    expect(past.today).toBe('2026-10-27');
    expect(D.pastBoard(b, changes, since, { c: true }).tasks.map(x => x.id)).toEqual(['a', 'b', 'c', 'm']);
    expect((b.tasks[0] as { state: string }).state).toBe('Done'); // le tableau courant n'est pas touché
  });

  it('gives counter and group deltas, and the tasks done since', () => {
    const b = board([
      task('a', '', { state: 'Done', tags: ['Infra'], createdAt: '2026-10-01T00:00:00Z' }),
      task('b', '', { tags: ['Infra'], createdAt: '2026-10-01T00:00:00Z' }),
      task('c', '', { state: 'Done', tags: ['Recette'], createdAt: '2026-10-30T00:00:00Z' })
    ]);
    const past = D.pastBoard(b, [change('a', 'state', 'Not started', 'Done', '2026-10-28T00:00:00Z')], since);
    const now = D.compute(b, null, 'tag');
    const d = D.deltas(now, D.compute(past, null, 'tag'), D.doneSince(b, past, null));
    expect(d.counters).toMatchObject({ total: 1, done: 2, open: -1, doneSince: 2 });
    expect(d.groups.infra).toEqual({ percent: 50, done: 1, isNew: false });
    expect(d.groups.recette.isNew).toBe(true);
  });

  it('lists planned milestones with their slip against a baseline, pushed days included', () => {
    const b = board([
      task('p', '', { inPlanning: true, start: '2026-11-02', end: '2026-11-12' }),
      task('m1', '', { inPlanning: true, milestone: true, start: '2026-11-13', end: '2026-11-13', dependencies: ['p'] }),
      task('m2', '', { inPlanning: true, milestone: true, start: '2026-11-01', end: '2026-11-01', state: 'Done' }),
      task('m3', '', { inPlanning: true, milestone: true, start: '2026-12-01', end: '2026-12-01' }),
      task('off', '', { milestone: true, end: '2026-11-05' })
    ], { maxDepth: 6, rollups: {} });
    const baseline = [
      { id: 'p', title: 'p', parentId: '', start: '2026-11-02', end: '2026-11-09', progress: 0, milestone: false },
      { id: 'm1', title: 'm1', parentId: '', start: '2026-11-10', end: '2026-11-10', progress: 0, milestone: true },
      { id: 'm2', title: 'm2', parentId: '', start: '2026-11-03', end: '2026-11-03', progress: 0, milestone: true }
    ];
    const list = D.milestones(b, null, baseline, G);
    expect(list.map(m => [m.id, m.shift, m.inherited, m.added, m.done])).toEqual([
      ['m2', -2, 0, false, true],
      ['m1', 3, 3, false, false],
      ['m3', null, 0, true, false]
    ]);
    expect(D.milestones(b, null, null, G).map(m => m.shift)).toEqual([null, null, null]);
  });
});

describe('dashboard followed tags', () => {
  it('suggests risk / support / decision tags by default', () => {
    expect(D.defaultWatched(board([], { tags: [{ name: 'Risque' }, { name: 'SI' }, { name: 'Support DSI' }, { name: 'Décision' }] })))
      .toEqual(['risque', 'support dsi', 'décision']);
  });

  it('lists open tasks with a followed tag, in filter scope, by deadline', () => {
    const b = board([
      task('lot', '', { tags: [] }),
      task('r1', 'lot', { tags: ['Risque'], due: '2026-11-20' }),
      task('r2', '', { tags: ['risque', 'SI'], due: '2026-11-01' }),
      task('r3', '', { tags: ['Risque'], state: 'Done' }),
      task('s1', '', { tags: ['Support'] }),
      task('x', '', { tags: ['SI'] })
    ]);
    expect(D.watchList(b, null, ['risque', 'support']).map(w => [w.id, w.tags, w.late])).toEqual([
      ['r2', ['risque'], true], ['r1', ['Risque'], false], ['s1', ['Support'], false]
    ]);
    expect(D.watchList(b, { lot: true }, ['risque']).map(w => w.id)).toEqual(['r1']);
  });
});
