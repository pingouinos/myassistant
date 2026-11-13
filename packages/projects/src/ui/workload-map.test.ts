import { describe, expect, it } from 'vitest';
// Comme timeline.js, workload.js n'est pas un module : il expose sa partie pure sur l'objet global.
import './gantt.js';
import './workload.js';

interface Item { id: string; share: number | null; pct?: number | null }
interface Cell { effort: number; unestimated: number; items: Item[] }
interface Person { key: string; name: string; capacityPct: number; capacityDays: number; cells: Cell[]; overdue: Cell; unplanned: Cell; total: number }
interface Result { weeks: Array<{ start: string; week: number; current: boolean }>; perWeek: number; people: Person[] }

const W = (globalThis as unknown as {
  ProjectsWorkloadMap: { compute(tasks: unknown[], opts: unknown): Result; level(e: number, c: number): string; assignmentOf(t: unknown, key: string, owners: number, days: number): number | null; mondayOf(d: string): string; isoWeek(d: string): number };
}).ProjectsWorkloadMap;
const G = (globalThis as unknown as { ProjectsGanttMap: { workCalendar(d: number[]): unknown } }).ProjectsGanttMap;

const ANA = { name: 'Ana', email: 'ana@x.com' };
const BOB = { name: 'Bob', email: 'bob@x.com' };

function task(id: string, extra: Record<string, unknown> = {}) {
  return { id, parentId: '', title: id, state: 'Not started', owners: [ANA], start: '', end: '', due: '', milestone: false, series: null, effort: null, ...extra };
}

// Jeudi 12 novembre 2026 : semaine du lundi 9 (S46).
function run(tasks: unknown[], opts: Record<string, unknown> = {}) {
  return W.compute(tasks, { today: '2026-11-12', workingDays: [1, 2, 3, 4, 5], capacity: {}, weeks: 4, calendar: G.workCalendar, ...opts });
}

const person = (r: Result, key: string) => r.people.find(p => p.key === key) as Person;

describe('workload', () => {
  it('starts on the current week, numbered ISO', () => {
    expect(W.mondayOf('2026-11-12')).toBe('2026-11-09');
    expect(W.mondayOf('2026-11-15')).toBe('2026-11-09');
    expect(W.isoWeek('2026-11-09')).toBe(46);
    expect(W.isoWeek('2027-01-01')).toBe(53);
    const r = run([]);
    expect(r.weeks.map(w => w.start)).toEqual(['2026-11-09', '2026-11-16', '2026-11-23', '2026-11-30']);
    expect(r.weeks[0].current).toBe(true);
    expect(run([], { offset: 4 }).weeks[0]).toMatchObject({ start: '2026-12-07', current: false });
  });

  it('spreads the effort over the working days and between the owners', () => {
    // Du jeudi 12 au mercredi 18 : 5 jours travaillés, 10 j de charge, deux responsables.
    const r = run([task('A', { start: '2026-11-12', end: '2026-11-18', effort: 10, owners: [ANA, BOB] })]);
    const ana = person(r, 'ana@x.com');
    expect(ana.cells.map(c => c.effort)).toEqual([2, 3, 0, 0]);
    expect(person(r, 'bob@x.com').cells.map(c => c.effort)).toEqual([2, 3, 0, 0]);
    expect(ana.cells[0].items).toEqual([expect.objectContaining({ id: 'A', share: 2 })]);
    expect(ana.total).toBe(5);
  });

  it('counts only open leaf tasks that are neither milestones nor series rules', () => {
    const r = run([
      task('P', { start: '2026-11-09', end: '2026-11-13', effort: 50 }),
      task('C', { parentId: 'P', start: '2026-11-09', end: '2026-11-09', effort: 1 }),
      task('D', { start: '2026-11-09', end: '2026-11-09', effort: 1, state: 'Done' }),
      task('M', { start: '2026-11-10', end: '2026-11-10', milestone: true, effort: 1 }),
      task('S', { start: '2026-11-10', end: '2026-11-10', series: { pattern: 'weekly' }, effort: 1 })
    ]);
    expect(person(r, 'ana@x.com').cells[0]).toMatchObject({ effort: 1, items: [expect.objectContaining({ id: 'C' })] });
  });

  it('keeps tasks without effort apart, and uses the due date as a one-day task', () => {
    const r = run([task('A', { due: '2026-11-17' }), task('B', { due: '2026-11-17', effort: 0.5 })]);
    expect(person(r, 'ana@x.com').cells[1]).toMatchObject({ effort: 0.5, unestimated: 1 });
    expect(person(r, 'ana@x.com').cells[1].items.find(i => i.id === 'A')!.share).toBeNull();
  });

  it('puts overdue and undated tasks in their own columns', () => {
    const r = run([task('Late', { start: '2026-11-02', end: '2026-11-06', effort: 3 }), task('Free', { effort: 2 })]);
    const ana = person(r, 'ana@x.com');
    expect(ana.overdue).toMatchObject({ effort: 3, items: [expect.objectContaining({ id: 'Late' })] });
    expect(ana.unplanned).toMatchObject({ effort: 2, items: [expect.objectContaining({ id: 'Free' })] });
    expect(ana.cells.every(c => !c.items.length)).toBe(true);
  });

  it('ignores the part of a task outside the weeks shown', () => {
    // Du lundi 2 au vendredi 13 : 10 jours, la semaine du 2 est passée.
    const r = run([task('A', { start: '2026-11-02', end: '2026-11-13', effort: 10 })]);
    expect(person(r, 'ana@x.com').cells[0].effort).toBe(5);
    expect(person(r, 'ana@x.com').overdue.items).toEqual([]);
  });

  it('puts a task set on a weekend on the next working day', () => {
    const r = run([task('A', { start: '2026-11-14', end: '2026-11-15', effort: 1 })]);
    expect(person(r, 'ana@x.com').cells.map(c => c.effort)).toEqual([0, 1, 0, 0]);
  });

  it('applies each person\'s capacity and the project\'s working days', () => {
    const r = run([task('A', { due: '2026-11-10', effort: 1 })], { capacity: { 'ana@x.com': 50 }, workingDays: [1, 2, 3, 4] });
    expect(r.perWeek).toBe(4);
    expect(person(r, 'ana@x.com')).toMatchObject({ capacityPct: 50, capacityDays: 2 });
    expect(W.level(0, 2)).toBe('empty');
    expect(W.level(1.6, 2)).toBe('ok');
    expect(W.level(2, 2)).toBe('full');
    expect(W.level(2.5, 2)).toBe('over');
  });

  it('weighs each day by each owner\'s assignment, 100 % by default in the plan', () => {
    // Du lundi 9 au vendredi 20 : 10 jours travaillés.
    const r = run([
      task('Plan', { inPlanning: true, start: '2026-11-09', end: '2026-11-20', owners: [ANA, BOB], assignments: { 'bob@x.com': 20 } }),
      task('Action', { due: '2026-11-10', owners: [ANA] }),
      task('Set', { due: '2026-11-11', owners: [ANA], assignments: { 'ana@x.com': 50 } })
    ]);
    const ana = person(r, 'ana@x.com');
    expect(ana.cells[0]).toMatchObject({ effort: 5.5, unestimated: 1 });
    expect(ana.cells[0].items.find(i => i.id === 'Plan')).toMatchObject({ share: 5, pct: 100 });
    expect(person(r, 'bob@x.com').cells.map(c => c.effort)).toEqual([1, 1, 0, 0]);
    expect(person(r, 'bob@x.com').cells[0].items[0]).toMatchObject({ pct: 20 });
  });

  it('turns an older effort in days into equal shares, unless assignments are set', () => {
    expect(W.assignmentOf({ effort: 5, assignments: {} }, 'ana@x.com', 2, 5)).toBe(50);
    expect(W.assignmentOf({ effort: 5, assignments: { 'bob@x.com': 10 }, inPlanning: true }, 'ana@x.com', 2, 5)).toBe(100);
    expect(W.assignmentOf({ effort: null, assignments: {}, inPlanning: false }, 'ana@x.com', 1, 5)).toBeNull();
    expect(W.assignmentOf({ effort: null, assignments: { 'ana@x.com': 0 }, inPlanning: true }, 'ana@x.com', 1, 5)).toBe(0);
  });

  it('lists people by name, tasks without owner last, and follows the filters', () => {
    const r = run([
      task('A', { due: '2026-11-10', owners: [BOB] }),
      task('B', { due: '2026-11-10', owners: [] }),
      task('C', { due: '2026-11-10', owners: [ANA] }),
      task('D', { due: '2026-11-10', owners: [{ name: 'Zoé (presta)', email: '' }] })
    ]);
    expect(r.people.map(p => p.key)).toEqual(['ana@x.com', 'bob@x.com', 'zoé (presta)', '']);
    const kept = run([task('A', { due: '2026-11-10', owners: [BOB] }), task('C', { due: '2026-11-10' })], { keep: { C: true } });
    expect(kept.people.map(p => p.key)).toEqual(['ana@x.com']);
  });
});
