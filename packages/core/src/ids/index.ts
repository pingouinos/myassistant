/**
 * Identifiants globaux (ARCHITECTURE.md §4.4). Format `{PREFIXE}-{SEQUENCE}`,
 * ex. `DOC-000412`, `THR-000073`, `ACT-000087`.
 *
 * Contrainte majeure : `PropertiesService` et `LockService` sont cloisonnés
 * par projet Apps Script. Trois projets standalone = trois compteurs
 * mutuellement aveugles. La règle qui neutralise le risque de collision :
 * **un type d'entité, un seul module écrivain** (voir la table du §4.4) —
 * tant qu'elle tient, deux séquences différentes ne se chevauchent jamais.
 *
 * Seule exception, `LNK` (écrit par les trois modules) : son identifiant
 * n'est pas une séquence mais un hash du triplet (source, relation, cible),
 * donc idempotent par construction sans compteur ni verrou partagé.
 */

import { LockTimeoutError } from '../errors';

export type EntityPrefix = 'SRC' | 'DOC' | 'CHK' | 'THR' | 'MSG' | 'MTG' | 'ACT' | 'TSK' | 'DEC' | 'RSK';

const SEQUENCE_WIDTH = 6;
const LOCK_TIMEOUT_MS = 30000;

export class Ids {
  /** Réserve et retourne le prochain identifiant pour ce préfixe. */
  static next(prefix: EntityPrefix): string {
    return Ids.nextBatch(prefix, 1)[0];
  }

  /**
   * Réserve N identifiants consécutifs sous un seul verrou — à utiliser
   * systématiquement pour un traitement par lot plutôt que N appels à
   * next() (chacun prendrait et relâcherait le verrou séparément).
   */
  static nextBatch(prefix: EntityPrefix, count: number): string[] {
    if (count <= 0) return [];

    const lock = LockService.getScriptLock();
    try {
      lock.waitLock(LOCK_TIMEOUT_MS);
    } catch {
      throw new LockTimeoutError(`Could not acquire script lock to reserve ${count} "${prefix}" id(s) within ${LOCK_TIMEOUT_MS}ms.`);
    }

    try {
      const props = PropertiesService.getScriptProperties();
      const key = `SEQ_${prefix}`;
      const current = Number(props.getProperty(key) || '0');

      const ids: string[] = [];
      for (let i = 1; i <= count; i++) {
        ids.push(`${prefix}-${String(current + i).padStart(SEQUENCE_WIDTH, '0')}`);
      }
      props.setProperty(key, String(current + count));
      return ids;
    } finally {
      lock.releaseLock();
    }
  }

  /**
   * Identifiant dérivé du contenu pour un lien du graphe (`LNK`), seule
   * entité à écriture multiple (règle d'or #7). La même arête produit
   * toujours le même ID : rejouer un scan complet ne duplique jamais un
   * lien déjà connu, sans qu'aucun module ait besoin de verrouiller les
   * deux autres pour vérifier l'unicité au préalable.
   */
  static linkId(sourceId: string, relation: string, targetId: string): string {
    const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, `${sourceId}|${relation}|${targetId}`);
    const hex = digestBytes
      .slice(0, 6)
      .map(b => (b & 0xff).toString(16).padStart(2, '0'))
      .join('');
    return `LNK-${hex}`;
  }

  /**
   * Identifiant dérivé du contenu pour une révision de chunk (`CRV`,
   * ARCHITECTURE.md §4.3.9bis) — même construction que `linkId`. Une
   * révision au contenu identique (même chunk, même hash) produit toujours
   * le même ID : rejouer un scan sans changement ne crée jamais de doublon.
   */
  static chunkRevisionId(chunkId: string, contentHash: string): string {
    const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, `${chunkId}|${contentHash}`);
    const hex = digestBytes
      .slice(0, 6)
      .map(b => (b & 0xff).toString(16).padStart(2, '0'))
      .join('');
    return `CRV-${hex}`;
  }

  /**
   * Identifiant dérivé du contenu pour une association entité×label (`LBL`)
   * — même construction que `linkId`/`chunkRevisionId`. La dimension reste
   * optionnelle afin de préserver les IDs historiques des labels de contenu ;
   * les nouvelles facettes typées (notamment `project`) la fournissent pour
   * qu'un code projet puisse coexister avec un label de contenu homonyme.
   */
  static labelId(entityId: string, labelCode: string, dimension?: string): string {
    const identity = dimension ? `${entityId}|${dimension}|${labelCode}` : `${entityId}|${labelCode}`;
    const digestBytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, identity);
    const hex = digestBytes
      .slice(0, 6)
      .map(b => (b & 0xff).toString(16).padStart(2, '0'))
      .join('');
    return `LBL-${hex}`;
  }
}
