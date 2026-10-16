import { describe, expect, it } from 'vitest';
// gantt.js n'est pas un module : inséré tel quel dans la page, il expose sa
// partie pure sur l'objet global (window dans la page, globalThis ici).
import './gantt.js';

interface Row {
  id: string;
  parent: string;
  kind: 'parent' | 'milestone' | 'task';
  start: string;
  endExclusive: string;
  unscheduled: boolean;
  days: number;
  progress: number;
  color: string;
  canAddChild: boolean;
  openOutside: number;
  lateOutside: number;
}
interface Link { id: string; source: string; target: string; type: string }
interface GanttMap {
  mapBoard(board: unknown): { rows: Row[]; links: Link[]; range: { start: string; end: string }; today: string };
  checkMove(board: unknown, id: string, parentId: string): { ok: boolean; reason?: string };
  checkLink(board: unknown, source: string, target: string, type: string): string;
  orderBetween(prev: number | null, next: number | null): number;
  counterText(lang: string, open: number, late: number): string;
  computeDrift(rows: Row[], baseline: Array<{ id: string; title: string; start: string; end: string }>): {
    byTask: Record<string, { baseStart: string; baseEnd: string; startShift: number; endShift: number; status: string }>;
    removed: Array<{ id: string }>;
    summary: { baselineEnd: string; currentEnd: string; endShift: number; slipped: number; advanced: number; added: number; removed: number };
  };
}

const M = (globalThis as unknown as { ProjectsGanttMap: GanttMap }).ProjectsGanttMap;

function task(id: string, parentId = '', extra: Record<string, unknown> = {}) {
  return { id, parentId, title: id, state: 'Not started', inPlanning: true, start: '', end: '', progress: 0, order: 0, dependencies: [] as string[], milestone: false, owners: [], ...extra };
}

// lot (L) › tâche (T) › sous-tâches ; U hors planning et en retard ; Z action Kanban seule.
function board() {
  return {
    today: '2026-10-16',
    maxDepth: 4,
    tasks: [
      task('L', '', { order: 1 }),
      task('T', 'L', { order: 0 }),
      task('A', 'T', { start: '2026-10-01', end: '2026-10-05', progress: 50, order: 1 }),
      task('B', 'T', { start: '2026-10-06', end: '2026-10-06', milestone: true, order: 0, dependencies: ['A', 'Z', 'OTHER:9'] }),
      task('C', 'T', { order: 2 }),
      task('U', 'T', { inPlanning: false, end: '2026-10-10' }),
      task('Z', '', { inPlanning: false }),
      task('R', '', { order: 0, start: '2026-11-01', end: '2026-11-03' })
    ],
    rollups: {
      L: { start: '2026-10-01', end: '2026-10-06', progress: 40, openOutside: 1, lateOutside: 1 },
      T: { start: '2026-10-01', end: '2026-10-06', progress: 40, openOutside: 1, lateOutside: 1 }
    }
  };
}

describe('mapBoard', () => {
  it('shows only planned tasks, as a tree, siblings sorted by order', () => {
    const { rows } = M.mapBoard(board());
    expect(rows.map(r => r.id)).toEqual(['R', 'L', 'T', 'B', 'A', 'C']);
    expect(rows.find(r => r.id === 'A')!.parent).toBe('T');
    expect(rows.find(r => r.id === 'R')!.parent).toBe('');
  });

  it('takes a parent bar from its rollup and keeps the outside counters', () => {
    const t = M.mapBoard(board()).rows.find(r => r.id === 'T')!;
    expect(t).toMatchObject({ kind: 'parent', start: '2026-10-01', endExclusive: '2026-10-07', progress: 40, openOutside: 1, lateOutside: 1 });
  });

  it('turns the inclusive end into the exclusive end DHTMLX wants', () => {
    const a = M.mapBoard(board()).rows.find(r => r.id === 'A')!;
    expect(a).toMatchObject({ kind: 'task', start: '2026-10-01', endExclusive: '2026-10-06', days: 5, progress: 50 });
  });

  it('compares the rows with a frozen version', () => {
    const b = { today: '2026-10-16', maxDepth: 4, rollups: {}, tasks: [
      task('A', '', { start: '2026-10-05', end: '2026-10-09' }),
      task('M', '', { start: '2026-10-20', end: '2026-10-20', milestone: true }),
      task('N', '', { start: '2026-10-01', end: '2026-10-02' })
    ] };
    const drift = M.computeDrift(M.mapBoard(b).rows, [
      { id: 'A', title: 'A', start: '2026-10-05', end: '2026-10-07' },
      { id: 'M', title: 'M', start: '2026-10-22', end: '2026-10-22' },
      { id: 'GONE', title: 'Gone', start: '2026-10-01', end: '2026-10-30' }
    ]);
    expect(drift.byTask.A).toMatchObject({ endShift: 2, startShift: 0, status: 'moved' });
    expect(drift.byTask.M).toMatchObject({ endShift: -2 });
    expect(drift.byTask.N.status).toBe('added');
    expect(drift.removed.map(r => r.id)).toEqual(['GONE']);
    expect(drift.summary).toEqual({ baselineEnd: '2026-10-30', currentEnd: '2026-10-20', endShift: -10, slipped: 1, advanced: 1, added: 1, removed: 1 });
  });

  it('flags a locked task that starts before a predecessor ends', () => {
    const b = { today: '2026-10-16', maxDepth: 4, rollups: {}, tasks: [
      task('A', '', { start: '2026-10-01', end: '2026-10-10' }),
      task('M', '', { start: '2026-10-08', end: '2026-10-08', milestone: true, locked: true, dependencies: ['A'] }),
      task('N', '', { start: '2026-10-11', end: '2026-10-11', locked: true, dependencies: ['A'] })
    ] };
    const rows = M.mapBoard(b).rows as Array<Row & { conflict: boolean }>;
    expect(rows.map(r => [r.id, r.conflict])).toEqual([['A', false], ['M', true], ['N', false]]);
  });

  it('carries the Gantt lock on leaf rows only', () => {
    const b = { today: '2026-10-16', maxDepth: 4, rollups: {}, tasks: [
      task('P', '', { locked: true }), task('C', 'P', { start: '2026-10-01', end: '2026-10-02', locked: true }), task('F', '', { start: '2026-10-01', end: '2026-10-01' })
    ] };
    const rows = M.mapBoard(b).rows as Array<Row & { locked: boolean }>;
    expect(rows.map(r => [r.id, r.locked])).toEqual([['P', false], ['C', true], ['F', false]]);
  });

  it('renders a milestone on its date and an undated task without a bar', () => {
    const rows = M.mapBoard(board()).rows;
    expect(rows.find(r => r.id === 'B')).toMatchObject({ kind: 'milestone', start: '2026-10-06', days: 0 });
    expect(rows.find(r => r.id === 'C')).toMatchObject({ kind: 'task', unscheduled: true, start: '' });
  });

  it('colours each branch after its root', () => {
    const rows = M.mapBoard(board()).rows;
    const color = (id: string) => rows.find(r => r.id === id)!.color;
    expect(color('A')).toBe(color('L'));
    expect(color('R')).not.toBe(color('L'));
  });

  it('draws only dependencies between shown tasks', () => {
    expect(M.mapBoard(board()).links).toEqual([{ id: 'A__B', source: 'A', target: 'B', type: '0' }]);
  });

  it('pads the date range around the tasks and today', () => {
    expect(M.mapBoard(board()).range).toEqual({ start: '2026-09-01', end: '2026-12-03' });
  });

  it('survives a parent loop without hanging', () => {
    const b = { today: '2026-10-16', maxDepth: 4, rollups: {}, tasks: [task('x', 'y'), task('y', 'x')] };
    expect(M.mapBoard(b).rows.map(r => r.parent)).toEqual(['', '']);
  });

  it('offers "+" only above the last level', () => {
    const b = board();
    b.tasks.push(task('D', 'A')); // L › T › A › D : quatrième niveau
    const rows = M.mapBoard(b).rows;
    expect(rows.find(r => r.id === 'A')!.canAddChild).toBe(true);
    expect(rows.find(r => r.id === 'D')!.canAddChild).toBe(false);
  });
});

describe('checkMove', () => {
  it('refuses a move under the task itself or its descendants', () => {
    expect(M.checkMove(board(), 'L', 'L')).toEqual({ ok: false, reason: 'self' });
    expect(M.checkMove(board(), 'L', 'A')).toEqual({ ok: false, reason: 'descendant' });
  });

  it('counts unplanned descendants towards the four levels', () => {
    const b = board();
    b.tasks.push(task('D', 'A', { inPlanning: false }));
    // R (racine) + L › T › A › D = 5 niveaux
    expect(M.checkMove(b, 'L', 'R')).toEqual({ ok: false, reason: 'depth' });
    expect(M.checkMove(b, 'A', 'R')).toEqual({ ok: true });
    expect(M.checkMove(b, 'T', '')).toEqual({ ok: true });
  });
});

describe('checkLink', () => {
  it('accepts a finish-to-start link between planned tasks only', () => {
    expect(M.checkLink(board(), 'A', 'C', '0')).toBe('');
    expect(M.checkLink(board(), 'A', 'C', '1')).toBe('type');
    expect(M.checkLink(board(), 'A', 'Z', '0')).toBe('hidden');
    expect(M.checkLink(board(), 'A', 'B', '0')).toBe('duplicate');
    expect(M.checkLink(board(), 'B', 'A', '0')).toBe('cycle');
  });
});

describe('orderBetween', () => {
  it('places a task between its new neighbours', () => {
    expect(M.orderBetween(1, 2)).toBe(1.5);
    expect(M.orderBetween(null, 3)).toBe(2);
    expect(M.orderBetween(3, null)).toBe(4);
    expect(M.orderBetween(null, null)).toBe(0);
  });
});

describe('counterText', () => {
  it('says how many unplanned children are open and late', () => {
    expect(M.counterText('fr', 3, 1)).toBe('3 ouvertes · 1 en retard');
    expect(M.counterText('fr', 1, 0)).toBe('1 ouverte');
    expect(M.counterText('en', 3, 1)).toBe('3 open · 1 late');
    expect(M.counterText('fr', 0, 0)).toBe('');
  });
});
