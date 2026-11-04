import { describe, expect, it } from 'vitest';
import { TaskEntity, toPayload } from './task';
import {
  ZohoContext, ZohoOp, ZohoSyncRow, applyOp, fingerprint, planZohoPush, rowsFromSheet, rowsToSheet, zohoDate, zohoDefaultStatus, zohoFields, zohoStatusFor
} from './zoho-sync';

const STATUSES = [
  { id: 's-open', name: 'Open', type: 'open', isDefault: true },
  { id: 's-prog', name: 'In Progress', type: 'open', isDefault: false },
  { id: 's-hold', name: 'On Hold', type: 'open', isDefault: false },
  { id: 's-closed', name: 'Closed', type: 'closed', isDefault: false }
];
const CTX: ZohoContext = { users: { 'claire@example.com': 'z-claire' }, statuses: STATUSES };

function task(fields: Partial<TaskEntity> & { id: string }): ReturnType<typeof toPayload> {
  return toPayload({ title: fields.id, ...fields } as TaskEntity);
}

/** Joue un plan comme le ferait le service, Zoho répondant « z- » + id à chaque création. */
function run(tasks: ReturnType<typeof toPayload>[], rows: ZohoSyncRow[]): { ops: ZohoOp[]; rows: ZohoSyncRow[] } {
  const plan = planZohoPush(tasks, rows, CTX);
  const state = new Map(rows.map(r => [r.taskId, { ...r }]));
  plan.ops.forEach(op => applyOp(state, op, { defaultStatusId: zohoDefaultStatus(STATUSES), zohoId: 'z-' + op.taskId }));
  return { ops: plan.ops, rows: Array.from(state.values()) };
}

const kinds = (ops: ZohoOp[]) => ops.map(o => o.kind + ':' + o.taskId);

describe('zohoDate', () => {
  it('turns ISO dates into the API format', () => {
    expect(zohoDate('2026-11-04')).toBe('11-04-2026');
    expect(zohoDate('')).toBe('');
  });
});

describe('zohoStatusFor', () => {
  it('maps states by name, done to a closed status', () => {
    expect(zohoStatusFor('Not started', STATUSES)).toBe('s-open');
    expect(zohoStatusFor('In progress', STATUSES)).toBe('s-prog');
    expect(zohoStatusFor('Blocked', STATUSES)).toBe('s-hold');
    expect(zohoStatusFor('Done', STATUSES)).toBe('s-closed');
  });

  it('falls back on the default open status and the first closed one', () => {
    const custom = [
      { id: 'a', name: 'À faire', type: 'open', isDefault: true },
      { id: 'b', name: 'Terminé', type: 'closed', isDefault: false }
    ];
    expect(zohoStatusFor('In progress', custom)).toBe('a');
    expect(zohoStatusFor('Done', custom)).toBe('b');
  });
});

describe('zohoFields', () => {
  it('sends dates, priority, owners and progress; tags and unknown owners go to the description', () => {
    const { fields, unknownOwners } = zohoFields(task({
      id: 'A', title: 'Commander', description: 'Voir <devis>', priority: 'P1', progress: 44, tags: ['Infra'],
      inPlanning: true, start: '2026-11-02', end: '2026-11-06',
      ownerPeople: [{ name: 'Claire', email: 'claire@example.com' }, { name: 'Paul', email: 'paul@example.com' }]
    }), CTX);
    expect(fields).toMatchObject({
      name: 'Commander', priority: 'High', person_responsible: 'z-claire', start_date: '11-02-2026', end_date: '11-06-2026', percent_complete: '40'
    });
    expect(fields.description).toBe('Voir &lt;devis&gt;<br><br>Tags: Infra<br><br>Owner: paul@example.com<br><br>MyAssistant ID: A');
    expect(unknownOwners).toEqual(['paul@example.com']);
  });

  it('clears owners with 0 and sends no progress for a done task', () => {
    const { fields } = zohoFields(task({ id: 'A', state: 'Done', progress: 100 }), CTX);
    expect(fields.person_responsible).toBe('0');
    expect(fields.percent_complete).toBeUndefined();
    expect(fields.start_date).toBeUndefined();
  });
});

describe('planZohoPush', () => {
  const tree = () => [
    task({ id: 'P', order: 1 }),
    task({ id: 'C1', parentId: 'P', order: 1 }),
    task({ id: 'C2', parentId: 'P', order: 2, dependencies: ['C1:FS+2'] })
  ];

  it('creates parents before children, then the links', () => {
    const { ops, rows } = run(tree(), []);
    expect(kinds(ops)).toEqual(['create:P', 'create:C1', 'create:C2', 'link:C2']);
    expect(ops[1]).toMatchObject({ parentTaskId: 'P' });
    expect(ops[3]).toMatchObject({ predTaskId: 'C1', type: 'FS', lag: 2 });
    expect(ops[0].kind === 'create' && ops[0].fields.person_responsible).toBeUndefined();
    expect(rows.find(r => r.taskId === 'C2')).toMatchObject({ zohoId: 'z-C2', parentId: 'P', statusId: 's-open', links: 'C1|FS|2' });
  });

  it('does nothing the second time', () => {
    const first = run(tree(), []);
    expect(run(tree(), first.rows).ops).toEqual([]);
  });

  it('updates only what changed, and survives the sheet round trip', () => {
    const first = run(tree(), []);
    const stored = rowsFromSheet(rowsToSheet(first.rows).map(r => r.map(v => String(v).replace(/^'/, ''))));
    const next = tree();
    next[1] = task({ id: 'C1', parentId: 'P', order: 1, title: 'Renommée' });
    expect(kinds(run(next, stored).ops)).toEqual(['update:C1']);
  });

  it('replaces a link whose type or lag changed', () => {
    const first = run(tree(), []);
    const next = tree();
    next[2] = task({ id: 'C2', parentId: 'P', order: 2, dependencies: ['C1:SS'] });
    const { ops, rows } = run(next, first.rows);
    expect(kinds(ops)).toEqual(['unlink:C2', 'link:C2']);
    expect(rows.find(r => r.taskId === 'C2')?.links).toBe('C1|SS|0');
  });

  it('deletes only the top of a removed branch, and its rows', () => {
    const first = run(tree().concat([task({ id: 'Q', order: 2 })]), []);
    const { ops, rows } = run([task({ id: 'Q', order: 2 })], first.rows);
    expect(kinds(ops)).toEqual(['delete:P']);
    expect(rows.map(r => r.taskId)).toEqual(['Q']);
  });

  it('recreates a task moved under another parent, with its branch', () => {
    const base = tree().concat([task({ id: 'Q', order: 2 }), task({ id: 'G', parentId: 'C1' })]);
    const first = run(base, []);
    const moved = base.map(t => (t.id === 'C1' ? task({ id: 'C1', parentId: 'Q', order: 1 }) : t));
    const { ops } = run(moved, first.rows);
    expect(kinds(ops)).toEqual(['delete:C1', 'create:C1', 'create:G', 'link:C2']);
    expect(ops[1]).toMatchObject({ parentTaskId: 'Q' });
  });

  it('opens top-down, links, then closes bottom-up', () => {
    const first = run(tree(), []);
    const next = [
      task({ id: 'P', order: 1, state: 'Done' }),
      task({ id: 'C1', parentId: 'P', order: 1, state: 'Done' }),
      task({ id: 'C2', parentId: 'P', order: 2, dependencies: ['C1:FS+2'], state: 'In progress' })
    ];
    const { ops } = run(next, first.rows);
    expect(ops.filter(o => o.kind === 'status').map(o => o.taskId)).toEqual(['C2', 'C1', 'P']);
  });

  it('sets the status of a new task only when it is not the default', () => {
    const { ops } = run([task({ id: 'A', state: 'Done' }), task({ id: 'B' })], []);
    expect(kinds(ops)).toEqual(['create:A', 'create:B', 'status:A']);
  });
});

describe('fingerprint', () => {
  it('is stable and short', () => {
    expect(fingerprint('abc')).toBe(fingerprint('abc'));
    expect(fingerprint('abc')).not.toBe(fingerprint('abd'));
    expect(fingerprint('abc')).toMatch(/^[0-9a-f]{8}$/);
  });
});
