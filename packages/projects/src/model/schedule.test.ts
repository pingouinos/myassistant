import { describe, expect, it } from 'vitest';
import { absorbMove, cascade, placeByDuration, wouldCycle } from './schedule';
import { formatDep, normalizeDeps, parseDep } from './deps';

function t(id: string, start: string, end: string, extra: Record<string, unknown> = {}) {
  return { id, parentId: '', inPlanning: true, start, end, milestone: false, dependencies: [] as string[], locked: false, ...extra };
}

describe('dependency tokens', () => {
  it('reads the original plain ids as finish-to-start links', () => {
    expect(parseDep('T-1')).toEqual({ id: 'T-1', type: 'FS', lag: 0 });
    expect(parseDep('T-1:SS+3')).toEqual({ id: 'T-1', type: 'SS', lag: 3 });
    expect(parseDep('T-1:FF-2')).toEqual({ id: 'T-1', type: 'FF', lag: -2 });
    expect(formatDep({ id: 'T-1', type: 'FS', lag: 0 })).toBe('T-1');
    expect(formatDep({ id: 'T-1', type: 'SF', lag: 1 })).toBe('T-1:SF+1');
    expect(normalizeDeps(['T-1', 'T-1:SS', ' T-2:FS+0 ', '', 'T-3'], 'T-3')).toEqual(['T-1', 'T-2']);
  });
});

describe('cascade', () => {
  it('moves the dependent tasks both ways, keeping their length', () => {
    const tasks = [
      t('A', '2026-10-05', '2026-10-12'),
      t('B', '2026-10-10', '2026-10-14', { dependencies: ['A'] }),
      t('C', '2026-10-15', '2026-10-15', { dependencies: ['B'] }),
      t('D', '2026-11-30', '2026-12-01', { dependencies: ['A'] })
    ];
    expect(cascade(tasks, ['A'], false)).toEqual([
      { id: 'B', start: '2026-10-13', end: '2026-10-17' },
      { id: 'D', start: '2026-10-13', end: '2026-10-14' },
      { id: 'C', start: '2026-10-18', end: '2026-10-18' }
    ]);
  });

  it('applies the four link types and their lags', () => {
    const a = t('A', '2026-10-05', '2026-10-09');
    const at = (dep: string) => cascade([a, t('X', '2026-01-01', '2026-01-03', { dependencies: [dep] })], ['X'], true)[0];
    expect(at('A')).toEqual({ id: 'X', start: '2026-10-10', end: '2026-10-12' });
    expect(at('A:FS+2')).toEqual({ id: 'X', start: '2026-10-12', end: '2026-10-14' });
    expect(at('A:FS-1')).toEqual({ id: 'X', start: '2026-10-09', end: '2026-10-11' });
    expect(at('A:SS')).toEqual({ id: 'X', start: '2026-10-05', end: '2026-10-07' });
    expect(at('A:SS+1')).toEqual({ id: 'X', start: '2026-10-06', end: '2026-10-08' });
    expect(at('A:FF')).toEqual({ id: 'X', start: '2026-10-07', end: '2026-10-09' });
    expect(at('A:SF')).toEqual({ id: 'X', start: '2026-10-02', end: '2026-10-04' });
  });

  it('takes the latest of several links', () => {
    const tasks = [
      t('A', '2026-10-01', '2026-10-02'),
      t('B', '2026-10-01', '2026-10-20'),
      t('X', '2026-01-01', '2026-01-01', { dependencies: ['A:FS+5', 'B:SS+3'] })
    ];
    expect(cascade(tasks, ['X'], true)).toEqual([{ id: 'X', start: '2026-10-08', end: '2026-10-08' }]);
  });

  it('never moves a locked task, a parent, nor a task without dated predecessor', () => {
    const tasks = [
      t('A', '2026-10-01', '2026-10-02'),
      t('M', '2026-10-02', '2026-10-02', { dependencies: ['A'], milestone: true, locked: true }),
      t('P', '', '', { dependencies: ['A'] }),
      t('P1', '2026-10-01', '2026-10-03', { parentId: 'P' }),
      t('U', '', ''),
      t('V', '2026-12-01', '2026-12-02', { dependencies: ['U'] })
    ];
    expect(cascade(tasks, ['A', 'U'], false)).toEqual([]);
  });

  it('follows a parent whose rolled-up dates move', () => {
    const tasks = [
      t('L', '', ''),
      t('L1', '2026-10-01', '2026-10-09', { parentId: 'L' }),
      t('N', '2026-10-10', '2026-10-11', { dependencies: ['L'] })
    ];
    tasks[1].end = '2026-10-12';
    expect(cascade(tasks, ['L1'], false)).toEqual([{ id: 'N', start: '2026-10-13', end: '2026-10-14' }]);
  });

  it('moves the task itself only when asked', () => {
    const tasks = [t('A', '2026-10-01', '2026-10-05'), t('B', '2026-10-03', '2026-10-04', { dependencies: ['A'] })];
    expect(cascade(tasks, ['B'], false)).toEqual([]);
    expect(cascade(tasks, ['B'], true)).toEqual([{ id: 'B', start: '2026-10-06', end: '2026-10-07' }]);
  });
});

describe('milestones (0 day, like MS Project)', () => {
  it('sits on the finish day of a finish-to-start predecessor, and its successors start the day after', () => {
    const tasks = [
      t('A', '2026-10-05', '2026-10-09'),
      t('M', '2026-10-01', '2026-10-01', { dependencies: ['A'], milestone: true }),
      t('N', '2026-10-01', '2026-10-01', { dependencies: ['A:FS+2'], milestone: true }),
      t('B', '2026-10-01', '2026-10-02', { dependencies: ['M'] })
    ];
    expect(cascade(tasks, ['A'], false)).toEqual([
      { id: 'M', start: '2026-10-09', end: '2026-10-09' },
      { id: 'N', start: '2026-10-11', end: '2026-10-11' },
      { id: 'B', start: '2026-10-10', end: '2026-10-11' }
    ]);
  });

  it('is placed without a duration, and a manual move keeps it there through the lag', () => {
    const tasks = [t('A', '2026-10-05', '2026-10-09')];
    expect(placeByDuration(tasks, ['A'], 1, '2026-10-01', true)).toEqual({ start: '2026-10-09', end: '2026-10-09' });
    expect(absorbMove(tasks, 'M', '2026-10-12', '2026-10-12', ['A'], true)).toEqual(['A:FS+3']);
  });
});

describe('placeByDuration', () => {
  it('starts as soon as its links allow, for the given calendar days', () => {
    const tasks = [
      t('A', '2026-10-05', '2026-10-12'),
      t('L', '', ''),
      t('L1', '2026-10-01', '2026-10-14', { parentId: 'L' })
    ];
    expect(placeByDuration(tasks, ['A'], 3, '2026-10-01')).toEqual({ start: '2026-10-13', end: '2026-10-15' });
    expect(placeByDuration(tasks, ['A', 'L'], 1, '2026-10-01')).toEqual({ start: '2026-10-15', end: '2026-10-15' });
    expect(placeByDuration(tasks, ['A:FF'], 3, '2026-10-01')).toEqual({ start: '2026-10-10', end: '2026-10-12' });
  });

  it('falls back to the given day without a dated predecessor', () => {
    expect(placeByDuration([t('A', '', '')], ['A', 'X'], 2, '2026-10-24')).toEqual({ start: '2026-10-24', end: '2026-10-25' });
  });
});

describe('absorbMove', () => {
  it('turns a manual move of a linked task into a lag on the link that holds it', () => {
    const tasks = [t('A', '2026-10-01', '2026-10-05'), t('B', '2026-10-01', '2026-10-10'), t('X', '2026-10-06', '2026-10-07')];
    expect(absorbMove(tasks, 'X', '2026-10-09', '2026-10-10', ['A', 'B:SS'])).toEqual(['A:FS+3', 'B:SS']);
    expect(absorbMove(tasks, 'X', '2026-10-04', '2026-10-05', ['A'])).toEqual(['A:FS-2']);
    expect(absorbMove(tasks, 'X', '2026-10-06', '2026-10-07', ['A'])).toBeNull();
    expect(absorbMove(tasks, 'X', '2026-10-06', '2026-10-07', [])).toBeNull();
  });
});

describe('wouldCycle', () => {
  it('spots a link that loops back', () => {
    const tasks = [{ id: 'A', dependencies: [] }, { id: 'B', dependencies: ['A:SS'] }, { id: 'C', dependencies: ['B'] }];
    expect(wouldCycle(tasks, 'C', 'A')).toBe(true);
    expect(wouldCycle(tasks, 'A', 'C')).toBe(false);
    expect(wouldCycle(tasks, 'A', 'A')).toBe(true);
  });
});
