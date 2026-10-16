import { describe, expect, it } from 'vitest';
import { WorkbookOps, missingColumns, pendingUpgrades, SCHEMA_VERSION } from './upgrades';
import { PROJECT_SHEETS } from './schema';

function memoryOps(sheets: Record<string, string[]>): WorkbookOps {
  return {
    headers: s => (sheets[s] ? sheets[s].slice() : null),
    ensureColumns: (s, h) => { sheets[s] = sheets[s] || []; h.forEach(x => { if (sheets[s].indexOf(x) < 0) sheets[s].push(x); }); },
    renameColumn: (s, from, to) => {
      const have = sheets[s];
      if (!have || have.indexOf(to) >= 0) return;
      const i = have.indexOf(from);
      if (i >= 0) have[i] = to;
    }
  };
}

describe('upgrades', () => {
  it('applies every step to a blank workbook and leaves nothing missing', () => {
    const sheets: Record<string, string[]> = {};
    const ops = memoryOps(sheets);
    pendingUpgrades(0).forEach(u => u.apply(ops));
    expect(missingColumns(ops)).toEqual({});
    expect(Object.keys(sheets)).toEqual(PROJECT_SHEETS.map(([n]) => n));
    expect(pendingUpgrades(SCHEMA_VERSION)).toEqual([]);
  });

  it('keeps hand-added columns and only appends missing ones', () => {
    const sheets: Record<string, string[]> = { Tasks: ['title', 'Mon champ', 'id'] };
    const ops = memoryOps(sheets);
    pendingUpgrades(0).forEach(u => u.apply(ops));
    expect(sheets.Tasks.slice(0, 3)).toEqual(['title', 'Mon champ', 'id']);
  });

  it('renames a column only once, never over an existing one', () => {
    const sheets: Record<string, string[]> = { Tasks: ['old', 'x'] };
    const ops = memoryOps(sheets);
    ops.renameColumn('Tasks', 'old', 'new');
    ops.renameColumn('Tasks', 'x', 'new');
    expect(sheets.Tasks).toEqual(['new', 'x']);
  });
});
