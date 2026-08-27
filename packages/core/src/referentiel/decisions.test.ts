/**
 * Les gardes de D-014 : immuabilité du contenu après confirmation et
 * transitions de statut. Ce sont des fonctions pures, donc testées ici
 * directement ; le service `backlog` ne fait que les appliquer.
 */
import { describe, expect, it } from 'vitest';
import {
  DECISION_STATUSES,
  DECISION_FROZEN_FIELDS,
  DecisionEntry,
  DecisionStatus,
  decisionFrozenViolations,
  isAllowedDecisionTransition,
  isDecisionFrozen,
  isValidDecisionStatus,
  isValidRaidType,
  RAID_TYPES
} from './types';

function decision(overrides: Partial<DecisionEntry> = {}): DecisionEntry {
  return {
    id: 'DEC-000001',
    objet: "Format d'échange CATIA vers Capital",
    decision: 'Passer par STEP AP242',
    alternativesEcartees: 'IGES, export natif',
    motif: 'Seul format couvrant la tolérance géométrique',
    statut: 'candidate',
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

describe('DECISION_STATUSES', () => {
  it('matches the four states of ARCHITECTURE.md §7', () => {
    expect([...DECISION_STATUSES]).toEqual(['candidate', 'confirmed', 'superseded', 'revoked']);
  });

  it.each([['candidate'], ['confirmed'], ['superseded'], ['revoked']])('accepts %j from an untyped source', value => {
    expect(isValidDecisionStatus(value)).toBe(true);
  });

  it.each([['draft'], ['Confirmed'], [''], [null], [42]])('rejects %j', value => {
    expect(isValidDecisionStatus(value)).toBe(false);
  });
});

describe('isDecisionFrozen', () => {
  it('leaves a candidate editable', () => {
    expect(isDecisionFrozen('candidate')).toBe(false);
  });

  it.each([['confirmed'], ['superseded'], ['revoked']])('freezes %s', statut => {
    expect(isDecisionFrozen(statut as DecisionStatus)).toBe(true);
  });
});

describe('decisionFrozenViolations', () => {
  it('allows any edit while the decision is a candidate', () => {
    const violations = decisionFrozenViolations(decision(), { objet: 'Autre objet', motif: 'Autre motif' });
    expect(violations).toEqual([]);
  });

  it('reports every frozen field a confirmed decision would lose', () => {
    const violations = decisionFrozenViolations(decision({ statut: 'confirmed' }), {
      objet: 'Objet réécrit',
      motif: 'Motif réécrit'
    });
    expect(violations).toEqual(['objet', 'motif']);
  });

  it('treats rewriting a frozen field with its current value as a no-op, not a violation', () => {
    // Le cas qui rendrait la garde inutilisable : une UI renvoie le
    // formulaire entier à chaque enregistrement. Si l'égalité comptait
    // comme une violation, changer la seule date de revue deviendrait
    // impossible sur une décision confirmée.
    const current = decision({ statut: 'confirmed' });
    const violations = decisionFrozenViolations(current, {
      objet: current.objet,
      decision: current.decision,
      dateRevue: '2026-09-01'
    });
    expect(violations).toEqual([]);
  });

  it('never blocks the fields that carry a confirmed decision through its life', () => {
    // statut, dateRevue, decideurs et confidentiality doivent rester
    // modifiables : ce sont eux qui portent l'après-confirmation (D-014).
    const violations = decisionFrozenViolations(decision({ statut: 'confirmed' }), {
      statut: 'revoked',
      dateRevue: '2026-12-01',
      decideurs: ['MARTIN', 'DUPONT'],
      confidentiality: 'restricted'
    });
    expect(violations).toEqual([]);
  });

  it('freezes exactly the five content fields of §7', () => {
    expect([...DECISION_FROZEN_FIELDS]).toEqual(['objet', 'decision', 'alternativesEcartees', 'motif', 'dateEffet']);
  });
});

describe('isAllowedDecisionTransition', () => {
  it('lets a candidate be confirmed or abandoned', () => {
    expect(isAllowedDecisionTransition('candidate', 'confirmed')).toBe(true);
    expect(isAllowedDecisionTransition('candidate', 'revoked')).toBe(true);
  });

  it('lets a confirmed decision be replaced or revoked', () => {
    expect(isAllowedDecisionTransition('confirmed', 'superseded')).toBe(true);
    expect(isAllowedDecisionTransition('confirmed', 'revoked')).toBe(true);
  });

  it('never un-confirms a decision', () => {
    // Le retour arrière rouvrirait l'édition d'un contenu déjà figé et
    // viderait l'immuabilité de D-014 de son sens.
    expect(isAllowedDecisionTransition('confirmed', 'candidate')).toBe(false);
  });

  it.each([
    ['superseded', 'candidate'],
    ['superseded', 'confirmed'],
    ['revoked', 'confirmed'],
    ['revoked', 'candidate']
  ])('treats %s as terminal (no move to %s)', (from, to) => {
    expect(isAllowedDecisionTransition(from as DecisionStatus, to as DecisionStatus)).toBe(false);
  });

  it('accepts a no-op transition, so re-saving a decision never fails on its own status', () => {
    DECISION_STATUSES.forEach(statut => {
      expect(isAllowedDecisionTransition(statut, statut)).toBe(true);
    });
  });

  it('does not allow skipping confirmation to reach superseded', () => {
    expect(isAllowedDecisionTransition('candidate', 'superseded')).toBe(false);
  });
});

describe('RAID_TYPES', () => {
  it('matches the four kinds of ARCHITECTURE.md §7', () => {
    expect([...RAID_TYPES]).toEqual(['risque', 'hypothese', 'issue', 'dependance']);
  });

  it.each([['risk'], ['Risque'], [''], [undefined]])('rejects %j', value => {
    expect(isValidRaidType(value)).toBe(false);
  });
});
