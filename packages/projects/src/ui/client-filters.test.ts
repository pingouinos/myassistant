import { describe, expect, it } from 'vitest';
// @ts-ignore -- import « ?raw » de Vite : la source telle quelle
import clientSource from './client.js?raw';

// client.js n'est pas un module et touche au DOM dès son chargement : on lit
// sa source pour en tester la partie qui a cassé le chargement des projets
// (filters.parentSearch remis à [] à l'ouverture d'un projet → .trim() plante,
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
    expect(f.parentSearch).toBe('');
    ['parents', 'tags', 'priorities', 'owners'].forEach(k => expect(f[k]).toEqual([]));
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
