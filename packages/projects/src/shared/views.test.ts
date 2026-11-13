import { describe, expect, it } from 'vitest';
import { normalizeColorBy, normalizeFlag, normalizeLevel, normalizeView, normalizeZoom, parseQueryRows } from './views';

describe('normalizeView', () => {
  it('maps French and English URL names to client views', () => {
    expect(normalizeView('Gantt')).toBe('gantt');
    expect(normalizeView('kanban')).toBe('kanban');
    expect(normalizeView('Liste')).toBe('list');
    expect(normalizeView('list')).toBe('list');
    expect(normalizeView('graphe')).toBe('network');
    expect(normalizeView('network')).toBe('network');
    expect(normalizeView('Tableau')).toBe('dashboard');
    expect(normalizeView('dashboard')).toBe('dashboard');
    expect(normalizeView('Timeline')).toBe('timeline');
    expect(normalizeView('chronologie')).toBe('timeline');
    expect(normalizeView('Charge')).toBe('workload');
    expect(normalizeView('workload')).toBe('workload');
  });

  it('ignores anything else', () => {
    expect(normalizeView(undefined)).toBe('');
    expect(normalizeView('<script>')).toBe('');
  });
});

describe('normalizeZoom / normalizeLevel', () => {
  it('reads French and English zooms', () => {
    expect(normalizeZoom('Mois')).toBe('month');
    expect(normalizeZoom('année')).toBe('year');
    expect(normalizeZoom('quarter')).toBe('quarter');
    expect(normalizeZoom('x')).toBe('');
  });

  it('reads a level, 0 for all, null when absent', () => {
    expect(normalizeLevel('2')).toBe(2);
    expect(normalizeLevel('tous')).toBe(0);
    expect(normalizeLevel('99')).toBe(6);
    expect(normalizeLevel(undefined)).toBeNull();
    expect(normalizeLevel('-1')).toBeNull();
  });
});

describe('normalizeColorBy / normalizeFlag', () => {
  it('reads French and English colour modes', () => {
    expect(normalizeColorBy('porteur')).toBe('owner');
    expect(normalizeColorBy('Criticité')).toBe('priority');
    expect(normalizeColorBy('state')).toBe('state');
    expect(normalizeColorBy('rainbow')).toBe('');
  });

  it('reads on/off switches, null when absent', () => {
    expect(normalizeFlag('1')).toBe(true);
    expect(normalizeFlag('non')).toBe(false);
    expect(normalizeFlag(undefined)).toBeNull();
    expect(normalizeFlag('maybe')).toBeNull();
  });
});

describe('parseQueryRows', () => {
  it('reads compact rows and fills the missing parts', () => {
    expect(parseQueryRows('[["and","tags","in",["Infra","BAT"]],["or","due","between","2026-11-01","2026-11-30"],["and","inPlanning","yes"]]')).toEqual([
      { join: 'and', field: 'tags', op: 'in', value: ['Infra', 'BAT'], value2: '' },
      { join: 'or', field: 'due', op: 'between', value: '2026-11-01', value2: '2026-11-30' },
      { join: 'and', field: 'inPlanning', op: 'yes', value: '', value2: '' }
    ]);
  });

  it('keeps custom fields and drops malformed rows', () => {
    expect(parseQueryRows('[["and","cf:F-cost","gt",1000],["and","<b>","is","x"],"oops",["and","title",{"x":1},"y"]]')).toEqual([
      { join: 'and', field: 'cf:F-cost', op: 'gt', value: '1000', value2: '' }
    ]);
  });

  it('returns nothing for unreadable input', () => {
    expect(parseQueryRows('not json')).toEqual([]);
    expect(parseQueryRows('{"a":1}')).toEqual([]);
    expect(parseQueryRows(undefined)).toEqual([]);
  });
});
