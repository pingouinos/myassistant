/**
 * Le cœur pur de la jauge (§6.4). L'enjeu de ces tests n'est pas
 * l'arithmétique : c'est que l'estimation compte EXACTEMENT ce que le rendu
 * publierait — une jauge qui mesure autre chose que le corpus est pire
 * qu'une absence de jauge, parce qu'on lui fait confiance.
 */
import { describe, expect, it } from 'vitest';
import { DocumentEntry, Project, ThreadEntry } from '@myassistant/core';
import { CorpusSelection } from './index';
import { summariseCorpusVolume, tokensBySourceFromChunks } from './volume';

function chunkRow(sourceId: string, tokensIntegral: number, chunkStatus = 'active') {
  return { sourceId, tokensIntegral, chunkStatus };
}

function doc(id: string): DocumentEntry {
  return { id } as DocumentEntry;
}

function thread(id: string): ThreadEntry {
  return { id } as ThreadEntry;
}

function selection(entries: Array<[string, string[], string[]]>): CorpusSelection {
  const byProject = new Map<string, { docs: DocumentEntry[]; threads: ThreadEntry[] }>();
  entries.forEach(([code, docIds, threadIds]) => {
    byProject.set(code, { docs: docIds.map(doc), threads: threadIds.map(thread) });
  });
  return { activeProjectCodes: new Set(entries.map(e => e[0])), byProject };
}

const PROJECTS = [{ code: 'MIGRATION', label: 'Migration PLM' } as Project];
const NOW = '2026-08-28T10:00:00.000Z';

describe('tokensBySourceFromChunks', () => {
  it('sums a source over all its chunks', () => {
    const totals = tokensBySourceFromChunks([chunkRow('DOC-1', 100), chunkRow('DOC-1', 250), chunkRow('THR-1', 40)]);
    expect(totals).toEqual({ 'DOC-1': 350, 'THR-1': 40 });
  });

  it('ignores superseded chunks, which are never published', () => {
    const totals = tokensBySourceFromChunks([chunkRow('DOC-1', 100), chunkRow('DOC-1', 999, 'superseded')]);
    expect(totals).toEqual({ 'DOC-1': 100 });
  });

  it('treats a missing measurement as zero rather than NaN', () => {
    // Les lignes écrites avant que la mesure existe portent 0 ou vide : une
    // jauge qui affiche NaN est inutilisable, une qui sous-estime se corrige
    // au prochain scan (rattrapage côté chunker).
    const totals = tokensBySourceFromChunks([chunkRow('DOC-1', undefined as unknown as number), chunkRow('DOC-1', 50)]);
    expect(totals).toEqual({ 'DOC-1': 50 });
  });
});

describe('summariseCorpusVolume', () => {
  it('totals the corpus across projects', () => {
    const vol = summariseCorpusVolume(
      selection([['MIGRATION', ['DOC-1'], ['THR-1']]]),
      PROJECTS,
      { 'DOC-1': 1000, 'THR-1': 500 },
      0,
      NOW,
      null
    );
    expect(vol.contentTokens).toBe(1500);
    expect(vol.byProject[0].documents).toBe(1);
    expect(vol.byProject[0].threads).toBe(1);
  });

  it('counts a source with no measured chunk as zero, not as missing', () => {
    // Cas réel : une source enregistrée mais pas encore extraite. Elle ne
    // pèse effectivement rien dans le corpus.
    const vol = summariseCorpusVolume(selection([['MIGRATION', ['DOC-1'], []]]), PROJECTS, {}, 0, NOW, null);
    expect(vol.contentTokens).toBe(0);
    expect(vol.byProject[0].documents).toBe(1);
  });

  it('excludes the content of a source over the per-source cap, as the renderer does', () => {
    // §6.2 : au-delà du plafond la source bascule en `index_seul`, son
    // contenu n'est PAS publié. La compter gonflerait la jauge d'un volume
    // qui n'atteint jamais le GEM.
    const vol = summariseCorpusVolume(
      selection([['MIGRATION', ['DOC-1', 'DOC-2'], []]]),
      PROJECTS,
      { 'DOC-1': 100, 'DOC-2': 50_000 },
      10_000,
      NOW,
      null
    );
    expect(vol.contentTokens).toBe(100);
    expect(vol.byProject[0].indexOnlySources).toBe(1);
  });

  it('counts everything when no cap is configured', () => {
    // Plafond 0 = aucune bascule (défaut) : rien n'est écarté.
    const vol = summariseCorpusVolume(
      selection([['MIGRATION', ['DOC-1'], []]]),
      PROJECTS,
      { 'DOC-1': 50_000 },
      0,
      NOW,
      null
    );
    expect(vol.contentTokens).toBe(50_000);
    expect(vol.byProject[0].indexOnlySources).toBe(0);
  });

  it('weighs a multi-project source once in the ranking', () => {
    // `effectiveDriveProjectCodes` place une même source dans plusieurs
    // corpus : la lister deux fois ferait croire à un doublon de volume.
    const vol = summariseCorpusVolume(
      selection([
        ['MIGRATION', ['DOC-1'], []],
        ['CIRCE', ['DOC-1'], []]
      ]),
      PROJECTS,
      { 'DOC-1': 800 },
      0,
      NOW,
      null
    );
    expect(vol.heaviestSources.filter(s => s.id === 'DOC-1')).toHaveLength(1);
  });

  it('ranks the heaviest sources first, flagging those over the cap', () => {
    const vol = summariseCorpusVolume(
      selection([['MIGRATION', ['DOC-1', 'DOC-2', 'DOC-3'], []]]),
      PROJECTS,
      { 'DOC-1': 100, 'DOC-2': 90_000, 'DOC-3': 5_000 },
      10_000,
      NOW,
      null
    );
    expect(vol.heaviestSources.map(s => s.id)).toEqual(['DOC-2', 'DOC-3', 'DOC-1']);
    expect(vol.heaviestSources[0].overBudget).toBe(true);
    expect(vol.heaviestSources[1].overBudget).toBe(false);
  });

  it('orders projects by weight, so the one to trim comes first', () => {
    const vol = summariseCorpusVolume(
      selection([
        ['LIGHT', ['DOC-1'], []],
        ['HEAVY', ['DOC-2'], []]
      ]),
      PROJECTS,
      { 'DOC-1': 10, 'DOC-2': 9_000 },
      0,
      NOW,
      null
    );
    expect(vol.byProject.map(p => p.projectCode)).toEqual(['HEAVY', 'LIGHT']);
  });

  it('reports the share of the GEM budget', () => {
    const vol = summariseCorpusVolume(selection([['MIGRATION', ['DOC-1'], []]]), PROJECTS, { 'DOC-1': 250_000 }, 0, NOW, null);
    expect(vol.budgetUsedPercent).toBe(25);
  });

  it('carries the last real render alongside, since the estimate omits formatting overhead', () => {
    const last = { at: '2026-08-27T09:00:00.000Z', estimatedTokens: 12_345, budgetUsedPercent: 1.23, filesWritten: 4 };
    const vol = summariseCorpusVolume(selection([['MIGRATION', ['DOC-1'], []]]), PROJECTS, { 'DOC-1': 12_000 }, 0, NOW, last);
    expect(vol.lastRender).toEqual(last);
    // L'estimation est structurellement inférieure au rendu : le front-matter,
    // les en-têtes et le fichier INDEX ne sont pas comptés.
    expect(vol.contentTokens).toBeLessThan(last.estimatedTokens);
  });

  it('falls back to the project code when the referentiel has no label for it', () => {
    const vol = summariseCorpusVolume(selection([['NON_CLASSE', [], ['THR-1']]]), PROJECTS, { 'THR-1': 10 }, 0, NOW, null);
    expect(vol.byProject[0].label).toBe('NON_CLASSE');
  });

  it('keeps an empty active project visible with a zero total', () => {
    // Un projet actif dont la dernière source vient d'être retirée doit
    // rester affiché : sa disparition de la jauge serait indistinguable
    // d'un projet jamais configuré.
    const vol = summariseCorpusVolume(selection([['MIGRATION', [], []]]), PROJECTS, {}, 0, NOW, null);
    expect(vol.byProject).toHaveLength(1);
    expect(vol.byProject[0].contentTokens).toBe(0);
  });
});
