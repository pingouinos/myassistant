import { describe, expect, it } from 'vitest';
import { ALL_DAYS, workCalendar } from './calendar';
import { SeriesRule, beyondPushHorizon, normalizeRule, occurrenceDates, occurrenceEnd, planSeries } from './recurrence';

const WEEK = workCalendar([1, 2, 3, 4, 5]);
const rule = (r: Partial<SeriesRule>): SeriesRule => ({ pattern: 'Weekly', every: 1, days: [1], start: '2026-10-12', count: 3, until: '', duration: 1, ...r });

describe('occurrenceDates', () => {
  it('weekly: the ticked days, every N weeks, from the start', () => {
    expect(occurrenceDates(rule({ days: [1, 4], count: 4 }), WEEK)).toEqual(['2026-10-12', '2026-10-15', '2026-10-19', '2026-10-22']);
    expect(occurrenceDates(rule({ every: 2 }), WEEK)).toEqual(['2026-10-12', '2026-10-26', '2026-11-09']);
    // Début un mercredi : le lundi de cette semaine-là est déjà passé.
    expect(occurrenceDates(rule({ start: '2026-10-14', days: [1, 5] }), WEEK)).toEqual(['2026-10-16', '2026-10-19', '2026-10-23']);
  });
  it('daily: working days of the project', () => {
    expect(occurrenceDates(rule({ pattern: 'Daily', start: '2026-10-15', count: 4 }), WEEK)).toEqual(['2026-10-15', '2026-10-16', '2026-10-19', '2026-10-20']);
    expect(occurrenceDates(rule({ pattern: 'Daily', start: '2026-10-17', count: 2 }), ALL_DAYS)).toEqual(['2026-10-17', '2026-10-18']);
  });
  it('monthly: same day, last day of shorter months', () => {
    expect(occurrenceDates(rule({ pattern: 'Monthly', start: '2026-01-31', count: 3 }), ALL_DAYS)).toEqual(['2026-01-31', '2026-02-28', '2026-03-31']);
  });
  it('moves a non-working day to the next working day, without doubles', () => {
    expect(occurrenceDates(rule({ start: '2026-10-17', days: [6, 7, 1], count: 2 }), WEEK)).toEqual(['2026-10-19', '2026-10-26']);
    expect(occurrenceDates(rule({ pattern: 'Monthly', start: '2026-10-31', count: 2 }), WEEK)).toEqual(['2026-11-02', '2026-11-30']);
  });
    it('ends by a date', () => {
    expect(occurrenceDates(rule({ count: 0, until: '2026-10-26' }), WEEK)).toEqual(['2026-10-12', '2026-10-19', '2026-10-26']);
  });
});

describe('normalizeRule', () => {
  it('defaults the weekday to the start, and requires an end', () => {
    expect(normalizeRule({ pattern: 'Weekly', start: '2026-10-14', count: 2 }, WEEK)).toEqual(rule({ days: [3], start: '2026-10-14', count: 2 }));
    expect(() => normalizeRule({ pattern: 'Weekly', start: '2026-10-14' }, WEEK)).toThrow(/s'arrête/);
    expect(() => normalizeRule({ pattern: 'Daily', start: '2026-10-14', until: '2027-12-31' }, WEEK)).toThrow(/rapproche/);
    expect(() => normalizeRule({ pattern: 'Weekly', start: '2026-10-14', until: '2026-10-01' }, WEEK)).toThrow(/précède/);
  });
});

describe('occurrenceEnd', () => {
  it('counts working days', () => {
    expect(occurrenceEnd('2026-10-16', 2, WEEK)).toBe('2026-10-19');
  });
});

describe('planSeries', () => {
  const kid = (id: string, start: string, untouched = true, n = 1) => ({ id, title: 'x', start, end: start, untouched, mark: { series: 'S', n } });
  it('keeps started and matching occurrences, removes the others, creates what is missing', () => {
    const plan = planSeries('S', 'Revue', rule({ count: 3 }), [
      kid('done', '2026-10-12', false), kid('same', '2026-10-19'), kid('off', '2026-10-20'),
      { id: 'manual', title: 'm', start: '', end: '', untouched: true, mark: null }
    ], WEEK);
    expect(plan.create).toEqual([{ n: 3, title: 'Revue 3', start: '2026-10-26', end: '2026-10-26' }]);
    expect(plan.refresh).toEqual([{ id: 'same', title: 'Revue 2', n: 2 }]);
    expect(plan.remove).toEqual(['off']);
  });
});

describe('beyondPushHorizon', () => {
  it('is true past one week', () => {
    expect(beyondPushHorizon('2026-10-19', '2026-10-12')).toBe(false);
    expect(beyondPushHorizon('2026-10-20', '2026-10-12')).toBe(true);
    expect(beyondPushHorizon('', '2026-10-12')).toBe(false);
  });
});
