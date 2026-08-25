/**
 * Le graphe inter-entités (ARCHITECTURE.md §4.5) — feuille `LINKS` du
 * classeur partagé `MyAssistant_Index` (§4.3bis, `indexSpreadsheetId` —
 * pas le référentiel curaté `MyAssistant_Reference`). C'est la pièce qui
 * casse les silos : une action pointe vers le fil de mail qui l'a produite,
 * une tâche de planning vers la note qui justifie un report.
 *
 * Écrit par les trois modules (seule exception à la règle d'or #7 "un type
 * d'entité, un seul module écrivain") — voir core/ids pour pourquoi ça ne
 * collisionne jamais : l'identifiant est dérivé du triplet, pas une
 * séquence. L'ID de classeur est passé en paramètre par l'appelant (jamais
 * résolu ici via core/config) pour garder ce module pur/testable hors GAS.
 */

import { Ids } from '../ids';
import { SheetRepository, Entity, Schema } from '../data';

/**
 * Les onze relations de ARCHITECTURE.md §4.5, dans l'ordre de la spec.
 * Deux familles, que le type ne distingue pas mais que les appelants
 * doivent respecter :
 *
 * - **probatoires** (`derived_from`, `confirmed_by`, `supports`,
 *   `contradicts`) — elles affirment qu'un texte précis étaye ou infirme
 *   une entité métier. Elles ciblent donc une révision immuable `CRV`,
 *   jamais un `CHK` dont le contenu courant peut encore changer (§4.3.9bis) :
 *   une preuve dont le texte bouge après coup n'est plus une preuve.
 * - **structurelles** (`supersedes`, `implements`, `addresses`, `blocks`,
 *   `documents`, `replaces`, `mentions`) — elles relient deux entités sans
 *   prétendre à un ancrage textuel.
 *
 * Une relation affirme toujours quelque chose de plus précis que « les deux
 * entités parlent du même sujet » : les rapprochements par projet ou par
 * thème passent par `ENTITY_LABELS` (règle d'or #7 ter), jamais par une
 * arête, sans quoi le graphe explose sans gagner de sens.
 */
export const RELATIONS = [
  'derived_from',
  'confirmed_by',
  'supports',
  'contradicts',
  'supersedes',
  'implements',
  'addresses',
  'blocks',
  'documents',
  'replaces',
  'mentions'
] as const;

export type Relation = typeof RELATIONS[number];

export interface Link extends Entity {
  sourceId: string;
  targetId: string;
  relation: Relation;
  createdBy: string;
}

export interface LinkedEntity {
  id: string;
  relation: Relation;
}

export const LINKS_SHEET_NAME = 'LINKS';

export const LINKS_SCHEMA: Schema<Link> = {
  id: { column: 'id', type: 'string' },
  sourceId: { column: 'sourceId', type: 'string' },
  targetId: { column: 'targetId', type: 'string' },
  relation: { column: 'relation', type: 'string' },
  createdBy: { column: 'createdBy', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

export class LinkGraph {
  private static repo(referentielSpreadsheetId: string): SheetRepository<Link> {
    return new SheetRepository<Link>(referentielSpreadsheetId, LINKS_SHEET_NAME, LINKS_SCHEMA);
  }

  /**
   * Idempotent : la même arête (source, relation, cible) ne crée jamais de
   * doublon, l'ID étant dérivé du contenu — un second passage du
   * connecteur qui relie deux fois les mêmes entités est donc un no-op.
   */
  static link(referentielSpreadsheetId: string, sourceId: string, targetId: string, relation: Relation, createdBy = ''): Link {
    const repo = LinkGraph.repo(referentielSpreadsheetId);
    const id = Ids.linkId(sourceId, relation, targetId);
    const existing = repo.findById(id);
    if (existing) return existing;
    return repo.insertWithId({ id, sourceId, targetId, relation, createdBy, status: 'active' });
  }

  /** Entités que `id` référence (arêtes sortantes), optionnellement filtrées par relation. */
  static neighbors(referentielSpreadsheetId: string, id: string, relation?: Relation): LinkedEntity[] {
    return LinkGraph.repo(referentielSpreadsheetId)
      .findAll()
      .filter(l => l.sourceId === id && (!relation || l.relation === relation))
      .map(l => ({ id: l.targetId, relation: l.relation }));
  }

  /** Entités qui référencent `id` (arêtes entrantes), optionnellement filtrées par relation. */
  static backlinks(referentielSpreadsheetId: string, id: string, relation?: Relation): LinkedEntity[] {
    return LinkGraph.repo(referentielSpreadsheetId)
      .findAll()
      .filter(l => l.targetId === id && (!relation || l.relation === relation))
      .map(l => ({ id: l.sourceId, relation: l.relation }));
  }

  static unlink(referentielSpreadsheetId: string, sourceId: string, targetId: string, relation: Relation): void {
    const repo = LinkGraph.repo(referentielSpreadsheetId);
    const id = Ids.linkId(sourceId, relation, targetId);
    if (repo.findById(id)) repo.softDelete(id);
  }
}
