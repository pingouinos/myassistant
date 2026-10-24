import { describe, expect, it } from 'vitest';
import { DEFAULT_WORKING_DAYS, formatWorkingDays, parseWorkingDays, workCalendar } from './calendar';
import { cascade, placeByDuration } from './schedule';

describe('working days', () => {
  it('reads the stored list, Monday to Friday when empty or invalid', () => {
    expect(parseWorkingDays('1,2,3,4,5,6')).toEqual([1, 2, 3, 4, 5, 6]);
    expect(parseWorkingDays([7, 1, 1])).toEqual([1, 7]);
    expect(parseWorkingDays('')).toEqual(DEFAULT_WORKING_DAYS);
    expect(parseWorkingDays('x, 9')).toEqual(DEFAULT_WORKING_DAYS);
    expect(formatWorkingDays([5, 1, 3])).toBe('1,3,5');
  });

  it('numbers working days in a row, a day off taking the next one as a start and the previous one as an end', () => {
    const cal = workCalendar([1, 2, 3, 4, 5]);
    const fri = cal.startIdx('2026-10-23') as number;
    expect(cal.startIdx('2026-10-24')).toBe(fri + 1); // samedi → lundi
    expect(cal.startIdx('2026-10-26')).toBe(fri + 1);
    expect(cal.endIdx('2026-10-25')).toBe(fri); // dimanche → vendredi
    expect(cal.fromIdx(fri + 1)).toBe('2026-10-26');
    expect(cal.fromIdx(fri - 4)).toBe('2026-10-19');
    expect(cal.fromIdx(fri + 6)).toBe('2026-11-02');
    // Avant 1970 aussi (numéros négatifs).
    const old = workCalendar([1, 3]);
    expect(old.fromIdx(old.startIdx('1969-12-29') as number)).toBe('1969-12-29');
    expect(old.fromIdx((old.startIdx('1969-12-29') as number) + 1)).toBe('1969-12-31');
  });

  it('counts every day without a calendar', () => {
    const cal = workCalendar();
    expect((cal.startIdx('2026-10-26') as number) - (cal.startIdx('2026-10-24') as number)).toBe(2);
    expect(cal.fromIdx(cal.startIdx('2026-10-24') as number)).toBe('2026-10-24');
  });

  it('drives the scheduling engine', () => {
    const cal = workCalendar([1, 2, 3, 4, 5]);
    const t = (id: string, start: string, end: string, extra = {}) =>
      ({ id, parentId: '', inPlanning: true, start, end, milestone: false, dependencies: [] as string[], locked: false, ...extra });
    // A finit le vendredi 23 : B (3 jours) va du lundi au mercredi, C (SS+3) démarre le jeudi.
    const tasks = [
      t('A', '2026-10-19', '2026-10-23'),
      t('B', '2026-10-01', '2026-10-05', { dependencies: ['A'] }),
      t('C', '2026-10-01', '2026-10-01', { dependencies: ['A:SS+3'] }),
      t('D', '2026-10-01', '2026-10-01', { dependencies: ['A:FF'] })
    ];
    expect(cascade(tasks, ['A'], false, cal)).toEqual([
      { id: 'B', start: '2026-10-26', end: '2026-10-28' },
      { id: 'C', start: '2026-10-22', end: '2026-10-22' },
      { id: 'D', start: '2026-10-23', end: '2026-10-23' }
    ]);
    // Sans précédente, un samedi part du lundi.
    expect(placeByDuration([], [], 2, '2026-10-24', false, cal)).toEqual({ start: '2026-10-26', end: '2026-10-27' });
  });
});
