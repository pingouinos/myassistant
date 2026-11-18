import { describe, expect, it } from 'vitest';
import { clientSource } from './client-source';

// Le menu « Changer de projet » est dans le script de page (pas un module) : on en extrait la partie pure.
const source = clientSource();
const pick = (name: string) => {
  const m = source.match(new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}'));
  if (!m) throw new Error(name + ' introuvable');
  return m[0];
};
type P = { code: string; name: string; role: string };
type Items = { recent: P[]; all: P[] };
const items = new Function('const RECENT_SHOWN = 3;' + pick('foldText') + pick('projectMenuItems') + '; return projectMenuItems;')() as
  (projects: P[], recent: string[], query: string) => Items;

const p = (code: string, name: string, role = 'editor') => ({ code, name, role });
const many = [p('NET', 'Réseau'), p('APP', 'Appli mobile'), p('SEC', 'Sécurité', 'viewer'), p('DAT', 'Données'), p('BUD', 'Budget'), p('ZZZ', 'Archives')];
const codes = (l: P[]) => l.map(x => x.code);

describe('project menu', () => {
  it('lists recent projects first, then the others by name', () => {
    const r = items(many, ['SEC', 'GONE', 'NET', 'APP', 'DAT'], '');
    expect(codes(r.recent)).toEqual(['SEC', 'NET', 'APP']);
    expect(codes(r.all)).toEqual(['ZZZ', 'BUD', 'DAT']);
  });

  it('shows a single list when there are few projects', () => {
    const r = items(many.slice(0, 3), ['SEC'], '');
    expect(r.recent).toEqual([]);
    expect(codes(r.all)).toEqual(['APP', 'NET', 'SEC']);
  });

  it('searches name or code, ignoring case and accents', () => {
    expect(codes(items(many, ['SEC'], 'securite').all)).toEqual(['SEC']);
    expect(codes(items(many, [], 'dat').all)).toEqual(['DAT']);
    expect(items(many, ['SEC'], 'xyz')).toEqual({ recent: [], all: [] });
  });
});
