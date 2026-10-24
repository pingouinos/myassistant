import { describe, expect, it } from 'vitest';
import { cascade, placeByDuration } from './schedule';

function t(id: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  return { id, parentId: '', inPlanning: true, start, end, milestone: false, dependencies: [] as string[], locked: false, ...extra };
}

describe('cascade', () => {
  it('pushes the dependent tasks forward, keeping their length', () => {
    const tasks = [
      t('A', '2026-10-05', '2026-10-12'),
      t('B', '2026-10-10', '2026-10-14', { dependencies: ['A'] }),
      t('C', '2026-10-15', '2026-10-15', { dependencies: ['B'] }),
      t('D', '2026-11-30', '2026-12-01', { dependencies: ['A'] })
    ];
    expect(cascade(tasks, ['A'], false)).toEqual([
      { id: 'B', start: '2026-10-13', end: '2026-10-17' },
      { id: 'C', start: '2026-10-18', end: '2026-10-18' }
    ]);
  });

  it('never pulls a task earlier, nor moves a locked one or a parent', () => {
    const tasks = [
      t('A', '2026-10-01', '2026-10-02'),
      t('B', '2026-10-20', '2026-10-21', { dependencies: ['A'] }),
      t('M', '2026-10-02', '2026-10-02', { dependencies: ['A'], milestone: true, locked: true }),
      t('P', '', '', { dependencies: ['A'] }),
      t('P1', '2026-10-01', '2026-10-03', { parentId: 'P' })
    ];
    expect(cascade(tasks, ['A'], false)).toEqual([]);
  });

  it('follows a parent whose rolled-up end moves', () => {
    const tasks = [
      t('L', '', ''),
      t('L1', '2026-10-01', '2026-10-09', { parentId: 'L' }),
      t('N', '2026-10-10', '2026-10-11', { dependencies: ['L'] })
    ];
    tasks[1].end = '2026-10-12';
    expect(cascade(tasks, ['L1'], false)).toEqual([{ id: 'N', start: '2026-10-13', end: '2026-10-14' }]);
  });

  it('moves the task itself when asked (new link, unlocked)', () => {
    const tasks = [t('A', '2026-10-01', '2026-10-05'), t('B', '2026-10-03', '2026-10-04', { dependencies: ['A'] })];
    expect(cascade(tasks, ['B'], false)).toEqual([]);
    expect(cascade(tasks, ['B'], true)).toEqual([{ id: 'B', start: '2026-10-06', end: '2026-10-07' }]);
  });
});

describe('placeByDuration', () => {
  it('starts the day after the latest predecessor, for the given calendar days', () => {
    const tasks = [
      t('A', '2026-10-05', '2026-10-12'),
      t('L', '', ''),
      t('L1', '2026-10-01', '2026-10-14', { parentId: 'L' })
    ];
    expect(placeByDuration(tasks, ['A'], 3, '2026-10-01')).toEqual({ start: '2026-10-13', end: '2026-10-15' });
    expect(placeByDuration(tasks, ['A', 'L'], 1, '2026-10-01')).toEqual({ start: '2026-10-15', end: '2026-10-15' });
  });

  it('falls back to the given day without a dated predecessor', () => {
    expect(placeByDuration([t('A', '', '')], ['A', 'X'], 2, '2026-10-24')).toEqual({ start: '2026-10-24', end: '2026-10-25' });
  });
});
