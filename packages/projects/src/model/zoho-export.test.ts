import { describe, expect, it } from 'vitest';
import { TaskEntity, toPayload } from './task';
import { FieldDef } from './fields';
import { csvCell, normalizeExportOptions, selectForExport, treeOrder, zohoCsv, zohoDateChanges, zohoFileName } from './zoho-export';
import { BaselineTask } from './versions';

function task(fields: Partial<TaskEntity> & { id: string; title: string }): ReturnType<typeof toPayload> {
  return toPayload(fields as TaskEntity);
}

/** Lit le CSV produit (guillemets, virgules et sauts de ligne dans les cellules compris). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const s = text.replace(/^﻿/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c === '"' && s[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\r') continue;
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c;
  }
  return rows;
}

function table(tasks: ReturnType<typeof toPayload>[], fields: FieldDef[] = []): Array<Record<string, string>> {
  const [head, ...rows] = parseCsv(zohoCsv(tasks, fields).csv);
  return rows.map(r => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

describe('csvCell', () => {
  it('quotes only when needed and doubles inner quotes', () => {
    expect(csvCell('simple')).toBe('simple');
    expect(csvCell('a, b')).toBe('"a, b"');
    expect(csvCell('dit "oui"')).toBe('"dit ""oui"""');
    expect(csvCell('ligne 1\nligne 2')).toBe('"ligne 1\nligne 2"');
    expect(csvCell(null)).toBe('');
  });
});

describe('treeOrder', () => {
  it('puts each parent right before its children, siblings by order', () => {
    const order = treeOrder([
      task({ id: 'c2', title: 'C2', parentId: 'p', order: 2 }),
      task({ id: 'p', title: 'P', order: 1 }),
      task({ id: 'c1', title: 'C1', parentId: 'p', order: 1 }),
      task({ id: 'g', title: 'G', parentId: 'c1' }),
      task({ id: 'q', title: 'Q', order: 2 })
    ]);
    expect(order.map(o => o.task.id + ':' + o.depth)).toEqual(['p:0', 'c1:1', 'g:2', 'c2:1', 'q:0']);
  });

  it('keeps tasks caught in a parent loop or with a missing parent', () => {
    const order = treeOrder([
      task({ id: 'a', title: 'A', parentId: 'b' }),
      task({ id: 'b', title: 'B', parentId: 'a' }),
      task({ id: 'o', title: 'O', parentId: 'gone' })
    ]);
    expect(order.map(o => o.task.id).sort()).toEqual(['a', 'b', 'o']);
  });
});

describe('zohoCsv', () => {
  it('writes the hierarchy, the predecessors in Zoho format and the MyAssistant ID', () => {
    const rows = table([
      task({ id: 'P-1', title: 'Lot réseau', order: 1 }),
      task({ id: 'P-2', title: 'Commander', parentId: 'P-1', order: 1, inPlanning: true, start: '2026-11-02', end: '2026-11-06' }),
      task({ id: 'P-3', title: 'Installer', parentId: 'P-1', order: 2, inPlanning: true, start: '2026-11-10', end: '2026-11-12', dependencies: ['P-2:FS+2', 'P-4:SS-1'] }),
      task({ id: 'P-4', title: 'Recetter', order: 2, inPlanning: true, start: '2026-11-11', end: '2026-11-13', dependencies: ['P-2'] })
    ]);
    expect(rows.map(r => [r['Task ID'], r['Task Name'], r['Parent Task ID'], r['MyAssistant ID']])).toEqual([
      ['T1', 'Lot réseau', '', 'P-1'],
      ['T2', 'Commander', 'T1', 'P-2'],
      ['T3', 'Installer', 'T1', 'P-3'],
      ['T4', 'Recetter', '', 'P-4']
    ]);
    expect(rows[2]['Predecessor']).toBe('T2 FS + 2d, T4 SS - 1d');
    expect(rows[3]['Predecessor']).toBe('T2 FS');
    expect([rows[1]['Start Date'], rows[1]['End Date']]).toEqual(['2026-11-02', '2026-11-06']);
  });

  it('drops links to tasks that are not exported', () => {
    const rows = table([task({ id: 'A', title: 'A', dependencies: ['ailleurs:FF'] })]);
    expect(rows[0]['Predecessor']).toBe('');
  });

  it('maps status, priority, owners, tags and progress', () => {
    const rows = table([
      task({ id: 'A', title: 'A', state: 'In progress', priority: 'P0', progress: 40, tags: ['Infra', 'Risque'],
        ownerPeople: [{ name: 'Claire', email: 'claire@example.com' }, { name: 'Paul', email: 'paul@example.com' }] }),
      task({ id: 'B', title: 'B', state: 'Done', priority: 'P3', progress: 10 }),
      task({ id: 'C', title: 'C', state: 'Blocked' })
    ]);
    expect(rows[0]).toMatchObject({
      Status: 'In Progress', Priority: 'High', '% Completed': '40', Tags: '"Infra","Risque"', Owner: 'claire@example.com, paul@example.com'
    });
    expect(rows[1]).toMatchObject({ Status: 'Closed', Priority: 'Low', '% Completed': '100' });
    expect(rows[2]).toMatchObject({ Status: 'On Hold', Priority: 'Medium' });
  });

  it('turns a milestone into a one-day task tagged Milestone', () => {
    const rows = table([task({ id: 'M', title: 'Go live', milestone: true, inPlanning: true, start: '2026-12-01', end: '2026-12-01' })]);
    expect(rows[0]).toMatchObject({ 'Start Date': '2026-12-01', 'End Date': '2026-12-01', Tags: '"Milestone"' });
  });

  it('uses the due date for a task off the schedule', () => {
    const rows = table([task({ id: 'A', title: 'A', due: '2026-11-20' })]);
    expect([rows[0]['Start Date'], rows[0]['End Date']]).toEqual(['', '2026-11-20']);
  });

  it('appends links and source to the description', () => {
    const rows = table([task({
      id: 'A', title: 'A', description: 'Texte, avec "guillemets"\nsur deux lignes',
      links: 'Plan | https://docs.google.com/x', source: 'Comité', sourceUrl: 'https://mail.google.com/y'
    })]);
    expect(rows[0]['Description']).toBe('Texte, avec "guillemets"\nsur deux lignes\n\nLinks:\n- Plan : https://docs.google.com/x\n\nSource: Comité : https://mail.google.com/y');
  });

  it('adds one column per custom field', () => {
    const fields: FieldDef[] = [
      { id: 'f1', name: 'Lot', type: 'select', options: ['A', 'B'], onCard: false },
      { id: 'f2', name: 'Validé', type: 'checkbox', options: [], onCard: false }
    ] as FieldDef[];
    const rows = table([task({ id: 'A', title: 'A', customFields: { f1: 'B', f2: true } })], fields);
    expect(rows[0]).toMatchObject({ Lot: 'B', 'Validé': 'Yes' });
  });

  it('starts with a UTF-8 BOM and counts the tasks', () => {
    const out = zohoCsv([task({ id: 'A', title: 'Été' })], []);
    expect(out.csv.charCodeAt(0)).toBe(0xfeff);
    expect(out.rows).toBe(1);
  });
});

describe('zohoFileName', () => {
  it('uses a safe project code and the day', () => {
    expect(zohoFileName('RÉSEAU 2', '2026-11-04')).toBe('R_SEAU_2_zoho_2026-11-04.csv');
  });
});

describe('selectForExport', () => {
  const deep = () => [
    task({ id: 'L1', title: 'L1' }),
    task({ id: 'L2', title: 'L2', parentId: 'L1' }),
    task({ id: 'L3', title: 'L3', parentId: 'L2' }),
    task({ id: 'L4', title: 'L4', parentId: 'L3', milestone: true }),
    task({ id: 'L5', title: 'L5', parentId: 'L4', tags: ['Zoho'] }),
    task({ id: 'Other', title: 'Other' })
  ];

  it('moves tasks deeper than the limit under their ancestor on the last level kept', () => {
    const out = selectForExport(deep(), normalizeExportOptions({ scope: 'all', maxDepth: 3 }));
    expect(out.map(t => t.id + '<' + t.parentId)).toEqual(['L1<', 'L2<L1', 'L3<L2', 'L4<L2', 'L5<L2', 'Other<']);
  });

  it('keeps milestones, tagged tasks and their ancestors only', () => {
    const tagged = selectForExport(deep(), normalizeExportOptions({ scope: 'key', tag: 'zoho', maxDepth: 6 }));
    expect(tagged.map(t => t.id)).toEqual(['L1', 'L2', 'L3', 'L4', 'L5']);
    const milestones = selectForExport(deep().filter(t => t.id !== 'L5'), normalizeExportOptions({ scope: 'key', tag: '', maxDepth: 6 }));
    expect(milestones.map(t => t.id)).toEqual(['L1', 'L2', 'L3', 'L4']);
  });

  it('writes the flattened parent in the CSV', () => {
    const rows = table(deep(), []).length;
    expect(rows).toBe(6);
    const [head, ...lines] = parseCsv(zohoCsv(deep(), [], normalizeExportOptions({ scope: 'all', maxDepth: 2 })).csv);
    const parent = head.indexOf('Parent Task ID');
    expect(lines.map(l => l[parent])).toEqual(['', 'T1', 'T1', 'T1', 'T1', '']);
  });

  it('falls back on safe options', () => {
    expect(normalizeExportOptions({ scope: 'x' as 'all', maxDepth: 12 })).toEqual({ scope: 'all', tag: '', maxDepth: 6 });
  });
});

describe('zohoDateChanges', () => {
  const base = (id: string, start: string, end: string, milestone = false): BaselineTask =>
    ({ id, title: id, parentId: '', start, end, progress: 0, milestone, dependencies: [], order: null });

  it('lists moved and new tasks, biggest end slip first', () => {
    const tasks = [
      task({ id: 'A', title: 'A', inPlanning: true, start: '2026-11-02', end: '2026-11-06' }),
      task({ id: 'B', title: 'B', inPlanning: true, start: '2026-11-09', end: '2026-11-20' }),
      task({ id: 'M', title: 'M', inPlanning: true, milestone: true, start: '2026-12-01', end: '2026-12-01' }),
      task({ id: 'N', title: 'N', inPlanning: true, start: '2026-12-02', end: '2026-12-03' })
    ];
    const out = zohoDateChanges(tasks, [base('A', '2026-11-02', '2026-11-06'), base('B', '2026-11-09', '2026-11-13'), base('M', '2026-11-28', '2026-11-28', true)], normalizeExportOptions({}));
    const [head, ...lines] = parseCsv(out.csv);
    const col = (name: string) => head.indexOf(name);
    expect(lines.map(l => [l[col('MyAssistant ID')], l[col('Change')], l[col('End Slip (days)')]])).toEqual([
      ['B', 'Moved', '7'], ['M', 'Moved', '3'], ['N', 'New', '']
    ]);
    expect(out.rows).toBe(3);
  });
});
