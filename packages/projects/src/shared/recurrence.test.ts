import { describe, it, expect } from 'vitest';
import { nextDueDate, planNextOccurrences, recurrenceStep } from './recurrence';

describe('recurrenceStep', () => {
  it('only Daily, Weekly and Monthly repeat', () => {
    expect(recurrenceStep('Weekly')).toBe('Weekly');
    expect(recurrenceStep('One-off')).toBeNull();
    expect(recurrenceStep('Recurring')).toBeNull();
    expect(recurrenceStep('')).toBeNull();
  });
});

describe('nextDueDate', () => {
  it('adds a week from the due date', () => {
    expect(nextDueDate('Weekly', '2026-10-12', '2026-10-12')).toBe('2026-10-19');
  });
  it('skips occurrences already past when done late', () => {
    expect(nextDueDate('Weekly', '2026-09-28', '2026-10-14')).toBe('2026-10-19');
  });
  it('moves at least one step when done ahead of the due date', () => {
    expect(nextDueDate('Weekly', '2026-10-19', '2026-10-12')).toBe('2026-10-26');
    expect(nextDueDate('Monthly', '2026-11-30', '2026-10-12')).toBe('2026-12-30');
  });
  it('starts from today without a due date', () => {
    expect(nextDueDate('Weekly', '', '2026-10-14')).toBe('2026-10-21');
  });
  it('Daily skips the weekend', () => {
    expect(nextDueDate('Daily', '2026-10-16', '2026-10-16')).toBe('2026-10-19');
  });
  it('Monthly keeps the day, clamped to short months', () => {
    expect(nextDueDate('Monthly', '2026-01-31', '2026-01-31')).toBe('2026-02-28');
    expect(nextDueDate('Monthly', '2026-01-31', '2026-03-01')).toBe('2026-03-31');
  });
  it('reads a date cell rendered as long text', () => {
    expect(nextDueDate('Weekly', 'Mon Oct 12 2026 00:00:00 GMT+0200 (heure d’été d’Europe centrale)', '2026-10-12')).toBe('2026-10-19');
  });
  it('returns empty for a non repeating frequency', () => {
    expect(nextDueDate('One-off', '2026-10-12', '2026-10-12')).toBe('');
  });
});

describe('planNextOccurrences', () => {
  const done = { id: 'ACT-1', projectCode: 'PMO', description: 'Weekly report', frequency: 'Weekly', dueDate: '2026-10-12', done: true };
  it('plans the next occurrence', () => {
    expect(planNextOccurrences([done], [done], '2026-10-12')).toEqual([{ fromId: 'ACT-1', dueDate: '2026-10-19' }]);
  });
  it('does not recreate an occurrence already open', () => {
    const open = { ...done, id: 'ACT-2', dueDate: '2026-10-19', done: false };
    expect(planNextOccurrences([done], [done, open], '2026-10-12')).toEqual([]);
  });
  it('ignores non repeating actions', () => {
    expect(planNextOccurrences([{ ...done, frequency: 'One-off' }], [], '2026-10-12')).toEqual([]);
  });
});
