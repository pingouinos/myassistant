import { describe, expect, it } from 'vitest';
import { normalizeLevel, normalizeView, normalizeZoom } from './views';

describe('normalizeView', () => {
  it('maps French and English URL names to client views', () => {
    expect(normalizeView('Gantt')).toBe('gantt');
    expect(normalizeView('kanban')).toBe('kanban');
    expect(normalizeView('graphe')).toBe('network');
    expect(normalizeView('network')).toBe('network');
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
