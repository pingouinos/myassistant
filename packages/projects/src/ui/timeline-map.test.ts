import { describe, expect, it } from 'vitest';
// Comme dashboard.js, timeline.js n'est pas un module : il expose sa partie pure sur l'objet global.
import './gantt.js';
import './timeline.js';

interface Lane { id: string; start: string; end: string; progress: number; fork: string; merge: string; side: string; row: number; dots: Array<{ id: string }> }
interface Layout {
  start: string;
  end: string;
  milestones: Array<{ id: string; date: string; baseDate: string; shift: number; inherited: number }>;
  lanes: Lane[];
  rows: { up: number; down: number };
}
const T = (globalThis as unknown as { ProjectsTimelineMap: { layout(mapped: unknown, opts: unknown): Layout; labelRows(ms: unknown[], x: (d: string) => number, w: () => number): number[] } }).ProjectsTimelineMap;
const G = (globalThis as unknown as { ProjectsGanttMap: { mapBoard(board: unknown): unknown } }).ProjectsGanttMap;

function task(id: string, parentId = '', extra: Record<string, unknown> = {}) {
  return { id, parentId, title: id, state: 'Not started', priority: 'P2', tags: [] as string[], owners: [], inPlanning: true, start: '', end: '', due: '', order: 0, dependencies: [] as string[], ...extra };
}

function board(tasks: Array<ReturnType<typeof task>>) {
  const rollups: Record<string, unknown> = {};
  // Cumuls des parents, comme le serveur : étendue de leurs enfants.
  tasks.forEach(p => {
    const kids = tasks.filter(k => k.parentId === p.id);
    if (!kids.length) return;
    const starts = kids.map(k => k.start).filter(Boolean).sort();
    const ends = kids.map(k => k.end).filter(Boolean).sort();
    rollups[p.id] = { start: starts[0], end: ends[ends.length - 1], progress: 0 };
  });
  return { today: '2026-11-05', tasks, rollups };
}

function run(tasks: Array<ReturnType<typeof task>>, opts: Record<string, unknown> = {}) {
  const b = board(tasks);
  const byId: Record<string, unknown> = {};
  tasks.forEach(x => { byId[x.id] = x; });
  return T.layout(G.mapBoard(b), { tasks: byId, ...opts });
}

const ms = (id: string, date: string, extra: Record<string, unknown> = {}) => task(id, '', { milestone: true, start: date, end: date, ...extra });

describe('timeline layout', () => {
  const base = () => [
    ms('M0', '2026-10-05'),
    ms('M1', '2026-11-02'),
    ms('M2', '2026-12-18'),
    task('infra'),
    task('srv', 'infra', { start: '2026-11-03', end: '2026-11-20', dependencies: ['M1'], tags: ['Clé'] }),
    task('net', 'infra', { start: '2026-11-21', end: '2026-12-17', dependencies: ['srv'] }),
    task('gate', '', { start: '2026-12-01', end: '2026-12-05', dependencies: ['M1'] })
  ];

  it('puts every planned milestone on the trunk, by date', () => {
    const l = run([ms('B', '2026-12-01'), ms('A', '2026-11-01'), ms('off', '2026-11-15', { inPlanning: false })]);
    expect(l.milestones.map(m => m.id)).toEqual(['A', 'B']);
  });

  it('forks a lot from the milestone a member depends on, merges into the one it feeds', () => {
    const tasks = base();
    const m2 = tasks.find(x => x.id === 'M2')!;
    m2.dependencies = ['net'];
    const l = run(tasks);
    const infra = l.lanes.find(x => x.id === 'infra')!;
    expect(infra.fork).toBe('M1');
    expect(infra.merge).toBe('M2');
    // Lot sans enfant au niveau 1 : une branche aussi ; il ne nourrit aucun jalon.
    const gate = l.lanes.find(x => x.id === 'gate')!;
    expect(gate.fork).toBe('M1');
    expect(gate.merge).toBe('');
  });

  it('leaves a lot with no milestone link loose at both ends', () => {
    const l = run([ms('M0', '2026-10-05'), task('com', '', { start: '2026-10-10', end: '2026-12-01' })]);
    expect(l.lanes[0]).toMatchObject({ id: 'com', fork: '', merge: '', start: '2026-10-10', end: '2026-12-01' });
  });

  it('merges into a milestone the lot contains', () => {
    const l = run([
      task('lot'),
      task('a', 'lot', { start: '2026-11-01', end: '2026-11-10' }),
      task('done', 'lot', { milestone: true, start: '2026-11-11', end: '2026-11-11', dependencies: ['a'] })
    ]);
    expect(l.lanes.map(x => x.id)).toEqual(['lot']);
    expect(l.lanes[0].merge).toBe('done');
  });

  it('takes the latest milestone before the start to fork, the first after the end to merge', () => {
    const l = run([
      ms('early', '2026-10-01'), ms('late', '2026-11-01'),
      task('x', '', { start: '2026-11-02', end: '2026-12-15', dependencies: ['early', 'late'] }),
      ms('final', '2027-01-10', { dependencies: ['x'] }),
      ms('after', '2026-12-20', { dependencies: ['x'] })
    ]);
    const x = l.lanes.find(a => a.id === 'x')!;
    expect(x.fork).toBe('late');
    expect(x.merge).toBe('after');
  });

  it('draws level-2 lots when asked, with links on an ancestor counting for the fork', () => {
    const l = run([
      ms('M1', '2026-11-02'),
      task('lot', '', { dependencies: ['M1'] }),
      task('a', 'lot', { start: '2026-11-03', end: '2026-11-10' }),
      task('b', 'lot', { start: '2026-11-11', end: '2026-11-20' })
    ], { level: 2 });
    expect(l.lanes.map(x => x.id)).toEqual(['a', 'b']);
    expect(l.lanes.every(x => x.fork === 'M1')).toBe(true);
  });

  it('shows tasks carrying the chosen tag as dots on their lot', () => {
    const l = run(base(), { dotTag: 'clé' });
    expect(l.lanes.find(x => x.id === 'infra')!.dots.map(d => d.id)).toEqual(['srv']);
    expect(run(base()).lanes.find(x => x.id === 'infra')!.dots).toEqual([]);
  });

  it('keeps all milestones but only matching lots under a filter', () => {
    const l = run(base(), { keep: { net: true } });
    expect(l.lanes.map(x => x.id)).toEqual(['infra']);
    expect(l.milestones.length).toBe(3);
  });

  it('packs lots near the trunk: non-overlapping lots share a row', () => {
    const l = run([
      task('a', '', { start: '2026-10-01', end: '2026-10-10' }),
      task('b', '', { start: '2026-10-05', end: '2026-10-20' }),
      task('c', '', { start: '2027-03-01', end: '2027-03-10' })
    ], { pxPerDay: 6 });
    const pos = Object.fromEntries(l.lanes.map(x => [x.id, x.side + x.row]));
    expect(pos).toEqual({ a: 'up0', b: 'down0', c: 'up0' });
    expect(l.rows).toEqual({ up: 1, down: 1 });
  });

  it('carries the compared date of each milestone', () => {
    const l = run([ms('M1', '2026-11-10')], { slips: { M1: { baseDate: '2026-11-05', shift: 5, inherited: 2 } } });
    expect(l.milestones[0]).toMatchObject({ baseDate: '2026-11-05', shift: 5, inherited: 2 });
    expect(l.start <= '2026-11-05').toBe(true);
  });

  it('forks from a milestone the lot holds at its start', () => {
    const l = run([
      task('lot'),
      task('kick', 'lot', { milestone: true, start: '2026-10-01', end: '2026-10-01' }),
      task('a', 'lot', { start: '2026-10-01', end: '2026-10-10' })
    ]);
    expect(l.lanes[0].fork).toBe('kick');
  });

  it('skips a recurring series', () => {
    const l = run([
      task('serie', '', { frequency: 'Weekly' }),
      task('o1', 'serie', { start: '2026-11-02', end: '2026-11-02', occurrence: { series: 'serie', n: 1 } })
    ].map(x => x.id === 'serie' ? { ...x, series: { rule: 'weekly' } } : x));
    expect(l.lanes.map(x => x.id)).toEqual([]);
    const l2 = run([
      task('serie', '', { series: { rule: 'weekly' } } as Record<string, unknown>),
      task('o1', 'serie', { start: '2026-11-02', end: '2026-11-02' })
    ], { level: 2 });
    expect(l2.lanes.map(x => x.id)).toEqual([]);
  });

  it('joins one lot to another with a connector, not through milestones', () => {
    const l = run([
      task('a', '', { start: '2026-11-02', end: '2026-11-10' }),
      task('b'),
      task('b1', 'b', { start: '2026-11-11', end: '2026-11-20', dependencies: ['a'] }),
      task('b2', 'b', { start: '2026-11-21', end: '2026-11-25', dependencies: ['a'] }),
      task('c', '', { start: '2026-11-30', end: '2026-12-05', dependencies: ['M'] }),
      task('d', '', { start: '2026-11-01', end: '2026-11-05' }),
      task('M', 'd', { milestone: true, start: '2026-11-06', end: '2026-11-06', dependencies: ['d'] })
    ]);
    expect((l as unknown as { connectors: unknown[] }).connectors).toEqual([{ from: 'a', to: 'b', at: '2026-11-10', into: '2026-11-11' }]);
    expect(l.lanes.find(x => x.id === 'c')!.fork).toBe('M');
  });

  it('staggers milestone labels that would overlap', () => {
    const xs: Record<string, number> = { a: 0, b: 30, c: 300 };
    const rows = T.labelRows([{ date: 'a' }, { date: 'b' }, { date: 'c' }], d => xs[d], () => 100);
    expect(rows).toEqual([0, 1, 0]);
  });
});
