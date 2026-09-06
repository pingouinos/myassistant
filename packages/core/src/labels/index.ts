/**
 * Labels génériques par entité — feuille `ENTITY_LABELS_RAG` du classeur
 * partagé `MyAssistant_Index`, un `indexSpreadsheetId` passé en paramètre
 * (pas résolu ici via core/config) pour garder ce module pur/testable hors
 * GAS, même choix que core/links.
 *
 * Les labels de contenu restent une liste plate de codes `LABELS`, comme un
 * label Gmail. Les autorisations projet sont aussi matérialisées ici, avec
 * `origin:'source_authorization'` et un ID dérivé incluant la dimension
 * `project`. Cette origine gouvernée permet de les lire séparément sans les
 * mélanger à la projection `DOCUMENTS.labels` / `THREADS.labels`.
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
import {
  SheetRepository,
  Entity,
  Schema,
  ensureWorkbook,
  schemaColumns,
  ModuleWriter,
  MODULE_WRITERS,
  partitionSheetName,
  mergePartitionRows,
  existingSheetNames
} from '../data';

/** `source_authorization` matérialise un périmètre projet gouverné ; `manual` et `gmail` restent les origines des labels de contenu. Chaque origine ne retire que ses propres lignes lors d'une réconciliation. */
export type LabelOrigin = 'rule' | 'manual' | 'gmail' | 'source_authorization';
export type ValidatedLabelOrigin = 'manual' | 'gmail' | 'source_authorization';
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

export const ENTITY_LABELS_SHEET_BASE = 'ENTITY_LABELS';

/** Nom physique de la partition d'un écrivain — `ENTITY_LABELS_BACKLOG`, etc. (D-015). */
export function entityLabelsSheetName(writer: ModuleWriter): string {
  return partitionSheetName(ENTITY_LABELS_SHEET_BASE, writer);
}

/** Conservé : `ENTITY_LABELS_RAG` existait avant les autres partitions et garde ses lignes telles quelles. */
export const ENTITY_LABELS_RAG_SHEET_NAME = entityLabelsSheetName('rag');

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

/** Les trois partitions à poser à l'installation (rag crée le classeur partagé, §3.8). */
export function entityLabelsPartitionSheets(): Array<[string, Schema<EntityLabel>]> {
  return MODULE_WRITERS.map(writer => [entityLabelsSheetName(writer), ENTITY_LABELS_SCHEMA]);
}

const ensuredSheets = new Set<string>();

/** La partition d'un module n'existe pas tant qu'il n'a rien écrit : créée à la première écriture, jamais à la lecture. */
function ensureSheet_(spreadsheetId: string, sheetName: string): void {
  const key = `${spreadsheetId}|${sheetName}`;
  if (ensuredSheets.has(key)) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (!ensuredSheets.has(key)) {
      ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE, [[sheetName, schemaColumns(ENTITY_LABELS_SCHEMA)]]);
      ensuredSheets.add(key);
    }
  } finally {
    lock.releaseLock();
  }
}

/** Partition d'écriture d'un module — il n'écrit jamais ailleurs (D-015). */
function writeRepo_(spreadsheetId: string, writer: ModuleWriter): SheetRepository<EntityLabel> {
  const sheetName = entityLabelsSheetName(writer);
  ensureSheet_(spreadsheetId, sheetName);
  return new SheetRepository<EntityLabel>(spreadsheetId, sheetName, ENTITY_LABELS_SCHEMA);
}

/**
 * Union des partitions présentes, dédupliquée par ID dérivé — les chemins
 * de lecture voient les labels de tous les modules (une décision labellisée
 * par `backlog` apparaît dans les vues de `rag`), là où `reconcile` reste
 * cantonné à la partition de son écrivain.
 */
function readAll_(spreadsheetId: string, predicate: (row: EntityLabel) => boolean, writers?: ModuleWriter[]): EntityLabel[] {
  const wanted = writers && writers.length ? writers : MODULE_WRITERS;
  const sheetNames = existingSheetNames(spreadsheetId, wanted.map(entityLabelsSheetName));
  const groups = sheetNames.map(sheetName =>
    new SheetRepository<EntityLabel>(spreadsheetId, sheetName, ENTITY_LABELS_SCHEMA).findAll(true).filter(predicate)
  );
  return mergePartitionRows(groups);
}

export interface EntityLabelFilter {
  entityId?: string;
  /** Toutes les entités portant ce code — l'axe « par sujet » de la recherche (§6.5). */
  labelCode?: string;
  /**
   * Restreint à un type d'entité par son préfixe d'ID (`DEC-`, `THR-`…).
   * Sans lui, chercher les décisions d'un label ramènerait aussi les
   * documents et les fils qui le portent : le préfixe est le seul
   * discriminant de type, un `entityId` ne disant pas sa table.
   */
  entityIdPrefix?: string;
  /** Origine exacte, notamment `source_authorization` pour isoler les rattachements projet gouvernés. */
  origin?: LabelOrigin;
  /**
   * Partitions à LIRE. Sans elle, l'union lit les trois feuilles avant de
   * filtrer en mémoire : chercher des labels de décisions balaierait aussi
   * les milliers de lignes posées par les scans de `rag`. Un type d'entité
   * n'étant labellisé que par son module écrivain, l'appelant qui le sait
   * peut se limiter à la bonne partition. Défaut : les trois.
   */
  writers?: ModuleWriter[];
}

/** Cœur pur du filtrage — testable hors GAS, et une seule définition de « correspond » pour les deux chemins de lecture. */
export function matchesEntityLabelFilter(row: EntityLabel, filter?: EntityLabelFilter): boolean {
  if (!filter) return true;
  if (filter.entityId && row.entityId !== filter.entityId) return false;
  if (filter.labelCode && row.labelCode !== filter.labelCode) return false;
  if (filter.entityIdPrefix && row.entityId.indexOf(filter.entityIdPrefix) !== 0) return false;
  if (filter.origin && row.origin !== filter.origin) return false;
  return true;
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
  return rows.filter(row => row.status !== 'deleted' && row.origin === origin && !keep.has(row.labelCode));
}

/**
 * Tableau dénormalisé (vue reconstructible, pas une seconde source de
 * vérité) — validated (non exclu) s'il y en a, sinon suggested. Aucune
 * file de validation n'existe encore, donc rien ne doit régresser par
 * rapport au comportement actuel (le classifieur alimente déjà l'affichage
 * sans geste humain).
 */
export function computeEffectiveCodes(rows: EntityLabel[]): string[] {
  // Les autorisations projet ont leur propre projection et ne doivent jamais
  // apparaître parmi les labels de contenu historiques.
  const contentRows = rows.filter(r => r.status !== 'deleted' && r.origin !== 'source_authorization');
  const validated = dedupe(contentRows.filter(r => r.validationStatus === 'validated' && r.disposition !== 'exclude').map(r => r.labelCode));
  if (validated.length) return validated;
  return dedupe(contentRows.filter(r => r.validationStatus === 'suggested' && r.disposition !== 'exclude').map(r => r.labelCode));
}

/**
 * Codes projet gouvernés d'une source. Une association inconnue invalide le
 * périmètre complet (fail closed) au lieu d'être ignorée silencieusement.
 */
export function validatedProjectAuthorizationCodes(rows: EntityLabel[], knownProjectCodes: Iterable<string>): string[] {
  const known = new Set(knownProjectCodes);
  const assigned = dedupe(rows
    .filter(row =>
      row.status === 'active' &&
      row.origin === 'source_authorization' &&
      row.validationStatus === 'validated' &&
      row.disposition === 'include'
    )
    .map(row => row.labelCode.trim())
    .filter(Boolean));
  if (!assigned.length || assigned.some(code => !known.has(code))) return [];
  return assigned;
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
    const id = Ids.labelId(entityId, labelCode, origin === 'source_authorization' ? 'project' : undefined);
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
   *
   * Lit et écrit **la seule partition de `writer`**, là où `forEntity` et
   * `list` lisent l'union. Deux raisons : `planEntityLabelWrites` produit
   * des `toUpdate` ciblant des lignes existantes, qui iraient donc écrire
   * chez un autre écrivain si le plan était calculé sur l'union ; et un
   * scan appelle cette méthode une fois par entité, où deux lectures de
   * feuille supplémentaires se paieraient à chaque document. Les codes
   * effectifs renvoyés restent donc ceux de la partition — correct tant
   * qu'un type d'entité n'est labellisé que par un module (rag pose les
   * labels de DOC/CHK/THR, backlog ceux de DEC/RSK), ce que la règle d'or
   * #7 garantit déjà pour l'entité elle-même.
   */
  static reconcile(
    indexSpreadsheetId: string,
    writer: ModuleWriter,
    entityId: string,
    plan: EntityLabelReconciliationPlan
  ): string[] {
    const r = writeRepo_(indexSpreadsheetId, writer);
    // Inclure les lignes soft-deleted : une association retirée puis remise
    // doit être réactivée sous son ID déterministe, jamais dupliquée.
    const existingRows = r.findAll(true).filter(row => row.entityId === entityId);
    const { toInsert, toUpdate } = planEntityLabelWrites(entityId, existingRows, plan, new Date().toISOString());

    if (!toInsert.length && !toUpdate.length) return computeEffectiveCodes(existingRows);

    if (toInsert.length) r.insertManyWithId(toInsert);
    if (toUpdate.length) r.updateMany(toUpdate);
    return computeEffectiveCodes(r.findBy(row => row.entityId === entityId));
  }

  static forEntity(indexSpreadsheetId: string, entityId: string): EntityLabel[] {
    return readAll_(indexSpreadsheetId, row => row.entityId === entityId);
  }

  static list(indexSpreadsheetId: string, filter?: EntityLabelFilter): EntityLabel[] {
    return readAll_(indexSpreadsheetId, row => matchesEntityLabelFilter(row, filter), filter?.writers);
  }
}

function dedupe(codes: string[]): string[] {
  return Array.from(new Set(codes)).sort();
}

function sameStringArray(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}
