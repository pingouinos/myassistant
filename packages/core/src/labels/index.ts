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
 *
 * `EntityLabels.reconcile()` est le seul point d'écriture : une lecture de
 * la feuille pour cette entité, puis un lot d'insertions/mises à jour, au
 * lieu d'un appel séparé par label (chacun relisant toute la feuille via
 * `SheetRepository.findById`/`findBy`, qui n'ont pas de cache). Un document
 * ou un thread avec plusieurs labels ne coûte plus qu'une poignée d'appels
 * Sheets au lieu d'une dizaine — c'est ce qui rendait un scan perceptiblement
 * lent une fois la feuille non-triviale.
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

export interface EntityLabelSuggestion {
  labelCode: string;
  ruleIds?: string[];
  confidence?: number;
}

export interface EntityLabelValidation {
  labelCode: string;
  origin: ValidatedLabelOrigin;
  validatedBy?: string;
}

export interface EntityLabelReconciliationPlan {
  /** Propositions du classifieur (`origin:'rule'`) — jamais appliquées sur une ligne déjà validated/rejected. */
  suggested?: EntityLabelSuggestion[];
  /** Labels gouvernés/manuels ou lus depuis Gmail — toujours `validated`, l'action humaine (dans l'app ou dans Gmail) est autoritaire. */
  validated?: EntityLabelValidation[];
  /** Origines à réconcilier : tout label déjà `validated` de cette origine absent de `validated` (pour cette même origine) est retiré. */
  reconcileOrigins?: ValidatedLabelOrigin[];
}

export interface EntityLabelWritePlan {
  toInsert: Array<Omit<EntityLabel, 'createdAt' | 'updatedAt'>>;
  toUpdate: Array<{ id: string } & Partial<EntityLabel>>;
}

/**
 * Une suggestion automatique ne remplace jamais silencieusement un label
 * déjà `validated` ou `rejected` — cœur pur, séparé pour être testable sans
 * environnement Apps Script, même principe que `reconcileChunks`
 * (packages/rag/src/chunker).
 */
export function canOverwriteWithSuggestion(existing: EntityLabel | undefined): boolean {
  return !existing || existing.validationStatus === 'suggested';
}

/** Lignes de cette origine à retirer (soft-delete) car leur code n'est plus dans `keepCodes` — ne touche jamais une autre origine (une réconciliation Gmail ne retire jamais un label saisi manuellement, et réciproquement). */
export function labelsToRetireByOrigin(rows: EntityLabel[], origin: ValidatedLabelOrigin, keepCodes: string[]): EntityLabel[] {
  const keep = new Set(keepCodes);
  return rows.filter(row => row.origin === origin && !keep.has(row.labelCode));
}

/**
 * Tableau dénormalisé (vue reconstructible, pas une seconde source de
 * vérité) — validated (non exclu) s'il y en a, sinon suggested. Aucune
 * file de validation n'existe encore, donc rien ne doit régresser par
 * rapport au comportement actuel (le classifieur alimente déjà l'affichage
 * sans geste humain).
 */
export function computeEffectiveCodes(rows: EntityLabel[]): string[] {
  const validated = dedupe(rows.filter(r => r.validationStatus === 'validated' && r.disposition !== 'exclude').map(r => r.labelCode));
  if (validated.length) return validated;
  return dedupe(rows.filter(r => r.validationStatus === 'suggested' && r.disposition !== 'exclude').map(r => r.labelCode));
}

/**
 * Cœur pur de `EntityLabels.reconcile` — calcule le lot d'insertions/mises
 * à jour à partir des lignes déjà lues (`existingRows`), sans jamais
 * retoucher Sheets. Séparé pour être testable directement.
 */
export function planEntityLabelWrites(
  entityId: string,
  existingRows: EntityLabel[],
  plan: EntityLabelReconciliationPlan,
  now: string
): EntityLabelWritePlan {
  const byId = new Map(existingRows.map(row => [row.id, row]));
  const toInsert: Array<Omit<EntityLabel, 'createdAt' | 'updatedAt'>> = [];
  const toUpdate: Array<{ id: string } & Partial<EntityLabel>> = [];

  (plan.suggested || []).forEach(({ labelCode, ruleIds, confidence }) => {
    const id = Ids.labelId(entityId, labelCode);
    const existing = byId.get(id);
    if (!canOverwriteWithSuggestion(existing)) return;
    const normalizedRuleIds = ruleIds || [];
    const normalizedConfidence = confidence ?? null;
    if (!existing) {
      toInsert.push({
        id,
        entityId,
        labelCode,
        origin: 'rule',
        disposition: 'include',
        propagation: 'self_only',
        ruleIds: normalizedRuleIds,
        confidence: normalizedConfidence,
        validationStatus: 'suggested',
        evidenceRevisionIds: [],
        validatedBy: '',
        validatedAt: '',
        status: 'active'
      });
      return;
    }
    // Vrai no-op sur un re-scan sans changement : ni ruleIds ni confidence
    // n'ont bougé, la ligne est déjà active — aucune écriture nécessaire.
    const unchanged = existing.status === 'active' && sameStringArray(existing.ruleIds, normalizedRuleIds) && existing.confidence === normalizedConfidence;
    if (unchanged) return;
    toUpdate.push({ id, status: 'active', ruleIds: normalizedRuleIds, confidence: normalizedConfidence });
  });

  (plan.validated || []).forEach(({ labelCode, origin, validatedBy }) => {
    const id = Ids.labelId(entityId, labelCode);
    const existing = byId.get(id);
    const normalizedValidatedBy = validatedBy || '';
    if (!existing) {
      toInsert.push({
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
        validatedBy: normalizedValidatedBy,
        validatedAt: now,
        status: 'active'
      });
      return;
    }
    // Vrai no-op : déjà validated, même origine, même disposition/propagation
    // (celles qu'on écrirait), même validatedBy, déjà active.
    const unchanged =
      existing.status === 'active' &&
      existing.origin === origin &&
      existing.disposition === 'include' &&
      existing.propagation === 'to_chunks' &&
      existing.validationStatus === 'validated' &&
      existing.validatedBy === normalizedValidatedBy;
    if (unchanged) return;
    toUpdate.push({
      id,
      status: 'active',
      origin,
      disposition: 'include',
      propagation: 'to_chunks',
      validationStatus: 'validated',
      validatedBy: normalizedValidatedBy,
      validatedAt: now
    });
  });

  const keepByOrigin = new Map<ValidatedLabelOrigin, string[]>();
  (plan.validated || []).forEach(({ labelCode, origin }) => {
    if (!keepByOrigin.has(origin)) keepByOrigin.set(origin, []);
    keepByOrigin.get(origin)!.push(labelCode);
  });
  (plan.reconcileOrigins || []).forEach(origin => {
    const alreadyQueued = new Set(toUpdate.map(u => u.id));
    labelsToRetireByOrigin(existingRows, origin, keepByOrigin.get(origin) || []).forEach(row => {
      if (!alreadyQueued.has(row.id)) toUpdate.push({ id: row.id, status: 'deleted' });
    });
  });

  return { toInsert, toUpdate };
}

export class EntityLabels {
  /**
   * Réconciliation en un lot pour une entité : une lecture, puis les
   * insertions/mises à jour nécessaires (souvent aucune, sur un re-scan
   * sans changement — alors aucune écriture ni relecture). Remplace un
   * appel par label (`suggest`/`setValidated`/`retireOrigin`), chacun
   * relisant toute la feuille sans cache.
   */
  static reconcile(indexSpreadsheetId: string, entityId: string, plan: EntityLabelReconciliationPlan): string[] {
    const r = repo(indexSpreadsheetId);
    const existingRows = r.findBy(row => row.entityId === entityId);
    const { toInsert, toUpdate } = planEntityLabelWrites(entityId, existingRows, plan, new Date().toISOString());

    if (!toInsert.length && !toUpdate.length) return computeEffectiveCodes(existingRows);

    if (toInsert.length) r.insertManyWithId(toInsert);
    if (toUpdate.length) r.updateMany(toUpdate);
    return computeEffectiveCodes(r.findBy(row => row.entityId === entityId));
  }

  static forEntity(indexSpreadsheetId: string, entityId: string): EntityLabel[] {
    return repo(indexSpreadsheetId).findBy(row => row.entityId === entityId);
  }

  static list(indexSpreadsheetId: string, filter?: EntityLabelFilter): EntityLabel[] {
    return repo(indexSpreadsheetId).findBy(row => !filter?.entityId || row.entityId === filter.entityId);
  }
}

function dedupe(codes: string[]): string[] {
  return Array.from(new Set(codes)).sort();
}

function sameStringArray(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}
