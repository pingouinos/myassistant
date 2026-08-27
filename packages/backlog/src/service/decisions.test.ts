/**
 * Les fonctions pures du service décisions : garde d'ancrage des preuves et
 * moteur de recherche. Le reste du service passe par SheetRepository, donc
 * par SpreadsheetApp, et n'est pas testable hors GAS.
 */
import { describe, expect, it } from 'vitest';
import { DecisionEntry } from '@myassistant/core';
import {
  evidenceTargetRejection,
  isProbativeRelation,
  matchesDecisionQuery,
  unaddressedSourceIds,
  PROBATIVE_RELATIONS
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

describe('isProbativeRelation', () => {
  it('covers the four relations that assert a text supports or contradicts a decision', () => {
    expect([...PROBATIVE_RELATIONS]).toEqual(['derived_from', 'confirmed_by', 'supports', 'contradicts']);
  });

  it('leaves navigational relations out', () => {
    expect(isProbativeRelation('mentions')).toBe(false);
    expect(isProbativeRelation('supersedes')).toBe(false);
  });
});

describe('evidenceTargetRejection', () => {
  it('refuses to anchor a proof on a chunk, whose text changes on every scan', () => {
    // Le coeur de §4.3.9bis : une preuve dont le texte peut bouger après
    // coup n'est plus une preuve.
    const rejection = evidenceTargetRejection('confirmed_by', 'CHK-000042');
    expect(rejection).toContain('CHK-000042');
    expect(rejection).toContain('CRV-');
  });

  it('accepts a frozen revision as the ideal anchor', () => {
    expect(evidenceTargetRejection('derived_from', 'CRV-0123456789ab')).toBeNull();
  });

  it.each([['THR-000073'], ['MTG-000012'], ['DOC-000412']])(
    'accepts the whole source %s when no precise anchor is known (§7)',
    targetId => {
      expect(evidenceTargetRejection('supports', targetId)).toBeNull();
    }
  );

  it('lets a navigational relation point at a chunk', () => {
    // `mentions` ne prétend à aucune preuve : le contenu mutable est sans
    // conséquence pour elle.
    expect(evidenceTargetRejection('mentions', 'CHK-000042')).toBeNull();
  });

  it('refuses an empty target rather than writing a dangling edge', () => {
    expect(evidenceTargetRejection('supports', '')).toContain('cible');
  });
});

describe('matchesDecisionQuery', () => {
  it('returns everything on an empty query', () => {
    expect(matchesDecisionQuery(decision(), [], {})).toBe(true);
  });

  it('requires ALL requested codes, so project and subject intersect', () => {
    // « Les décisions du projet X sur le sujet Y » : c'est un ET, pas un OU.
    const labels = ['MIGRATION', 'INTEROPERABILITE', 'CATIA_V5R33'];
    expect(matchesDecisionQuery(decision(), labels, { labelCodes: ['MIGRATION', 'INTEROPERABILITE'] })).toBe(true);
    expect(matchesDecisionQuery(decision(), labels, { labelCodes: ['MIGRATION', 'ABSENT'] })).toBe(false);
  });

  it('excludes a decision carrying no label at all from any faceted query', () => {
    // Ce qui justifie d'exiger un label à la confirmation : sans lui, la
    // décision est invisible à la recherche par facettes.
    expect(matchesDecisionQuery(decision(), [], { labelCodes: ['MIGRATION'] })).toBe(false);
  });

  it('filters on status', () => {
    expect(matchesDecisionQuery(decision({ statut: 'candidate' }), [], { statut: 'confirmed' })).toBe(false);
    expect(matchesDecisionQuery(decision({ statut: 'confirmed' }), [], { statut: 'confirmed' })).toBe(true);
  });

  it('searches the four content fields, not just the object', () => {
    expect(matchesDecisionQuery(decision(), [], { text: 'AP242' })).toBe(true);
    expect(matchesDecisionQuery(decision(), [], { text: 'IGES' })).toBe(true);
    expect(matchesDecisionQuery(decision(), [], { text: 'geometrique' })).toBe(true);
  });

  it('ignores case and accents, in both the needle and the text', () => {
    // Sans ça, chercher « tolerance » ne trouve pas « tolérance » : la
    // moitié des recherches en français échouent silencieusement.
    expect(matchesDecisionQuery(decision(), [], { text: 'TOLERANCE' })).toBe(true);
    expect(matchesDecisionQuery(decision({ objet: 'Modele de donnees' }), [], { text: 'modèle' })).toBe(true);
  });

  it('does not match across the boundary between two fields', () => {
    // Les champs sont joints par un séparateur : une sous-chaîne à cheval
    // sur deux d'entre eux serait un faux positif.
    expect(matchesDecisionQuery(decision({ objet: 'alpha', decision: 'beta' }), [], { text: 'alphabeta' })).toBe(false);
  });

  it('treats a blank search box as no filter', () => {
    expect(matchesDecisionQuery(decision(), [], { text: '   ' })).toBe(true);
  });

  it('combines every criterion as a conjunction', () => {
    const labels = ['MIGRATION'];
    expect(matchesDecisionQuery(decision(), labels, { labelCodes: ['MIGRATION'], statut: 'confirmed', text: 'STEP' })).toBe(true);
    expect(matchesDecisionQuery(decision(), labels, { labelCodes: ['MIGRATION'], statut: 'candidate', text: 'STEP' })).toBe(false);
  });
});

describe('unaddressedSourceIds', () => {
  const threads = [{ id: 'THR-000001' }, { id: 'THR-000002' }, { id: 'THR-000003' }];

  it('keeps every thread when no decision cites any of them', () => {
    expect(unaddressedSourceIds([], threads).map(t => t.id)).toEqual(['THR-000001', 'THR-000002', 'THR-000003']);
  });

  it('drops a thread a decision already cites', () => {
    const links = [{ sourceId: 'DEC-000001', targetId: 'THR-000002' }];
    expect(unaddressedSourceIds(links, threads).map(t => t.id)).toEqual(['THR-000001', 'THR-000003']);
  });

  it('ignores links coming from anything other than a decision', () => {
    // Le cas qui viderait la file à tort : une action née d'un fil ne
    // formalise aucun arbitrage, le fil reste donc à traiter.
    const links = [
      { sourceId: 'ACT-000001', targetId: 'THR-000001' },
      { sourceId: 'MTG-000001', targetId: 'THR-000002' },
      { sourceId: 'TSK-000001', targetId: 'THR-000003' }
    ];
    expect(unaddressedSourceIds(links, threads)).toHaveLength(3);
  });

  it('ignores the direction: a link INTO a decision does not count as addressed', () => {
    // `THR --mentions--> DEC` ne dit pas que le fil a produit la décision.
    const links = [{ sourceId: 'THR-000001', targetId: 'DEC-000001' }];
    expect(unaddressedSourceIds(links, threads)).toHaveLength(3);
  });

  it('handles several decisions citing the same thread without duplicating the exclusion', () => {
    const links = [
      { sourceId: 'DEC-000001', targetId: 'THR-000001' },
      { sourceId: 'DEC-000002', targetId: 'THR-000001' }
    ];
    expect(unaddressedSourceIds(links, threads).map(t => t.id)).toEqual(['THR-000002', 'THR-000003']);
  });
});
