import { describe, it, expect } from 'vitest';
import { groupActionsByTask } from './actions';

const HEAD = ['id', 'description', 'owner', 'dueDate', 'statusCode', 'priority', 'planningTaskRef', 'status'];

describe('groupActionsByTask', () => {
  const rows = [
    HEAD,
    ['ACT-1', 'Relancer', 'Seb', '2026-10-10', 'In progress', 'P1', 'WB:3', 'active'],
    ['ACT-2', 'Valider', 'Diana', '2026-10-20', 'Blocked', 'P0', 'WB:3', 'active'],
    ['ACT-3', 'Clos', 'Seb', '2026-10-01', 'Done', 'P2', 'WB:3', 'active'],
    ['ACT-4', 'Autre planning', 'Seb', '', 'Waiting', 'P2', 'OTHER:3', 'active'],
    ['ACT-5', 'Supprimée', 'Seb', '', 'Waiting', 'P2', 'WB:3', 'deleted'],
    ['ACT-6', 'Sans lien', 'Seb', '', 'Waiting', 'P2', '', 'active']
  ];

  it('keeps only this workbook, live rows, open first by due date', () => {
    const byTask = groupActionsByTask(rows, 'WB', '2026-10-14');
    expect(Object.keys(byTask)).toEqual(['3']);
    expect(byTask['3'].map(a => a.id)).toEqual(['ACT-1', 'ACT-2', 'ACT-3']);
  });

  it('flags late, blocked and done', () => {
    const [late, blocked, done] = groupActionsByTask(rows, 'WB', '2026-10-14')['3'];
    expect(late).toMatchObject({ late: true, blocked: false, done: false });
    expect(blocked).toMatchObject({ late: false, blocked: true });
    expect(done).toMatchObject({ done: true, late: false });
  });

  it('returns nothing when ACTIONS has no link column', () => {
    expect(groupActionsByTask([['id', 'description'], ['ACT-1', 'x']], 'WB', '2026-10-14')).toEqual({});
  });
});
