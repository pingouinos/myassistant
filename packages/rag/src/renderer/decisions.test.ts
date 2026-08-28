/**
 * Le cœur pur de la publication des décisions. L'enjeu n'est pas le
 * Markdown produit : c'est qu'aucune décision adossée à une source
 * confidentielle n'atteigne le corpus GEM. Reformuler un fil `restricted`
 * en trois lignes serait sinon un contournement propre de la règle d'or #11.
 */
import { describe, expect, it } from 'vitest';
import { Confidentiality, DecisionEntry, DecisionStatus } from '@myassistant/core';
import {
  buildEvidenceConfidentiality,
  decisionProjectCodes,
  effectiveConfidentiality,
  renderDecisionsMarkdown,
  selectDecisionsForProject,
  DecisionEdge,
  DecisionSelectionInput
} from './decisions';

function decision(overrides: Partial<DecisionEntry> = {}): DecisionEntry {
  return {
    id: 'DEC-000001',
    objet: "Format d'échange CATIA vers Capital",
    decision: 'Passer par STEP AP242',
    alternativesEcartees: 'IGES, export natif',
    motif: 'Seul format couvrant la tolérance géométrique',
    statut: 'confirmed',
    dateDecision: '2026-03-12',
    dateEffet: '2026-04-01',
    dateRevue: '',
    decideurs: ['MARTIN'],
    projetPrincipal: 'MIGRATION',
    confidentiality: 'normal',
    createdAt: '',
    updatedAt: '',
    status: 'active',
    ...overrides
  };
}

function input(overrides: Partial<DecisionSelectionInput> = {}): DecisionSelectionInput {
  return {
    decision: decision(),
    projectCodes: ['MIGRATION'],
    confidentiality: { level: 'normal', unresolved: [] },
    evidence: [],
    ...overrides
  };
}

const NOW = '2026-08-28T10:00:00.000Z';

describe('effectiveConfidentiality', () => {
  it('keeps a normal decision with normal evidence publishable', () => {
    const result = effectiveConfidentiality('normal', [{ id: 'THR-1', relation: 'derived_from' }], { 'THR-1': 'normal' });
    expect(result).toEqual({ level: 'normal', unresolved: [] });
  });

  it('excludes a normal decision as soon as ONE proof is restricted', () => {
    // Le cœur de §7 : la reformulation ne doit jamais devenir une voie de
    // contournement de l'exclusion du corpus.
    const result = effectiveConfidentiality(
      'normal',
      [{ id: 'THR-1', relation: 'derived_from' }, { id: 'THR-2', relation: 'supports' }],
      { 'THR-1': 'normal', 'THR-2': 'restricted' }
    );
    expect(result.level).toBe('restricted');
  });

  it('keeps a restricted decision restricted even with only normal evidence', () => {
    const result = effectiveConfidentiality('restricted', [{ id: 'THR-1', relation: 'derived_from' }], { 'THR-1': 'normal' });
    expect(result.level).toBe('restricted');
  });

  it('fails closed on an unresolvable proof, and says which one', () => {
    // Un lien pendant ne peut pas être déclaré inoffensif : on ignore ce
    // qu'il pointait. Le traiter comme `normal` publierait une décision dont
    // une preuve a pu être confidentielle.
    const result = effectiveConfidentiality('normal', [{ id: 'THR-GONE', relation: 'supports' }], {});
    expect(result.level).toBe('restricted');
    expect(result.unresolved).toEqual(['THR-GONE']);
  });

  it('ignores supersedes edges, which point at a decision and not at a source', () => {
    // Une décision remplacée n'est pas une preuve : la compter ferait
    // dépendre la publication d'un arbitrage de la confidentialité d'un
    // autre, sans rapport avec ses sources.
    const result = effectiveConfidentiality('normal', [{ id: 'DEC-000009', relation: 'supersedes' }], {});
    expect(result).toEqual({ level: 'normal', unresolved: [] });
  });

  it('publishes a decision with no evidence at all', () => {
    // Une décision saisie à la main, sans source rattachée, reste publiable :
    // son niveau propre fait foi.
    expect(effectiveConfidentiality('normal', [], {}).level).toBe('normal');
  });
});

describe('buildEvidenceConfidentiality', () => {
  const documents = [{ id: 'DOC-1', confidentiality: 'normal' as Confidentiality }, { id: 'DOC-2', confidentiality: 'restricted' as Confidentiality }];
  const threads = [{ id: 'THR-1', confidentiality: 'restricted' as Confidentiality }];
  const meetings = [{ id: 'MTG-1', docId: 'DOC-2' }];
  const revisions = [{ id: 'CRV-1', sourceId: 'DOC-1' }, { id: 'CRV-2', sourceId: 'THR-1' }];
  const chunks = [{ id: 'CHK-1', sourceId: 'DOC-2' }];

  it('resolves a frozen revision through to its source', () => {
    // Le maillon qui compte : une CRV ne porte pas de confidentialité propre.
    // Sauter cette résolution la rendrait "non résolue" et exclurait la
    // décision à tort.
    const map = buildEvidenceConfidentiality(documents, threads, meetings, revisions, chunks);
    expect(map['CRV-1']).toBe('normal');
    expect(map['CRV-2']).toBe('restricted');
  });

  it('resolves a meeting through its note', () => {
    const map = buildEvidenceConfidentiality(documents, threads, meetings, revisions, chunks);
    expect(map['MTG-1']).toBe('restricted');
  });

  it('resolves a chunk through its source', () => {
    const map = buildEvidenceConfidentiality(documents, threads, meetings, revisions, chunks);
    expect(map['CHK-1']).toBe('restricted');
  });

  it('leaves an unknown id undefined, so the caller fails closed', () => {
    const map = buildEvidenceConfidentiality(documents, threads, meetings, revisions, chunks);
    expect(map['THR-UNKNOWN']).toBeUndefined();
  });

  it('leaves a revision undefined when its source is gone', () => {
    const map = buildEvidenceConfidentiality([], [], [], [{ id: 'CRV-9', sourceId: 'DOC-GONE' }], []);
    expect(map['CRV-9']).toBeUndefined();
  });
});

describe('decisionProjectCodes', () => {
  const known = new Set(['MIGRATION', 'CIRCE']);

  it('uses the decision own validated labels', () => {
    const codes = decisionProjectCodes(decision({ projetPrincipal: '' }), ['MIGRATION', 'CIRCE'], known);
    expect(codes).toEqual(['MIGRATION', 'CIRCE']);
  });

  it('falls back on projetPrincipal so a decision without a project label is still published', () => {
    expect(decisionProjectCodes(decision({ projetPrincipal: 'CIRCE' }), [], known)).toEqual(['CIRCE']);
  });

  it('ignores subject labels that are not project codes', () => {
    // `INTEROPERABILITE` est un sujet, pas un projet : il ne crée pas de
    // corpus et ne doit pas être confondu avec un périmètre.
    const codes = decisionProjectCodes(decision({ projetPrincipal: '' }), ['INTEROPERABILITE', 'MIGRATION'], known);
    expect(codes).toEqual(['MIGRATION']);
  });

  it('never duplicates a code carried both as label and as projetPrincipal', () => {
    expect(decisionProjectCodes(decision({ projetPrincipal: 'MIGRATION' }), ['MIGRATION'], known)).toEqual(['MIGRATION']);
  });

  it('returns nothing for a decision attached to no known project', () => {
    expect(decisionProjectCodes(decision({ projetPrincipal: 'INCONNU' }), [], known)).toEqual([]);
  });
});

describe('selectDecisionsForProject', () => {
  it('never publishes a candidate', () => {
    const selection = selectDecisionsForProject([input({ decision: decision({ statut: 'candidate' }) })], 'MIGRATION');
    expect(selection.current).toEqual([]);
    expect(selection.historical).toEqual([]);
    // Un brouillon n'est pas une perte : il ne doit pas polluer la liste des
    // exclusions, qui sert à repérer ce qui aurait dû être publié.
    expect(selection.excluded).toEqual([]);
  });

  it('publishes a confirmed decision in the current section', () => {
    const selection = selectDecisionsForProject([input()], 'MIGRATION');
    expect(selection.current).toHaveLength(1);
  });

  it.each([['superseded'], ['revoked']])('routes a %s decision to the historical section', statut => {
    const selection = selectDecisionsForProject([input({ decision: decision({ statut: statut as DecisionStatus }) })], 'MIGRATION');
    expect(selection.historical).toHaveLength(1);
    expect(selection.current).toEqual([]);
  });

  it('excludes a restricted decision and says why', () => {
    const selection = selectDecisionsForProject(
      [input({ confidentiality: { level: 'restricted', unresolved: [] } })],
      'MIGRATION'
    );
    expect(selection.current).toEqual([]);
    expect(selection.excluded).toEqual([{ id: 'DEC-000001', reason: 'restricted' }]);
  });

  it('distinguishes an exclusion caused by a dangling proof', () => {
    // Les deux exclusions n'appellent pas la même action : l'une est un
    // arbitrage de confidentialité, l'autre un lien à réparer.
    const selection = selectDecisionsForProject(
      [input({ confidentiality: { level: 'restricted', unresolved: ['THR-GONE'] } })],
      'MIGRATION'
    );
    expect(selection.excluded).toEqual([{ id: 'DEC-000001', reason: 'unresolved_evidence' }]);
  });

  it('leaves out a decision belonging to another project', () => {
    const selection = selectDecisionsForProject([input({ projectCodes: ['CIRCE'] })], 'MIGRATION');
    expect(selection.current).toEqual([]);
    expect(selection.excluded).toEqual([]);
  });

  it('publishes a multi-project decision in each of its projects', () => {
    const shared = input({ projectCodes: ['MIGRATION', 'CIRCE'] });
    expect(selectDecisionsForProject([shared], 'MIGRATION').current).toHaveLength(1);
    expect(selectDecisionsForProject([shared], 'CIRCE').current).toHaveLength(1);
  });
});

describe('renderDecisionsMarkdown', () => {
  const evidence: DecisionEdge[] = [
    { id: 'CRV-0123456789ab', relation: 'confirmed_by' },
    { id: 'DEC-000009', relation: 'supersedes' }
  ];

  it('tells the GEM that the historical section is not applicable', () => {
    // Sans cette instruction, un GEM traite une décision remplacée comme
    // en vigueur — pire que de ne pas la publier.
    const md = renderDecisionsMarkdown('Migration PLM', 'MIGRATION', { current: [], historical: [input()], excluded: [] }, NOW);
    expect(md).toContain('Historique');
    expect(md).toMatch(/ne jamais les présenter comme applicables/);
  });

  it('publishes the full content of a decision in force', () => {
    const md = renderDecisionsMarkdown('Migration PLM', 'MIGRATION', { current: [input({ evidence })], historical: [], excluded: [] }, NOW);
    expect(md).toContain("Format d'échange CATIA vers Capital");
    expect(md).toContain('Passer par STEP AP242');
    expect(md).toContain('Seul format couvrant la tolérance géométrique');
    expect(md).toContain('IGES, export natif');
  });

  it('cites evidence by id and separates the superseded link', () => {
    const md = renderDecisionsMarkdown('Migration PLM', 'MIGRATION', { current: [input({ evidence })], historical: [], excluded: [] }, NOW);
    expect(md).toContain('**Preuves** : `CRV-0123456789ab` (confirmed_by)');
    expect(md).toContain('**Remplace** : `DEC-000009`');
    // La décision remplacée ne doit pas apparaître comme une preuve.
    expect(md).not.toMatch(/Preuves[^\n]*DEC-000009/);
  });

  it('keeps the historical section compact — no rationale for a stale call', () => {
    // Reproduire le motif d'un arbitrage périmé consomme du budget pour une
    // information qui n'a plus cours.
    const stale = input({ decision: decision({ statut: 'superseded', motif: 'Motif périmé à ne pas publier' }) });
    const md = renderDecisionsMarkdown('Migration PLM', 'MIGRATION', { current: [], historical: [stale], excluded: [] }, NOW);
    expect(md).not.toContain('Motif périmé à ne pas publier');
    expect(md).toContain('DEC-000001');
  });

  it('still produces a file when nothing is publishable, to keep the Drive URL stable', () => {
    // Un GEM qui a attaché ce fichier en source perdrait la référence si on
    // cessait de l'écrire dès qu'un projet passe une génération à vide.
    const md = renderDecisionsMarkdown('Migration PLM', 'MIGRATION', { current: [], historical: [], excluded: [] }, NOW);
    expect(md).toContain('Migration PLM');
    expect(md).toContain('Aucune décision publiable');
  });

  it('never leaks an excluded decision into the file', () => {
    const md = renderDecisionsMarkdown(
      'Migration PLM',
      'MIGRATION',
      { current: [], historical: [], excluded: [{ id: 'DEC-000042', reason: 'restricted' }] },
      NOW
    );
    expect(md).not.toContain('DEC-000042');
  });
});
