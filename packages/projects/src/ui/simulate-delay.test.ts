import { describe, expect, it } from 'vitest';
// Simulation d'un retard (vue Graphe) : partie pure de gantt.js, comparée au
// recalage du serveur (model/schedule.ts) pour qu'ils ne divergent pas.
import './gantt.js';
import { cascade } from '../model/schedule';
import { workCalendar } from '../model/calendar';
import type { TaskPayload } from '../model/task';

interface Moved { start: string; end: string; before: { start: string; end: string }; shift: number }
interface Sim {
  board: { tasks: Array<{ id: string; start: string; end: string }>; rollups: Record<string, { start: string; end: string }> };
  moved: Record<string, Moved>;
  endBefore: string;
  endAfter: string;
  endShift: number;
  milestones: Array<{ id: string; title: string; before: string; after: string; shift: number }>;
  conflicts: string[];
}
const M = (globalThis as unknown as { ProjectsGanttMap: { simulateDelay(board: unknown, id: string, days: number): Sim | null } }).ProjectsGanttMap;

type T = { id: string; parentId: string; title: string; inPlanning: boolean; start: string; end: string; milestone: boolean; locked: boolean; dependencies: string[] };
function t(id: string, start: string, end: string, deps: string[] = [], extra: Partial<T> = {}): T {
  return { id, parentId: '', title: id, inPlanning: true, start, end, milestone: false, locked: false, dependencies: deps, ...extra };
}
const WEEK = [1, 2, 3, 4, 5];
const board = (tasks: T[], workingDays: number[] = WEEK) => ({ project: { code: 'P', workingDays }, tasks, rollups: {} });

describe('simulateDelay', () => {
  // Lundi 2 mars 2026 : A (lun-mer) → B (jeu-ven) → J (jalon) ; C sans lien.
  const plan = () => [
    t('A', '2026-03-02', '2026-03-04'),
    t('B', '2026-03-05', '2026-03-06', ['A']),
    t('J', '2026-03-06', '2026-03-06', ['B'], { milestone: true }),
    t('C', '2026-03-02', '2026-03-13')
  ];

  it('décale la tâche et ses suivantes en jours travaillés, sans toucher au board', () => {
    const b = board(plan());
    const sim = M.simulateDelay(b, 'A', 2) as Sim;
    expect(sim.moved.A).toMatchObject({ start: '2026-03-04', end: '2026-03-06', shift: 2 });
    expect(sim.moved.B).toMatchObject({ start: '2026-03-09', end: '2026-03-10', shift: 2 }); // week-end sauté
    expect(sim.moved.J).toMatchObject({ start: '2026-03-10', end: '2026-03-10', shift: 2 });
    expect(sim.moved.C).toBeUndefined();
    expect(sim.milestones).toEqual([{ id: 'J', title: 'J', before: '2026-03-06', after: '2026-03-10', shift: 2 }]);
    expect(b.tasks[0].start).toBe('2026-03-02');
    expect(sim.board.tasks.find(x => x.id === 'B')).toMatchObject({ start: '2026-03-09', end: '2026-03-10' });
  });

  it('donne la fin du projet avant et après', () => {
    const sim = M.simulateDelay(board(plan()), 'A', 2) as Sim;
    expect(sim).toMatchObject({ endBefore: '2026-03-13', endAfter: '2026-03-13', endShift: 0 }); // C finit plus tard
    const late = M.simulateDelay(board(plan()), 'A', 10) as Sim;
    expect(late).toMatchObject({ endBefore: '2026-03-13', endAfter: '2026-03-20', endShift: 5 });
  });

  it('une tâche verrouillée ne bouge pas mais passe en conflit', () => {
    const tasks = plan();
    tasks[1].locked = true;
    const sim = M.simulateDelay(board(tasks), 'A', 2) as Sim;
    expect(sim.moved.B).toBeUndefined();
    expect(sim.conflicts).toEqual(['B']);
  });

  it('suit les liens posés sur une tâche parente et met à jour son cumul', () => {
    const tasks = [
      t('L', '', ''),
      t('A', '2026-03-02', '2026-03-04', [], { parentId: 'L' }),
      t('B', '2026-03-05', '2026-03-06', ['L'])
    ];
    const sim = M.simulateDelay(board(tasks), 'A', 1) as Sim;
    expect(sim.moved.B).toMatchObject({ start: '2026-03-06', end: '2026-03-09' });
    expect(sim.board.rollups.L).toMatchObject({ start: '2026-03-03', end: '2026-03-05' });
  });

  it('refuse une tâche parente, non datée ou hors planning', () => {
    const tasks = [t('L', '', ''), t('A', '2026-03-02', '2026-03-04', [], { parentId: 'L' }), t('U', '', ''), t('H', '2026-03-02', '2026-03-02', [], { inPlanning: false })];
    expect(M.simulateDelay(board(tasks), 'L', 1)).toBeNull();
    expect(M.simulateDelay(board(tasks), 'U', 1)).toBeNull();
    expect(M.simulateDelay(board(tasks), 'H', 1)).toBeNull();
  });

  it('ne boucle pas sur des liens en boucle ni sur des parents en boucle', () => {
    const loop = [t('A', '2026-03-02', '2026-03-02', ['B']), t('B', '2026-03-03', '2026-03-03', ['A'])];
    expect(M.simulateDelay(board(loop), 'A', 3)).not.toBeNull();
    const parents = [t('A', '2026-03-02', '2026-03-02', [], { parentId: 'B' }), t('B', '2026-03-03', '2026-03-03', ['A'], { parentId: 'A' })];
    expect(() => M.simulateDelay(board(parents), 'A', 3)).not.toThrow();
  });

  it('donne les mêmes dates que le recalage du serveur', () => {
    const types = ['', ':SS', ':FF', ':SF', ':FS+2', ':SS-1', ':FF+1'];
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
    for (let round = 0; round < 40; round++) {
      const tasks: T[] = [];
      for (let i = 0; i < 12; i++) {
        const s = new Date(Date.UTC(2026, 2, 2 + rnd(30))).toISOString().slice(0, 10);
        const e = new Date(Date.parse(s + 'T00:00:00Z') + rnd(6) * 86400000).toISOString().slice(0, 10);
        const deps = i > 0 && rnd(3) ? [`T${rnd(i)}${types[rnd(types.length)]}`] : [];
        tasks.push(t(`T${i}`, s, e, deps, { milestone: rnd(8) === 0, locked: rnd(10) === 0 }));
      }
      const days = rnd(7) - 2;
      const id = `T${rnd(4)}`;
      const sim = M.simulateDelay(board(tasks, WEEK), id, days) as Sim;
      const seedNew = sim.moved[id] || { start: tasks.find(x => x.id === id)!.start, end: tasks.find(x => x.id === id)!.end };
      // Serveur : la tâche déplacée à la main, puis cascade de ses suivantes.
      const moved = tasks.map(x => x.id === id ? { ...x, start: seedNew.start, end: seedNew.end } : x);
      const expected = cascade(moved as unknown as TaskPayload[], [id], false, workCalendar(WEEK));
      const got = Object.entries(sim.moved).filter(([k]) => k !== id);
      const want = expected.filter(c => {
        const before = tasks.find(x => x.id === c.id)!;
        return c.start !== before.start || c.end !== before.end;
      });
      expect(Object.fromEntries(got.map(([k, v]) => [k, { start: v.start, end: v.end }]))).toEqual(
        Object.fromEntries(want.map(c => [c.id, { start: c.start, end: c.end }])));
    }
  });
});
