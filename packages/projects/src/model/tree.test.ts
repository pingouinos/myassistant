import { describe, expect, it } from 'vitest';
import {
  TaskNode,
  buildTree,
  breadcrumb,
  canMove,
  defaultInPlanning,
  depthOf,
  MAX_DEPTH,
  onChildAdded,
  planningChanges,
  rollup,
  suggestClose
} from './tree';

function task(id: string, parentId = '', extra: Partial<TaskNode> = {}): TaskNode {
  return { id, parentId, title: id, done: false, inPlanning: true, start: '', end: '', progress: 0, ...extra };
}

// lot › tâche › sous-tâche › action
const chain = () => [task('lot'), task('t', 'lot'), task('st', 't'), task('a', 'st')];

describe('buildTree', () => {
  it('moves orphans and loops to the root instead of losing them', () => {
    const tree = buildTree([task('a', 'missing'), task('b', 'c'), task('c', 'b'), task('d', 'a')]);
    expect(tree.roots.map(t => t.id).sort()).toEqual(['a', 'b', 'c']);
    expect(depthOf(tree, 'd')).toBe(2);
  });

  it('gives the breadcrumb shown on a Kanban card', () => {
    const tree = buildTree(chain());
    expect(breadcrumb(tree, 'a')).toBe('lot › t › st');
    expect(breadcrumb(tree, 'lot')).toBe('');
  });
});

describe('canMove', () => {
  it('allows MAX_DEPTH levels and refuses one more', () => {
    expect(MAX_DEPTH).toBe(6);
    const tree = buildTree([...chain(), task('a5', 'a'), task('a6', 'a5'), task('x')]);
    expect(depthOf(tree, 'a6')).toBe(6);
    expect(canMove(tree, 'x', 'a5')).toEqual({ ok: true });
    expect(canMove(tree, 'x', 'a6')).toEqual({ ok: false, reason: 'depth' });
  });

  it('counts the whole branch being moved', () => {
    // lot › t › st › a (4 niveaux) sous lot2 › t2 › t3 : 3 + 4 = 7, un de trop.
    const tree = buildTree([...chain(), task('lot2'), task('t2', 'lot2'), task('t3', 't2')]);
    expect(canMove(tree, 'lot', 't2')).toEqual({ ok: true });
    expect(canMove(tree, 'lot', 't3')).toEqual({ ok: false, reason: 'depth' });
  });

  it('refuses moving under itself or a descendant', () => {
    const tree = buildTree(chain());
    expect(canMove(tree, 't', 't')).toEqual({ ok: false, reason: 'self' });
    expect(canMove(tree, 't', 'a')).toEqual({ ok: false, reason: 'descendant' });
    expect(canMove(tree, 't', '')).toEqual({ ok: true });
  });
});

describe('Au planning', () => {
  it('defaults from where the task is created, or from its parent', () => {
    expect(defaultInPlanning('gantt')).toBe(true);
    expect(defaultInPlanning('kanban')).toBe(false);
    expect(defaultInPlanning('gtasks')).toBe(false);
    expect(defaultInPlanning('kanban', task('p'))).toBe(true);
    expect(defaultInPlanning('gantt', task('p', '', { inPlanning: false }))).toBe(false);
  });

  it('checking a task checks its ancestors', () => {
    const tree = buildTree([task('lot', '', { inPlanning: false }), task('t', 'lot', { inPlanning: false }), task('a', 't', { inPlanning: false })]);
    expect(planningChanges(tree, 'a', true).map(c => c.id)).toEqual(['a', 't', 'lot']);
  });

  it('unchecking a task unchecks its descendants only', () => {
    const tree = buildTree([...chain(), task('lot-sibling', 'lot')]);
    expect(planningChanges(tree, 't', false).map(c => c.id)).toEqual(['t', 'st', 'a']);
  });

  it('a planned child pulls its parent into the planning', () => {
    const tree = buildTree([task('p', '', { inPlanning: false })]);
    expect(onChildAdded(tree, 'p', task('c', 'p'))).toEqual([{ id: 'p', inPlanning: true }]);
    expect(onChildAdded(tree, 'p', task('c', 'p', { inPlanning: false }))).toEqual([]);
  });
});

describe('rollup', () => {
  const today = '2026-10-16';

  it('takes dates and duration-weighted progress from planned children only', () => {
    const tree = buildTree([
      task('lot'),
      task('t1', 'lot', { start: '2026-10-01', end: '2026-10-10', progress: 100 }),
      task('t2', 'lot', { start: '2026-10-11', end: '2026-10-30', progress: 0 }),
      task('off', 'lot', { inPlanning: false, start: '2026-09-01', end: '2026-12-31' })
    ]);
    const r = rollup(tree, 'lot', today);
    expect(r.start).toBe('2026-10-01');
    expect(r.end).toBe('2026-10-30');
    expect(r.progress).toBe(33); // 10 jours à 100 % sur 30
  });

  it('counts open children outside the planning, and the late ones', () => {
    const tree = buildTree([
      task('lot'),
      task('t1', 'lot', { start: '2026-10-01', end: '2026-10-10' }),
      task('a1', 't1', { inPlanning: false, end: '2026-10-01' }),
      task('a2', 't1', { inPlanning: false }),
      task('a3', 't1', { inPlanning: false, done: true, end: '2026-10-01' })
    ]);
    const r = rollup(tree, 'lot', today);
    expect(r.openOutside).toBe(2);
    expect(r.lateOutside).toBe(1);
    expect(r.start).toBe('2026-10-01');
  });

  it('keeps a leaf as entered, and a done leaf at 100 %', () => {
    const tree = buildTree([task('a', '', { start: '2026-10-01', end: '2026-10-02', progress: 40, done: true })]);
    expect(rollup(tree, 'a', today)).toMatchObject({ start: '2026-10-01', end: '2026-10-02', progress: 100 });
  });

  it('rolls up through several levels', () => {
    const tree = buildTree([
      task('lot'),
      task('t', 'lot'),
      task('st', 't', { start: '2026-11-01', end: '2026-11-05', progress: 50 })
    ]);
    expect(rollup(tree, 'lot', today)).toMatchObject({ start: '2026-11-01', end: '2026-11-05', progress: 50 });
  });
});

describe('suggestClose', () => {
  it('proposes closing a parent once all its children are done, never computes it', () => {
    const tree = buildTree([task('p'), task('c1', 'p', { done: true }), task('c2', 'p', { done: true })]);
    expect(suggestClose(tree, 'p')).toBe(true);
    const open = buildTree([task('p'), task('c1', 'p', { done: true }), task('c2', 'p')]);
    expect(suggestClose(open, 'p')).toBe(false);
    expect(suggestClose(buildTree([task('leaf')]), 'leaf')).toBe(false);
  });
});
