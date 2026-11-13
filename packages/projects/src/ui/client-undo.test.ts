import { describe, expect, it } from 'vitest';
import { clientSource } from './client-source';

// Pile « Annuler » du client (client/12-undo.js) : fonctions extraites de la source.
function extract(name: string): (...args: unknown[]) => unknown {
  const m = clientSource().match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`));
  if (!m) throw new Error(name + '() introuvable dans le client');
  return new Function(m[0] + `; return ${name};`)();
}

const mergeUndo = extract('mergeUndo');
const rebaseUndo = extract('rebaseUndo');

describe('mergeUndo', () => {
  it('keeps the values from before the first write and the date of the last', () => {
    const first = [{ id: 'A', from: 't0', at: 't1', before: { title: 'A0' } }];
    const then = [
      { id: 'A', from: 't1', at: 't2', before: { title: 'A1', parentId: '' } },
      { id: 'B', from: 't0', at: 't2', before: { start: '2099-01-01' } }
    ];
    expect(mergeUndo(first, then)).toEqual([
      { id: 'A', from: 't0', at: 't2', before: { title: 'A0', parentId: '' } },
      { id: 'B', from: 't0', at: 't2', before: { start: '2099-01-01' } }
    ]);
    // Les étapes d'origine ne bougent pas.
    expect(first[0]).toEqual({ id: 'A', from: 't0', at: 't1', before: { title: 'A0' } });
  });
});

describe('rebaseUndo', () => {
  it('lets an older step on the same card wait for the date the undo wrote', () => {
    const older = [{ id: 'A', from: 't0', at: 't1', before: {} }, { id: 'B', from: 't0', at: 't1', before: {} }];
    const undone = [{ id: 'A', from: 't1', at: 't2', before: {} }, { id: 'B', from: 'tx', at: 't2', before: {} }];
    expect(rebaseUndo(older, undone, { A: 't3', B: 't3' })).toEqual([
      { id: 'A', from: 't0', at: 't3', before: {} },
      // B a changé entre les deux étapes : le conflit reste.
      { id: 'B', from: 't0', at: 't1', before: {} }
    ]);
  });
});
