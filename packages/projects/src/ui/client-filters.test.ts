import { describe, expect, it } from 'vitest';
// @ts-ignore -- import « ?raw » de Vite : la source telle quelle
import clientSource from './client.js?raw';
// gantt.js expose son calendrier de travail sur globalThis (raccourcis de dates plus bas).
import './gantt.js';

// client.js n'est pas un module et touche au DOM dès son chargement : on lit
// sa source pour en tester la partie qui a cassé le chargement des projets
// (filters.parentSearch, champ d'une version précédente, remis à [] à l'ouverture d'un projet → .trim() plante,
// « Chargement… » sans fin).
const source = String(clientSource);

function emptyFilters(): Record<string, unknown> {
  const m = source.match(/function emptyFilters\(\) \{[\s\S]*?\n\}/);
  if (!m) throw new Error('emptyFilters() introuvable dans client.js');
  return new Function(m[0] + '; return emptyFilters();')();
}

describe('client filters', () => {
  it('keeps text filters as strings and list filters as arrays', () => {
    const f = emptyFilters();
    expect(f.search).toBe('');
    expect(f.rows).toEqual([]);
  });

  it('resets filters only through emptyFilters(), never key by key', () => {
    expect(source).not.toMatch(/Object\.keys\(filters\)/);
    expect(source).toMatch(/Object\.assign\(filters, emptyFilters\(\)\)/);
  });

  it('never leaves the board loading when displaying it throws', () => {
    const load = source.match(/function loadBoard[\s\S]*?\n\}/);
    expect(load && load[0]).toMatch(/\.catch\(/);
  });
});

// Évaluation de la recherche avancée, extraite de la source avec un arbre minimal.
function queryEngine(rows: unknown[], search = '') {
  const pick = (re: RegExp) => {
    const m = source.match(re);
    if (!m) throw new Error('introuvable : ' + re);
    return m[0];
  };
  const fn = (name: string) => pick(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}'));
  const code = [
    pick(/const QUERY_FIELDS = \{[\s\S]*?\n\};/),
    pick(/const QUERY_OPS = \{[\s\S]*?\n\};/),
    ...['customField', 'fieldType', 'taskValue', 'rowComplete', 'activeRows', 'listValues', 'rowMatches', 'queryGroups', 'matchesSelf'].map(fn)
  ].join('\n');
  const tasks = [
    { id: 'L', title: 'Lot A', parentId: '' },
    { id: 'T', title: 'Harness definition', parentId: 'L', tags: ['Capital'], priority: 'P0', due: '2026-11-10', owners: [{ name: 'Ann' }],
      fields: { 'F-sup': 'Acme', 'F-cost': 1200, 'F-ok': true, 'F-when': '2026-12-01' } },
    { id: 'U', title: 'Labels', parentId: 'L', tags: ['BAT'], priority: 'P2', due: '', owners: [], inPlanning: true, fields: { 'F-cost': 80 } },
    { id: 'V', title: 'Other', parentId: '', priority: 'P1', state: 'Done' }
  ];
  const byId = new Map(tasks.map(x => [x.id, x]));
  const ancestorsOf = (x: { parentId: string }) => {
    const out = [];
    for (let p = byId.get(x.parentId); p; p = byId.get(p.parentId)) out.unshift(p);
    return out;
  };
  const filters = { search, rows };
  const board = { fields: [
    { id: 'F-sup', name: 'Supplier', type: 'select', options: ['Acme', 'Globex'] },
    { id: 'F-cost', name: 'Cost', type: 'number', options: [] },
    { id: 'F-ok', name: 'Approved', type: 'checkbox', options: [] },
    { id: 'F-when', name: 'Signed', type: 'date', options: [] }
  ] };
  const match = new Function('filters', 'ancestorsOf', 'board', code + '; return matchesSelf;')(filters, ancestorsOf, board);
  return tasks.filter(x => match(x)).map(x => x.id).join(',');
}

describe('advanced search', () => {
  const row = (o: object) => Object.assign({ join: 'and', field: 'title', op: 'contains', value: '', value2: '' }, o);

  it('ignores incomplete rows', () => {
    expect(queryEngine([row({})])).toBe('L,T,U,V');
  });

  it('matches text, lists (case-insensitive), parents, dates and flags', () => {
    expect(queryEngine([row({ value: 'harness' })])).toBe('T');
    expect(queryEngine([row({ op: 'notContains', value: 'a' })])).toBe('V');
    expect(queryEngine([row({ field: 'tags', op: 'in', value: ['capital', 'bat'] })])).toBe('T,U');
    expect(queryEngine([row({ field: 'parent', op: 'under', value: ['L'] })])).toBe('L,T,U');
    expect(queryEngine([row({ field: 'parent', op: 'notUnder', value: ['L'] })])).toBe('V');
    expect(queryEngine([row({ field: 'owners', op: 'in', value: [''] })])).toBe('L,U,V');
    expect(queryEngine([row({ field: 'state', op: 'in', value: ['Not started'] })])).toBe('L,T,U');
    expect(queryEngine([row({ field: 'due', op: 'before', value: '2026-11-15' })])).toBe('T');
    expect(queryEngine([row({ field: 'due', op: 'empty' })])).toBe('L,U,V');
    expect(queryEngine([row({ field: 'inPlanning', op: 'yes' })])).toBe('U');
  });

  it('matches custom fields by their type', () => {
    expect(queryEngine([row({ field: 'cf:F-sup', op: 'in', value: ['acme'] })])).toBe('T');
    expect(queryEngine([row({ field: 'cf:F-sup', op: 'notIn', value: ['Acme'] })])).toBe('L,U,V');
    expect(queryEngine([row({ field: 'cf:F-cost', op: 'gt', value: '100' })])).toBe('T');
    expect(queryEngine([row({ field: 'cf:F-cost', op: 'lt', value: '100' })])).toBe('U');
    expect(queryEngine([row({ field: 'cf:F-cost', op: 'empty' })])).toBe('L,V');
    expect(queryEngine([row({ field: 'cf:F-ok', op: 'yes' })])).toBe('T');
    expect(queryEngine([row({ field: 'cf:F-when', op: 'after', value: '2026-11-15' })])).toBe('T');
  });

  it('binds AND before OR', () => {
    // (sous L ET P0) OU P1
    const rows = [
      row({ field: 'parent', op: 'under', value: ['L'] }),
      row({ field: 'priority', op: 'in', value: ['P0'] }),
      row({ join: 'or', field: 'priority', op: 'in', value: ['P1'] })
    ];
    expect(queryEngine(rows)).toBe('T,V');
  });

  it('combines with the quick text search', () => {
    expect(queryEngine([row({ field: 'parent', op: 'under', value: ['L'] })], 'labels')).toBe('U');
  });
});

// Raccourcis du calendrier de la ligne Dates, avec le vrai calendrier de travail du Gantt.
describe('date shortcuts', () => {
  const fn = (name: string) => {
    const m = source.match(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}'));
    if (!m) throw new Error('introuvable : ' + name);
    return m[0];
  };
  const shortcuts = new Function(['addDaysIso', 'workingFrom', 'dateShortcuts'].map(fn).join('\n') + '; return dateShortcuts;')();
  const G = (globalThis as unknown as { ProjectsGanttMap: { workCalendar(days?: number[]): unknown } }).ProjectsGanttMap;
  const byKey = (today: string, days?: number[]) =>
    Object.fromEntries((shortcuts(today, G.workCalendar(days)) as { key: string; start?: string; end: string }[]).map(s => [s.key, s]));

  it('snaps to the project working days', () => {
    const s = byKey('2026-10-30', [1, 2, 3, 4, 5]); // vendredi
    expect(s.today.end).toBe('2026-10-30');
    expect(s.tomorrow.end).toBe('2026-11-02');
    expect(s.endOfWeek.end).toBe('2026-10-30');
    expect(s.nextWeek).toMatchObject({ start: '2026-11-02', end: '2026-11-06' });
    expect(s.twoWeeks.end).toBe('2026-11-13');
    expect(s.endOfMonth.end).toBe('2026-10-30');
  });

  it('never proposes a past end of week or month, even on a weekend', () => {
    const s = byKey('2026-10-31', [1, 2, 3, 4, 5]); // samedi
    expect(s.endOfWeek.end).toBe('2026-10-31');
    expect(s.endOfMonth.end).toBe('2026-10-31');
    expect(s.tomorrow.end).toBe('2026-11-02');
  });

  it('follows a project that works on Saturdays', () => {
    const s = byKey('2026-10-30', [1, 2, 3, 4, 5, 6]);
    expect(s.tomorrow.end).toBe('2026-10-31');
    expect(s.nextWeek).toMatchObject({ start: '2026-11-02', end: '2026-11-07' });
  });
});

describe('prefs', () => {
  it('keeps the chosen activity tab across reloads', () => {
    const m = source.match(/function loadPrefs\(\) \{[\s\S]*?\n\}/);
    const load = new Function('readStored', 'PREFS_KEY', m![0] + '; return loadPrefs();');
    expect(load(() => JSON.stringify({ activityFeed: 'all' }), 'k').activityFeed).toBe('all');
    expect(load(() => 'not json', 'k').activityFeed).toBe('comments');
  });
});
