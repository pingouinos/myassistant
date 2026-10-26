import { describe, expect, it } from 'vitest';
import { TaskEntity } from './task';
import { branchHeight, branchOf, branchStart, copyBranch, fitsUnder } from './templates';
import { ALL_DAYS, workCalendar } from './calendar';

const row = (o: Partial<TaskEntity>): TaskEntity => ({
  id: '', parentId: '', title: '', description: '', state: 'Done', priority: 'P1', owner: 'Ann', ownerPeople: null, tags: ['Infra'],
  inPlanning: true, start: '', end: '', due: '', progress: 80, order: 0, dependencies: [], milestone: false, locked: '', type: '',
  frequency: '', recurrence: null, source: 'Google Tasks', sourceId: 'GTASK:l:t', sourceUrl: 'u', tasksAccount: 'a@x', links: '',
  customFields: { 'F-1': 'Acme' }, template: false, createdBy: 'a', updatedBy: 'a', status: 'active', ...o
} as TaskEntity);

// Lundi 2 nov. 2026 → vendredi 6 ; puis lundi 9 → mardi 10, lié au premier.
const rows = [
  row({ id: 'L', title: 'Recette' }),
  row({ id: 'A', parentId: 'L', title: 'Préparer', start: '2026-11-02', end: '2026-11-06', order: 0 }),
  row({ id: 'B', parentId: 'L', title: 'Exécuter', start: '2026-11-09', end: '2026-11-10', order: 1, dependencies: ['A', 'X:SS+2'] }),
  row({ id: 'B1', parentId: 'B', title: 'Occurrence', recurrence: { series: 'B', n: 1 } as never }),
  row({ id: 'Z', parentId: 'L', title: 'Supprimée', status: 'deleted' }),
  row({ id: 'X', title: 'Ailleurs' })
];

let n = 0;
const newId = () => 'N' + (++n);

describe('task templates', () => {
  it('takes the live branch, without occurrences, parent before child', () => {
    const branch = branchOf(rows, 'L');
    expect(branch.map(t => t.id)).toEqual(['L', 'A', 'B']);
    expect(branchHeight(branch)).toBe(2);
    expect(branchStart(branch)).toBe('2026-11-02');
    expect(fitsUnder(branch, 2)).toBe(true);
    expect(fitsUnder(branch, 3)).toBe(false);
  });

  it('copies with new ids, internal links only, fresh state and no Google link', () => {
    n = 0;
    const copy = copyBranch(branchOf(rows, 'L'), { parentId: 'P', template: true, order: 4, by: 'me@x', newId, cal: ALL_DAYS });
    expect(copy.map(t => [t.id, t.parentId])).toEqual([['N1', 'P'], ['N2', 'N1'], ['N3', 'N1']]);
    expect(copy[0].order).toBe(4);
    expect(copy[2].dependencies).toEqual(['N2']);
    expect(copy.every(t => t.template && t.state === 'Not started' && t.progress === null && !t.sourceId && !t.tasksAccount)).toBe(true);
    expect(copy[1]).toMatchObject({ start: '2026-11-02', end: '2026-11-06', tags: ['Infra'], customFields: { 'F-1': 'Acme' }, createdBy: 'me@x' });
  });

  it('shifts dates in working days to start on the chosen day', () => {
    const copy = copyBranch(branchOf(rows, 'L'), {
      parentId: '', template: false, order: 0, by: 'me@x', newId, start: '2026-11-04', cal: workCalendar([1, 2, 3, 4, 5])
    });
    // +2 jours travaillés : mer. 4 → lun. 9, puis mer. 11 → jeu. 12.
    expect(copy.slice(1).map(t => [t.start, t.end, t.template])).toEqual([['2026-11-04', '2026-11-10', false], ['2026-11-11', '2026-11-12', false]]);
  });
});
