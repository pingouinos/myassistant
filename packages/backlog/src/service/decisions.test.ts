/**
 * Le moteur de recherche du service décisions, seule fonction pure du
 * service : le reste passe par SheetRepository, donc par SpreadsheetApp,
 * et n'est pas testable hors GAS.
 */
import { describe, expect, it } from 'vitest';
import { DecisionEntry } from '@myassistant/core';
import { matchesDecisionQuery } from './decisions';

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

describe('matchesDecisionQuery', () => {
  it('returns everything on an empty query', () => {
    expect(matchesDecisionQuery(decision(), {})).toBe(true);
  });

  it('filters on the main project', () => {
    expect(matchesDecisionQuery(decision(), { projetPrincipal: 'MIGRATION' })).toBe(true);
    expect(matchesDecisionQuery(decision(), { projetPrincipal: 'AUTRE' })).toBe(false);
  });

  it('filters on status', () => {
    expect(matchesDecisionQuery(decision({ statut: 'candidate' }), { statut: 'confirmed' })).toBe(false);
    expect(matchesDecisionQuery(decision({ statut: 'confirmed' }), { statut: 'confirmed' })).toBe(true);
  });

  it('searches the four content fields, not just the object', () => {
    expect(matchesDecisionQuery(decision(), { text: 'AP242' })).toBe(true);
    expect(matchesDecisionQuery(decision(), { text: 'IGES' })).toBe(true);
    expect(matchesDecisionQuery(decision(), { text: 'geometrique' })).toBe(true);
  });

  it('ignores case and accents, in both the needle and the text', () => {
    // Sans ça, chercher « tolerance » ne trouve pas « tolérance » : la
    // moitié des recherches en français échouent silencieusement.
    expect(matchesDecisionQuery(decision(), { text: 'TOLERANCE' })).toBe(true);
    expect(matchesDecisionQuery(decision({ objet: 'Modele de donnees' }), { text: 'modèle' })).toBe(true);
  });

  it('does not match across the boundary between two fields', () => {
    // Les champs sont joints par un séparateur : une sous-chaîne à cheval
    // sur deux d'entre eux serait un faux positif.
    expect(matchesDecisionQuery(decision({ objet: 'alpha', decision: 'beta' }), { text: 'alphabeta' })).toBe(false);
  });

  it('treats a blank search box as no filter', () => {
    expect(matchesDecisionQuery(decision(), { text: '   ' })).toBe(true);
  });

  it('combines every criterion as a conjunction', () => {
    expect(matchesDecisionQuery(decision(), { projetPrincipal: 'MIGRATION', statut: 'confirmed', text: 'STEP' })).toBe(true);
    expect(matchesDecisionQuery(decision(), { projetPrincipal: 'MIGRATION', statut: 'candidate', text: 'STEP' })).toBe(false);
  });
});
