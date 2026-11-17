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
interface Link { id: string; source: string; target: string; type: string; lag?: number }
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
  versionBoard(detail: unknown, board: unknown): unknown;
  baselineFromBoard(board: unknown): Array<{ id: string; title: string; parentId: string; start: string; end: string; progress: number; milestone: boolean }>;
  compareEntries(rows: Row[], baseline: unknown[], all: boolean): {
    entries: Array<{ id: string; kind: string; reparented: boolean; baseEnd: string; end: string; endShift: number }>;
    summary: { endShift: number; added: number; removed: number };
  };
  slipEntries(mapped: unknown, baseline: unknown[]): {
    entries: Array<{ id: string; endShift: number; own: number; inherited: number; pushedBy: string }>;
    summary: { endShift: number; slipped: number; own: number; inherited: number };
  };
  computeCriticalPath(mapped: unknown): { tasks: Record<string, boolean>; links: Record<string, boolean>; projectEnd: string };
  levelView(rows: Row[], level: number): { collapsed: Record<string, boolean>; maxLevel: number };
  addDaysIso(iso: string, n: number): string;
  workCalendar(days?: number[]): { startIdx(iso: string): number | null; endIdx(iso: string): number | null; fromIdx(i: number): string; isWorking(iso: string): boolean };
  colorRows(rows: Row[], board: unknown, mode: string, lang: string): { colors: Record<string, string>; legend: Array<{ label: string; color: string }> };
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
      task('N', '', { start: '2026-10-11', end: '2026-10-11', locked: true, dependencies: ['A'] }),
      task('J', '', { start: '2026-10-10', end: '2026-10-10', milestone: true, locked: true, dependencies: ['A'] })
    ] };
    const rows = M.mapBoard(b).rows as Array<Row & { conflict: boolean }>;
    expect(rows.map(r => [r.id, r.conflict])).toEqual([['A', false], ['M', true], ['N', false], ['J', false]]);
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

  it('maps the four link types and their lag (D-031)', () => {
    const b = { today: '2026-10-16', maxDepth: 4, rollups: {}, tasks: [
      task('A', '', { start: '2026-10-01', end: '2026-10-05' }),
      task('B', '', { start: '2026-10-08', end: '2026-10-09', dependencies: ['A:FS+2'] }),
      task('C', '', { start: '2026-10-01', end: '2026-10-02', dependencies: ['A:SS'] }),
      task('D', '', { start: '2026-10-04', end: '2026-10-05', dependencies: ['A:FF'] }),
      task('E', '', { start: '2026-09-29', end: '2026-09-30', dependencies: ['A:SF'] })
    ] };
    expect(M.mapBoard(b).links).toEqual([
      { id: 'A__B', source: 'A', target: 'B', type: '0', lag: 2 },
      { id: 'A__C', source: 'A', target: 'C', type: '1' },
      { id: 'A__D', source: 'A', target: 'D', type: '2' },
      { id: 'A__E', source: 'A', target: 'E', type: '3' }
    ]);
  });

  it('flags a locked task against its link type and lag', () => {
    const b = { today: '2026-10-16', maxDepth: 4, rollups: {}, tasks: [
      task('A', '', { start: '2026-10-05', end: '2026-10-09' }),
      task('S', '', { start: '2026-10-06', end: '2026-10-06', locked: true, dependencies: ['A:SS+2'] }),
      task('F', '', { start: '2026-10-08', end: '2026-10-09', locked: true, dependencies: ['A:FF'] }),
      task('G', '', { start: '2026-10-11', end: '2026-10-11', locked: true, dependencies: ['A:FS+1'] })
    ] };
    const rows = M.mapBoard(b).rows as Array<Row & { conflict: boolean }>;
    expect(rows.map(r => [r.id, r.conflict])).toEqual([['A', false], ['S', true], ['F', false], ['G', false]]);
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
    expect(M.checkLink(board(), 'A', 'C', '1')).toBe(''); // début → début (D-031)
    expect(M.checkLink(board(), 'A', 'C', '7')).toBe('type');
    expect(M.checkLink(board(), 'A', 'Z', '0')).toBe('hidden');
    expect(M.checkLink(board(), 'A', 'B', '0')).toBe('duplicate');
    expect(M.checkLink(board(), 'B', 'A', '0')).toBe('cycle');
    expect(M.checkLink(board(), 'T', 'C', '0')).toBe('family'); // parent → sous-tâche
    expect(M.checkLink(board(), 'A', 'L', '0')).toBe('family'); // sous-tâche → grand-parent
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

describe('computeCriticalPath', () => {
  const plan = (tasks: ReturnType<typeof task>[], rollups: Record<string, unknown> = {}) =>
    M.computeCriticalPath(M.mapBoard({ today: '2026-01-01', maxDepth: 4, rollups, tasks }));
  const ids = (r: { tasks: Record<string, boolean> }) => Object.keys(r.tasks).sort();

  it('returns nothing without dated tasks', () => {
    expect(plan([task('A')])).toEqual({ tasks: {}, links: {}, projectEnd: '' });
  });

  it('cuts a dependency loop instead of hanging (a link to a parent holding its own predecessor)', () => {
    // A → B, et un lien de B vers P, parent de A : en feuilles, A → B → A.
    const r = plan([
      task('P'),
      task('A', 'P', { start: '2026-01-05', end: '2026-01-06' }),
      task('B', '', { start: '2026-01-07', end: '2026-01-08', dependencies: ['A'] }),
      task('C', 'P', { start: '2026-01-09', end: '2026-01-09', dependencies: ['B'] }),
      task('Q', '', { start: '2026-01-12', end: '2026-01-12', dependencies: ['P', 'C'] }),
      task('A2', '', { start: '2026-01-05', end: '2026-01-05', dependencies: ['B2'] }),
      task('B2', '', { start: '2026-01-06', end: '2026-01-06', dependencies: ['A2'] })
    ], { P: { start: '2026-01-05', end: '2026-01-09', progress: 0 } });
    expect(r.projectEnd).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('always ends on random trees full of loops, parent links and missing dates', () => {
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    for (let round = 0; round < 200; round++) {
      const n = 3 + rnd(25);
      const list: ReturnType<typeof task>[] = [];
      for (let i = 0; i < n; i++) {
        const parent = i && rnd(3) === 0 ? 'T' + rnd(i) : '';
        const day = 1 + rnd(25);
        const dated = rnd(5) > 0;
        const deps = [0, 1, 2].slice(0, rnd(3)).map(() => 'T' + rnd(n)).filter(d => d !== 'T' + i);
        list.push(task('T' + i, parent, dated ? { start: '2026-01-' + String(day).padStart(2, '0'), end: '2026-01-' + String(Math.min(28, day + rnd(4))).padStart(2, '0'), dependencies: deps } : { dependencies: deps }));
      }
      const r = plan(list);
      expect(r.projectEnd === '' || /^\d{4}-\d{2}-\d{2}$/.test(r.projectEnd)).toBe(true);
    }
  });

  it('never loops on a non-numeric working-day index', () => {
    const cal = (M as unknown as { workCalendar(d?: number[]): { fromIdx(i: number): string } }).workCalendar([1, 2, 3, 4, 5]);
    expect(cal.fromIdx(NaN)).toBe('');
    expect(cal.fromIdx(Infinity)).toBe('');
    expect(cal.fromIdx(2.5)).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('flags the longer branch of a diamond, leaving slack on the shorter one', () => {
    // A (1-4) → B (5-7) → D (8-9) ; A → C (5) → D : C a deux jours de marge.
    const r = plan([
      task('A', '', { start: '2026-01-01', end: '2026-01-04' }),
      task('B', '', { start: '2026-01-05', end: '2026-01-07', dependencies: ['A'] }),
      task('C', '', { start: '2026-01-05', end: '2026-01-05', dependencies: ['A'] }),
      task('D', '', { start: '2026-01-08', end: '2026-01-09', dependencies: ['B', 'C'] })
    ]);
    expect(ids(r)).toEqual(['A', 'B', 'D']);
    expect(r.projectEnd).toBe('2026-01-09');
    expect(Object.keys(r.links).sort()).toEqual(['A__B', 'B__D']);
  });

  it('leaves out an isolated task that ends before the project end', () => {
    const r = plan([
      task('A', '', { start: '2026-01-01', end: '2026-01-10' }),
      task('ISO', '', { start: '2026-01-01', end: '2026-01-03' })
    ]);
    expect(ids(r)).toEqual(['A']);
  });

  it('gives no slack for a gap left by hand between linked tasks (a weekend), like planner', () => {
    const r = plan([
      task('A', '', { start: '2026-01-01', end: '2026-01-02' }),
      task('B', '', { start: '2026-01-05', end: '2026-01-07', dependencies: ['A'] }),
      task('SHORT', '', { start: '2026-01-01', end: '2026-01-04' })
    ]);
    expect(ids(r)).toEqual(['A', 'B']);
    expect(r.links).toEqual({ A__B: true });
    // Fin au plus tôt, une fois l'écart du week-end retiré.
    expect(r.projectEnd).toBe('2026-01-05');
  });

  it('marks a parent holding a critical leaf, and follows links into and out of a parent', () => {
    // Lot P (X, Y) → M ; X finit le 5, Y le 3 : seule X est critique dans le lot.
    const r = plan([
      task('P'),
      task('X', 'P', { start: '2026-01-01', end: '2026-01-05' }),
      task('Y', 'P', { start: '2026-01-01', end: '2026-01-03' }),
      task('M', '', { start: '2026-01-06', end: '2026-01-06', milestone: true, dependencies: ['P'] })
    ], { P: { start: '2026-01-01', end: '2026-01-05', progress: 0 } });
    expect(ids(r)).toEqual(['M', 'P', 'X']);
    expect(Object.keys(r.links)).toEqual(['P__M']);
  });

  it('follows start-to-start links and lags on the critical path', () => {
    // A (1-4) ; B démarre avec A (SS) et dure 6 jours ; C suit B après 2 jours d'attente.
    const r = plan([
      task('A', '', { start: '2026-01-01', end: '2026-01-04' }),
      task('B', '', { start: '2026-01-01', end: '2026-01-06', dependencies: ['A:SS'] }),
      task('C', '', { start: '2026-01-09', end: '2026-01-09', dependencies: ['B:FS+2'] }),
      task('SHORT', '', { start: '2026-01-01', end: '2026-01-08' })
    ]);
    expect(ids(r)).toEqual(['A', 'B', 'C']);
    expect(Object.keys(r.links).sort()).toEqual(['A__B', 'B__C']);
    expect(r.projectEnd).toBe('2026-01-09');
  });

  it('lines a locked task in conflict up after its predecessor', () => {
    const r = plan([
      task('A', '', { start: '2026-01-01', end: '2026-01-10' }),
      task('M', '', { start: '2026-01-08', end: '2026-01-08', milestone: true, locked: true, dependencies: ['A'] }),
      task('S', '', { start: '2026-01-01', end: '2026-01-05' })
    ]);
    expect(ids(r)).toEqual(['A', 'M']);
    expect(r.links).toEqual({ A__M: true });
    // Un jalon tombe le jour de la fin de sa précédente (MS Project).
    expect(r.projectEnd).toBe('2026-01-10');
  });
});

describe('working days (D-032)', () => {
  const week = { workingDays: [1, 2, 3, 4, 5] };

  it('numbers days like model/calendar.ts', async () => {
    const { workCalendar } = await import('../model/calendar');
    const ts = workCalendar([1, 2, 4, 6]);
    const js = M.workCalendar([1, 2, 4, 6]);
    for (let d = 0; d < 30; d++) {
      const iso = M.addDaysIso('2026-10-20', d);
      expect([js.startIdx(iso), js.endIdx(iso)]).toEqual([ts.startIdx(iso), ts.endIdx(iso)]);
      expect(js.fromIdx(d + 100)).toBe(ts.fromIdx(d + 100));
    }
    expect(M.workCalendar([1, 2, 3, 4, 5]).isWorking('2026-10-24')).toBe(false);
  });

  it('counts the Days column, conflicts and the critical path in working days', () => {
    const b = { today: '2026-10-16', maxDepth: 4, rollups: {}, project: week, tasks: [
      task('A', '', { start: '2026-10-19', end: '2026-10-23' }),
      task('B', '', { start: '2026-10-26', end: '2026-10-28', locked: true, dependencies: ['A'] }),
      task('C', '', { start: '2026-10-22', end: '2026-10-26', locked: true, dependencies: ['A:FS-1'] })
    ] };
    const mapped = M.mapBoard(b);
    const rows = mapped.rows as Array<Row & { conflict: boolean }>;
    expect(rows.map(r => [r.id, r.days, r.conflict])).toEqual([['A', 5, false], ['B', 3, false], ['C', 3, true]]);
    // A puis B (lundi) sans marge malgré le week-end ; fin du projet le mercredi 28.
    const r = M.computeCriticalPath(mapped);
    expect(Object.keys(r.tasks).sort()).toEqual(['A', 'B']);
    expect(r.projectEnd).toBe('2026-10-28');
  });
});

describe('levelView', () => {
  // L › T › A, B ; R seule ; U hors planning (absente du Gantt).
  const rows = M.mapBoard(board()).rows;

  it('collapses every parent at or below the chosen level', () => {
    expect(M.levelView(rows, 1)).toEqual({ collapsed: { L: true, T: true }, maxLevel: 3 });
    expect(M.levelView(rows, 2).collapsed).toEqual({ T: true });
  });

  it('expands everything for 0 or a level as deep as the tree', () => {
    expect(M.levelView(rows, 0).collapsed).toEqual({});
    expect(M.levelView(rows, 3).collapsed).toEqual({});
  });
});

describe('colorRows', () => {
  function colouredBoard() {
    const base = board();
    const tags = [{ id: 'G1', name: 'Infra', color: '#123456' }, { id: 'G2', name: 'Doc', color: '' }];
    const tasks: Array<Record<string, unknown>> = base.tasks.map(x =>
      x.id === 'A' ? { ...x, state: 'Blocked', priority: 'P0', tags: ['doc', 'Infra'], owners: [{ name: 'Ana' }] } :
      x.id === 'B' ? { ...x, state: 'Done', priority: 'P3', tags: ['Infra'], owners: [{ name: 'Bob' }, { name: 'Ana' }] } :
      x.id === 'C' ? { ...x, tags: ['Hors liste'] } : x);
    return { ...base, tasks, tags };
  }

  it('keeps the colour of each lot by default', () => {
    const rows = M.mapBoard(board()).rows;
    const out = M.colorRows(rows, board(), 'lot', 'fr');
    rows.forEach(r => expect(out.colors[r.id]).toBe(r.color));
    expect(out.legend).toEqual([]);
  });

  it('colours leaves by criticality, parents in neutral grey, without a legend', () => {
    const b = colouredBoard();
    const out = M.colorRows(M.mapBoard(b).rows, b, 'priority', 'fr');
    expect(out.colors.A).toBe('#e34948');
    expect(out.colors.B).not.toBe(out.colors.A);
    expect(out.colors.C).toBe('#2a78d6'); // sans priorité = P2
    expect(out.colors.L).toBe(out.colors.T);
    expect(out.legend).toEqual([]);
  });

  it('colours by status', () => {
    const b = colouredBoard();
    const out = M.colorRows(M.mapBoard(b).rows, b, 'state', 'en');
    expect(out.colors.A).toBe('#e34948');
    expect(out.colors.B).toBe('#1baf7a');
    expect(out.legend[0].label).toBe('To do');
  });

  it('colours by the first tag, matched by name, using the tag colour when it has one', () => {
    const b = colouredBoard();
    const out = M.colorRows(M.mapBoard(b).rows, b, 'tag', 'fr');
    expect(out.colors.B).toBe('#123456');
    expect(out.colors.A).not.toBe('#123456'); // premier tag : Doc (casse libre), couleur de la palette
    expect(out.colors.C).not.toBe('#a5adba'); // tag absent de l'onglet Tags : coloré quand même
    expect(out.legend.map(l => l.label)).toEqual(['Infra', 'Doc', 'Hors liste', 'Aucun', 'Tâches parentes']);
  });

  it('passes a parent\'s tag down to untagged subtasks, and colours the tagged parent', () => {
    const base = board();
    const tags = [{ id: 'G1', name: 'Infra', color: '#123456' }];
    const tasks = base.tasks.map(x => (x.id === 'T' ? { ...x, tags: ['infra'] } : x));
    const out = M.colorRows(M.mapBoard({ ...base, tasks, tags }).rows, { ...base, tasks, tags }, 'tag', 'fr');
    expect(out.colors.T).toBe('#123456');
    expect(out.colors.A).toBe('#123456');
    expect(out.colors.C).toBe('#123456');
    expect(out.colors.L).toBe('#44546f'); // lot sans tag : gris foncé des parents
    expect(out.colors.R).toBe('#a5adba');
  });

  it('colours by first owner, one colour per person', () => {
    const b = colouredBoard();
    const out = M.colorRows(M.mapBoard(b).rows, b, 'owner', 'fr');
    expect(out.colors.A).not.toBe(out.colors.B);
    expect(out.colors.C).toBe('#a5adba');
  });
});

describe('versionBoard (version figée affichée dans le Gantt)', () => {
  const live = { today: '2026-03-01', maxDepth: 6, project: { workingDays: [1, 2, 3, 4, 5] }, tags: [], tasks: [], rollups: {} };
  const frozen = {
    version: { id: 'V2', name: 'COPIL', parentId: 'V1', frozenAt: '2026-02-01T10:00:00', frozenBy: 'a@b.c', note: '', taskCount: 4 },
    tasks: [
      { id: 'L', title: 'Lot', parentId: '', start: '2026-03-02', end: '2026-03-13', progress: 40, milestone: false, dependencies: [], order: 1 },
      { id: 'B', title: 'B', parentId: 'L', start: '2026-03-09', end: '2026-03-13', progress: 0, milestone: false, dependencies: ['A'], order: 2 },
      { id: 'A', title: 'A', parentId: 'L', start: '2026-03-02', end: '2026-03-06', progress: 80, milestone: false, dependencies: [], order: 1 },
      { id: 'J', title: 'Jalon', parentId: '', start: '2026-03-13', end: '2026-03-13', progress: 0, milestone: true, dependencies: ['B:FF'], order: 2 }
    ]
  };

  it('montre les dates figées, parents compris, dans l\'ordre figé, avec les liens', () => {
    const mapped = M.mapBoard(M.versionBoard(frozen, live));
    expect(mapped.rows.map(r => r.id)).toEqual(['L', 'A', 'B', 'J']);
    const lot = mapped.rows[0];
    expect(lot.kind).toBe('parent');
    expect(lot.start).toBe('2026-03-02');
    expect(lot.progress).toBe(40);
    expect(mapped.rows[3].kind).toBe('milestone');
    expect(mapped.links.map(l => l.id).sort()).toEqual(['A__B', 'B__J']);
  });

  it('garde l\'ordre de l\'onglet pour une version figée sans ordre (avant le modèle v9)', () => {
    const old = { version: frozen.version, tasks: frozen.tasks.map(t => ({ ...t, order: null, dependencies: [] })) };
    const mapped = M.mapBoard(M.versionBoard(old, live));
    expect(mapped.rows.map(r => r.id)).toEqual(['L', 'B', 'A', 'J']);
    expect(mapped.links).toEqual([]);
  });

  it('compare deux versions : écart de la seconde par rapport à la première', () => {
    const v1 = frozen.tasks.map(t => ({ ...t }));
    const v2 = { version: frozen.version, tasks: frozen.tasks.map(t => (t.id === 'B' || t.id === 'J' ? { ...t, end: '2026-03-17', start: t.id === 'J' ? '2026-03-17' : t.start } : t)) };
    const drift = M.computeDrift(M.mapBoard(M.versionBoard(v2, live)).rows, v1);
    expect(drift.byTask.B.endShift).toBe(4);
    expect(drift.byTask.A.status).toBe('same');
    expect(drift.summary.endShift).toBe(4);
  });
});

describe('compareEntries (liste des différences)', () => {
  const live = { today: '2026-03-01', maxDepth: 6, project: { workingDays: [1, 2, 3, 4, 5] }, tags: [], tasks: [], rollups: {} };
  const t = (id: string, parentId: string, start: string, end: string, order: number) =>
    ({ id, title: id, parentId, start, end, progress: 0, milestone: false, dependencies: [], order });
  const v = (tasks: unknown[]) => ({ version: { id: 'V', name: 'V' }, tasks });
  const base = [t('L', '', '2026-03-02', '2026-03-13', 1), t('A', 'L', '2026-03-02', '2026-03-06', 1), t('B', 'L', '2026-03-09', '2026-03-13', 2), t('X', '', '2026-03-02', '2026-03-03', 3)];
  const target = [t('L', '', '2026-03-02', '2026-03-16', 1), t('A', 'L', '2026-03-02', '2026-03-06', 1), t('B', '', '2026-03-09', '2026-03-16', 2), t('N', 'L', '2026-03-02', '2026-03-02', 3)];

  it('marque ≠, >, <, ⇅ et ne liste les identiques qu\'avec « tout lister »', () => {
    const rows = M.mapBoard(M.versionBoard(v(target), live)).rows;
    const res = M.compareEntries(rows, base, false);
    const by = Object.fromEntries(res.entries.map(e => [e.id, e]));
    expect(by.A).toBeUndefined();
    expect(by.B.kind).toBe('changed');
    expect(by.B.reparented).toBe(true);
    expect(by.B.endShift).toBe(3);
    expect(by.N.kind).toBe('target');
    expect(by.X.kind).toBe('base');
    expect(res.entries[res.entries.length - 1].id).toBe('X');
    expect(M.compareEntries(rows, base, true).entries.find(e => e.id === 'A')!.kind).toBe('same');
  });

  it('prend le planning courant comme Base ou Cible', () => {
    const board = { ...live, tasks: [{ id: 'A', parentId: '', title: 'A', inPlanning: true, start: '2026-03-02', end: '2026-03-06', order: 1, milestone: false }] };
    const asBase = M.baselineFromBoard(board);
    expect(asBase).toEqual([{ id: 'A', title: 'A', parentId: '', start: '2026-03-02', end: '2026-03-06', progress: 0, milestone: false }]);
    const rows = M.mapBoard(M.versionBoard(v([t('A', '', '2026-03-02', '2026-03-09', 1)]), live)).rows;
    expect(M.compareEntries(rows, asBase, false).entries[0].endShift).toBe(3);
  });
});

describe('slipEntries (onglet Glissements)', () => {
  const live = { today: '2026-03-01', maxDepth: 6, project: { workingDays: [1, 2, 3, 4, 5] }, tags: [], tasks: [], rollups: {} };
  const t = (id: string, parentId: string, start: string, end: string, deps: string[] = []) =>
    ({ id, title: id, parentId, start, end, progress: 0, milestone: false, dependencies: deps, order: 0 });
  const v = (tasks: unknown[]) => ({ version: { id: 'V', name: 'V' }, tasks });
  // A pousse B (fin → début) ; B a aussi pris 2 jours de plus ; C glisse seul ; L est un lot.
  const base = [t('L', '', '2026-03-02', '2026-03-20'), t('A', 'L', '2026-03-02', '2026-03-06'), t('B', 'L', '2026-03-09', '2026-03-13', ['A']),
    t('C', 'L', '2026-03-02', '2026-03-03'), t('D', 'L', '2026-03-02', '2026-03-03')];
  const now = [t('L', '', '2026-03-02', '2026-03-27'), t('A', 'L', '2026-03-02', '2026-03-11'), t('B', 'L', '2026-03-14', '2026-03-20', ['A']),
    t('C', 'L', '2026-03-02', '2026-03-04'), t('D', 'L', '2026-03-02', '2026-03-02')];

  it('sépare la part subie de la part propre et trie par part propre', () => {
    const res = M.slipEntries(M.mapBoard(M.versionBoard(v(now), live)), base);
    const by = Object.fromEntries(res.entries.map(e => [e.id, e]));
    expect(by.L).toBeUndefined(); // un lot n'est pas listé
    expect(by.D).toBeUndefined(); // en avance
    expect(by.A).toMatchObject({ endShift: 5, own: 5, inherited: 0, pushedBy: '' });
    expect(by.B).toMatchObject({ endShift: 7, inherited: 5, own: 2, pushedBy: 'A' });
    expect(by.C).toMatchObject({ endShift: 1, own: 1, inherited: 0 });
    expect(res.entries.map(e => e.id)).toEqual(['A', 'B', 'C']);
    expect(res.summary).toMatchObject({ slipped: 3, own: 8, inherited: 5 });
  });

  it('ne compte jamais plus de subi que le retard de fin', () => {
    const shifted = [t('A', '', '2026-03-02', '2026-03-11'), t('B', '', '2026-03-12', '2026-03-14', ['A'])];
    const res = M.slipEntries(M.mapBoard(M.versionBoard(v(shifted), live)), [t('A', '', '2026-03-02', '2026-03-06'), t('B', '', '2026-03-09', '2026-03-13', ['A'])]);
    expect(res.entries.find(e => e.id === 'B')).toMatchObject({ endShift: 1, inherited: 1, own: 0 });
  });
});
