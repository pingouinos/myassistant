/**
 * Labels génériques par entité — feuille `ENTITY_LABELS_RAG` du classeur
 * partagé `MyAssistant_Index`, un `indexSpreadsheetId` passé en paramètre
 * (pas résolu ici via core/config) pour garder ce module pur/testable hors
 * GAS, même choix que core/links.
 *
 * Un seul concept de label, pas de dimension séparée par facette — un
 * document ou un thread porte une liste plate de codes `LABELS`, comme un
 * label Gmail. `project` reste un mécanisme séparé (autorisation de
 * lecture, DRIVE_SOURCES.projectCodes[]), jamais un label ici.
 *
 * Partitionné par module écrivain comme `LINKS` (`ENTITY_LABELS_RAG` /
 * `_BACKLOG` / `_PLANNER`) : chaque feuille n'a qu'un seul écrivain. Seul
 * `rag` produit des labels aujourd'hui (documents + threads) : une seule
 * feuille est donc créée pour l'instant, en dur. Ajouter un paramètre
 * `writer` quand `backlog`/`planner` auront réellement quelque chose à
 * labelliser plutôt que d'anticiper une abstraction sans second usage réel.
 *
 * Invariant central : une suggestion automatique (`origin:'rule'`) ne
 * remplace jamais silencieusement un label déjà `validated` ou `rejected`
 * — l'ID étant dérivé du couple (entityId, labelCode), une règle qui
 * re-matche après un rejet humain retombe toujours sur la même ligne au
 * lieu d'en recréer une.
 */

import { Ids } from '../ids';
import { SheetRepository, Entity, Schema, ensureWorkbook, schemaColumns } from '../data';

/** 'manual' = saisi dans l'app ; 'gmail' = lu depuis les labels réellement appliqués à un thread Gmail — les deux sont validés d'emblée et coexistent (union), chacun ne retirant que ses propres lignes au fil des scans/éditions. */
export type LabelOrigin = 'rule' | 'manual' | 'gmail';
export type ValidatedLabelOrigin = 'manual' | 'gmail';
export type LabelDisposition = 'include' | 'exclude';
export type LabelPropagation = 'self_only' | 'to_chunks';
export type LabelValidationStatus = 'suggested' | 'validated' | 'rejected';

export interface EntityLabel extends Entity {
  entityId: string;
  labelCode: string;
  origin: LabelOrigin;
  disposition: LabelDisposition;
  propagation: LabelPropagation;
  ruleIds: string[];
  confidence: number | null;
  validationStatus: LabelValidationStatus;
  evidenceRevisionIds: string[];
  validatedBy: string;
  validatedAt: string;
}

export const ENTITY_LABELS_RAG_SHEET_NAME = 'ENTITY_LABELS_RAG';

/** Titre dupliqué depuis core/referentiel's INDEX_WORKBOOK_TITLE — éviter un import circulaire (referentiel délègue vers ce module). */
const INDEX_WORKBOOK_TITLE = 'MyAssistant_Index';

export const ENTITY_LABELS_SCHEMA: Schema<EntityLabel> = {
  id: { column: 'id', type: 'string' },
  entityId: { column: 'entityId', type: 'string' },
  labelCode: { column: 'labelCode', type: 'string' },
  origin: { column: 'origin', type: 'string' },
  disposition: { column: 'disposition', type: 'string' },
  propagation: { column: 'propagation', type: 'string' },
  ruleIds: { column: 'ruleIds', type: 'stringArray' },
  confidence: { column: 'confidence', type: 'number' },
  validationStatus: { column: 'validationStatus', type: 'string' },
  evidenceRevisionIds: { column: 'evidenceRevisionIds', type: 'stringArray' },
  validatedBy: { column: 'validatedBy', type: 'string' },
  validatedAt: { column: 'validatedAt', type: 'date' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

let ensuredSpreadsheetId = '';

function ensureSheet_(spreadsheetId: string): void {
  if (ensuredSpreadsheetId === spreadsheetId) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (ensuredSpreadsheetId !== spreadsheetId) {
      ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE, [[ENTITY_LABELS_RAG_SHEET_NAME, schemaColumns(ENTITY_LABELS_SCHEMA)]]);
      ensuredSpreadsheetId = spreadsheetId;
    }
  } finally {
    lock.releaseLock();
  }
}

function repo(spreadsheetId: string): SheetRepository<EntityLabel> {
  ensureSheet_(spreadsheetId);
  return new SheetRepository<EntityLabel>(spreadsheetId, ENTITY_LABELS_RAG_SHEET_NAME, ENTITY_LABELS_SCHEMA);
}

export interface EntityLabelFilter {
  entityId?: string;
}

/**
 * Une suggestion automatique ne remplace jamais silencieusement un label
 * déjà `validated` ou `rejected` — cœur pur de `EntityLabels.suggest`,
 * séparé pour être testable sans environnement Apps Script, même principe
 * que `reconcileChunks` (packages/rag/src/chunker).
 */
export function canOverwriteWithSuggestion(existing: EntityLabel | undefined): boolean {
  return !existing || existing.validationStatus === 'suggested';
}

/** Lignes de cette origine à retirer (soft-delete) car leur code n'est plus dans `keepCodes` — ne touche jamais une autre origine (une réconciliation Gmail ne retire jamais un label saisi manuellement, et réciproquement). Cœur pur de `EntityLabels.retireOrigin`. */
export function labelsToRetireByOrigin(rows: EntityLabel[], origin: ValidatedLabelOrigin, keepCodes: string[]): EntityLabel[] {
  const keep = new Set(keepCodes);
  return rows.filter(row => row.origin === origin && !keep.has(row.labelCode));
}

/**
 * Tableau dénormalisé (vue reconstructible, pas une seconde source de
 * vérité) — validated (non exclu) s'il y en a, sinon suggested. Aucune
 * file de validation n'existe encore, donc rien ne doit régresser par
 * rapport au comportement actuel (le classifieur alimente déjà l'affichage
 * sans geste humain). Cœur pur de `EntityLabels.effectiveCodes` — `rows`
 * déjà filtrées à une seule entité par l'appelant.
 */
export function computeEffectiveCodes(rows: EntityLabel[]): string[] {
  const validated = dedupe(rows.filter(r => r.validationStatus === 'validated' && r.disposition !== 'exclude').map(r => r.labelCode));
  if (validated.length) return validated;
  return dedupe(rows.filter(r => r.validationStatus === 'suggested' && r.disposition !== 'exclude').map(r => r.labelCode));
}

export class EntityLabels {
  /**
   * Suggestion automatique (`origin:'rule'`) — idempotente, ne touche
   * jamais une ligne existante déjà `validated` ou `rejected`.
   */
  static suggest(indexSpreadsheetId: string, entityId: string, labelCode: string, opts: { ruleIds?: string[]; confidence?: number } = {}): void {
    const r = repo(indexSpreadsheetId);
    const id = Ids.labelId(entityId, labelCode);
    const existing = r.findById(id) || undefined;

    if (!canOverwriteWithSuggestion(existing)) return;

    if (!existing) {
      r.insertWithId({
        id,
        entityId,
        labelCode,
        origin: 'rule',
        disposition: 'include',
        propagation: 'self_only',
        ruleIds: opts.ruleIds || [],
        confidence: opts.confidence ?? null,
        validationStatus: 'suggested',
        evidenceRevisionIds: [],
        validatedBy: '',
        validatedAt: ''
      });
      return;
    }

    r.update(id, {
      status: 'active',
      ruleIds: opts.ruleIds || [],
      confidence: opts.confidence ?? null
    } as Partial<EntityLabel>);
  }

  /**
   * Validation gouvernée (`origin:'manual'` saisi dans l'app, ou
   * `origin:'gmail'` lu depuis un label Gmail réellement appliqué) —
   * l'action humaine est toujours autoritaire, contrairement à `suggest()`.
   * Les deux origines coexistent par union (`computeEffectiveCodes`) plutôt
   * que de s'écraser l'une l'autre.
   */
  static setValidated(indexSpreadsheetId: string, entityId: string, labelCode: string, origin: ValidatedLabelOrigin, validatedBy = ''): void {
    const r = repo(indexSpreadsheetId);
    const id = Ids.labelId(entityId, labelCode);
    const existing = r.findById(id);
    const now = new Date().toISOString();

    if (!existing) {
      r.insertWithId({
        id,
        entityId,
        labelCode,
        origin,
        disposition: 'include',
        propagation: 'to_chunks',
        ruleIds: [],
        confidence: null,
        validationStatus: 'validated',
        evidenceRevisionIds: [],
        validatedBy,
        validatedAt: now
      });
      return;
    }

    r.update(id, {
      status: 'active',
      origin,
      disposition: 'include',
      propagation: 'to_chunks',
      validationStatus: 'validated',
      validatedBy,
      validatedAt: now
    } as Partial<EntityLabel>);
  }

  /**
   * Retire les labels de cette origine (`manual` ou `gmail`) pour cet
   * entityId dont le code n'est plus dans `keepCodes` (suppression
   * logique, jamais physique — règle d'or #13). Ne touche jamais une autre
   * origine — une réconciliation Gmail au scan suivant ne retire jamais un
   * label saisi à la main dans l'app, et réciproquement.
   */
  static retireOrigin(indexSpreadsheetId: string, entityId: string, origin: ValidatedLabelOrigin, keepCodes: string[]): void {
    const r = repo(indexSpreadsheetId);
    const rows = r.findBy(row => row.entityId === entityId);
    const toRetire = labelsToRetireByOrigin(rows, origin, keepCodes);
    if (!toRetire.length) return;
    r.updateMany(toRetire.map(row => ({ id: row.id, status: 'deleted' } as { id: string } & Partial<EntityLabel>)));
  }

  static forEntity(indexSpreadsheetId: string, entityId: string): EntityLabel[] {
    return repo(indexSpreadsheetId).findBy(row => row.entityId === entityId);
  }

  static list(indexSpreadsheetId: string, filter?: EntityLabelFilter): EntityLabel[] {
    return repo(indexSpreadsheetId).findBy(row => !filter?.entityId || row.entityId === filter.entityId);
  }

  static effectiveCodes(indexSpreadsheetId: string, entityId: string): string[] {
    return computeEffectiveCodes(repo(indexSpreadsheetId).findBy(row => row.entityId === entityId));
  }
}

function dedupe(codes: string[]): string[] {
  return Array.from(new Set(codes)).sort();
}
