import { describe, expect, it } from 'vitest';
import { normalizeView } from './views';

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
