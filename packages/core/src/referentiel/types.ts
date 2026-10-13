/**
 * Entités du référentiel partagé (ARCHITECTURE.md §4.3). Un classeur
 * unique `MyAssistant_Reference`, une feuille par type ci-dessous. Toute entité
 * lue par plus d'un module vit ici, jamais dans le classeur d'un module
 * (règle d'or #3 : aucun libellé stocké dans une entité métier, uniquement
 * des codes résolus contre ces tables).
 */

import { Entity, Schema } from '../data';

// ---------------------------------------------------------------------------
// PROJECTS (§4.3.1)
// ---------------------------------------------------------------------------

/**
 * Cycle de vie d'un projet. Ces codes sont stockés dans le référentiel ;
 * les libellés affichés dans les interfaces restent de la responsabilité
 * de chaque UI.
 */
export const PROJECT_STATUS_VALUES = ['in_progress', 'paused', 'completed', 'cancelled'] as const;

export type ProjectStatus = typeof PROJECT_STATUS_VALUES[number];

/** Valide une valeur provenant d'une source non typée (feuille, formulaire, API). */
export function isValidProjectStatus(value: unknown): value is ProjectStatus {
  return typeof value === 'string' && (PROJECT_STATUS_VALUES as readonly string[]).includes(value);
}

/** Convertit une valeur de feuille en statut canonique ou en sentinelle inactive. */
export function projectStatusOrNull(value: unknown): ProjectStatus | null {
  return isValidProjectStatus(value) ? value : null;
}

/**
 * Les automatisations ne tournent que pour un projet explicitement actif.
 * Toute valeur absente, inconnue ou historique est inactive (fail closed).
 */
export function isProjectAutomationEnabled(value: unknown): value is 'in_progress' {
  return isValidProjectStatus(value) && value === 'in_progress';
}

export interface Project {
  code: string;
  label: string;
  scope: string;
  /** `null` signale une cellule vide/historique/inconnue à migrer ; jamais active implicitement. */
  projectStatus: ProjectStatus | null;
  startDate: string;
  endDate: string;
  /** IDs des labels Gmail associés — jamais leurs noms, qui peuvent être renommés sans casser le rattachement (règle d'or #4). Un projet peut en avoir plusieurs (label principal + labels préexistants repris tels quels, voir issue #9). */
  gmailLabelIds: string[];
  gmailLabelNames: string[];
  /** Classeur `Tasks`/`Resources` `planner` dédié à ce (sous-)projet — vide tant qu'aucun n'est associé (issue #22/#9). */
  spreadsheetId: string;
  /** Code d'un autre `PROJECTS` dont celui-ci est le sous-projet — vide = projet racine (issue #22, "poupées russes"). */
  parentCode: string;
  /** Fichier externe des jalons directeurs, porté par la ligne du master project uniquement — jamais créé/possédé par myassistant (issue #22). */
  milestonesSpreadsheetId: string;
}

export const PROJECTS_SHEET_NAME = 'PROJECTS';
/**
 * Lue par `readReferenceTable` (tolérante : une colonne déclarée ici mais
 * absente de la feuille réelle est simplement ignorée, jamais d'erreur),
 * et écrite par `upsertReferenceRow` (qui, lui, ajoute la colonne à la
 * volée si besoin) — voir `core/referentiel/index.ts`. `PROJECTS` ne passe
 * jamais par `SheetRepository` (clé naturelle `code`, pas d'ID généré).
 */
export const PROJECTS_SCHEMA: Record<keyof Project, { column: string; type: 'string' | 'stringArray' }> = {
  code: { column: 'code', type: 'string' },
  label: { column: 'label', type: 'string' },
  scope: { column: 'scope', type: 'string' },
  projectStatus: { column: 'projectStatus', type: 'string' },
  startDate: { column: 'startDate', type: 'string' },
  endDate: { column: 'endDate', type: 'string' },
  // Colonnes restées au nom singulier (compat avec les classeurs déjà en
  // production, contenant un ID/nom seuls) — un ID isolé se relit comme une
  // liste à un élément, aucune migration de colonne nécessaire.
  gmailLabelIds: { column: 'gmailLabelId', type: 'stringArray' },
  gmailLabelNames: { column: 'gmailLabelName', type: 'stringArray' },
  spreadsheetId: { column: 'spreadsheetId', type: 'string' },
  parentCode: { column: 'parentCode', type: 'string' },
  milestonesSpreadsheetId: { column: 'milestonesSpreadsheetId', type: 'string' }
};

// ---------------------------------------------------------------------------
// LABELS — vocabulaire unique de classification, comme un label Gmail.
// Remplace l'ancien couple THEMES/SUBTHEMES : un document ou un thread
// porte une liste plate de codes (voir core/labels, ENTITY_LABELS), pas
// deux niveaux séparés. `project` reste un mécanisme distinct (autorisation
// de lecture), jamais un simple label.
// ---------------------------------------------------------------------------

export interface Label {
  code: string;
  label: string;
  /** ID du label Gmail source (vide pour un label créé à la main) — permet à un import Gmail de renommer une ligne déjà importée plutôt que d'en dupliquer une, un label étant retrouvé par cet ID (jamais par nom, qui peut changer — même règle que les labels Gmail projet). */
  gmailLabelId: string;
}

export const LABELS_SHEET_NAME = 'LABELS';
export const LABELS_SCHEMA: Record<keyof Label, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  label: { column: 'label', type: 'string' },
  gmailLabelId: { column: 'gmailLabelId', type: 'string' }
};

/**
 * Cœur pur de `Referentiel.syncLabelsFromGmail` — sans jamais toucher
 * Sheets, séparé pour être testable directement.
 *
 * `LABELS` est un **miroir** des labels Gmail de l'utilisateur, pas un
 * cumul : `rag` n'expose aucun endpoint de création/édition de label
 * (seulement `listLabels`/`importGmailLabels`), donc toute ligne vient
 * de Gmail et n'a de raison d'exister que tant que son label existe.
 * Chaque ligne est donc soit rattachée à un label Gmail courant — par
 * `gmailLabelId`, ou par `code` pour une ligne héritée —, soit retirée.
 *
 * C'est ce retrait qui manquait : rien n'a jamais supprimé une ligne
 * devenue sans correspondance, si bien qu'un renommage dans Gmail
 * laissait l'ancien nom à côté du nouveau.
 */
export interface LabelRename {
  rowIndex: number;
  code: string;
  label: string;
}

/**
 * Ligne héritée (importée avant l'existence de la colonne `gmailLabelId`,
 * que `scripts/migrate-unified-labels.mjs` ajoute sans backfill) rattachée
 * après coup à son label Gmail, par `code` faute de mieux. Sans cette
 * reprise, une telle ligne n'est jamais retrouvée : le renommage suivant
 * l'ignore et insère un doublon en laissant l'ancien nom en place.
 */
export interface LabelAdoption {
  rowIndex: number;
  code: string;
  label: string;
  gmailLabelId: string;
}

export interface LabelSyncPlan {
  toRename: LabelRename[];
  toAdopt: LabelAdoption[];
  toInsert: Label[];
  /** Index (dans `existingRows`) des lignes sans label Gmail correspondant — ancien nom laissé par un renommage, label supprimé dans Gmail, ou doublon déjà accumulé par les imports précédents. */
  toRemove: number[];
}

export function planLabelSyncFromGmail(existingRows: Label[], gmailLabels: Label[]): LabelSyncPlan {
  const indexByGmailId = new Map<string, number>();
  // Lignes sans `gmailLabelId` — seules candidates à une reprise par `code`.
  // Première occurrence seulement : un doublon de code déjà présent dans la
  // feuille ne doit pas faire adopter deux lignes par le même label Gmail.
  const legacyIndexByCode = new Map<string, number>();

  existingRows.forEach((row, i) => {
    if (row.gmailLabelId) indexByGmailId.set(row.gmailLabelId, i);
    else if (row.code && !legacyIndexByCode.has(row.code)) legacyIndexByCode.set(row.code, i);
  });

  const toRename: LabelRename[] = [];
  const toAdopt: LabelAdoption[] = [];
  const toInsert: Label[] = [];
  // Lignes rattachées à un label Gmail courant : tout le reste est retiré.
  // Un même index n'est réclamé qu'une fois — deux lignes portant le même
  // `gmailLabelId` (doublon d'un import antérieur) n'en gardent qu'une.
  const claimedRows = new Set<number>();

  gmailLabels.forEach(({ gmailLabelId, code, label }) => {
    const rowIndex = indexByGmailId.get(gmailLabelId);
    if (rowIndex !== undefined && !claimedRows.has(rowIndex)) {
      claimedRows.add(rowIndex);
      const existing = existingRows[rowIndex];
      if (existing.code !== code || existing.label !== label) {
        toRename.push({ rowIndex, code, label });
      }
      return;
    }

    const legacyRowIndex = legacyIndexByCode.get(code);
    if (legacyRowIndex !== undefined && !claimedRows.has(legacyRowIndex)) {
      claimedRows.add(legacyRowIndex);
      toAdopt.push({ rowIndex: legacyRowIndex, code, label, gmailLabelId });
      return;
    }

    toInsert.push({ code, label, gmailLabelId });
  });

  const toRemove: number[] = [];
  existingRows.forEach((_, i) => {
    if (!claimedRows.has(i)) toRemove.push(i);
  });

  return { toRename, toAdopt, toInsert, toRemove };
}

/**
 * Effet d'une synchro sur le *vocabulaire* des codes, par opposition aux
 * lignes : `DRIVE_SOURCES.labelCodes` stocke des codes en dur, qu'un
 * renommage ou un retrait rendrait pendants.
 *
 * Un code n'est réputé renommé/retiré que s'il ne subsiste nulle part
 * après la synchro : l'effondrement de deux lignes en doublon retire une
 * ligne sans retirer son code, et deux lignes distinctes peuvent partager
 * un code — dans les deux cas les affectations doivent rester intactes.
 */
export interface LabelCodeDelta {
  renamed: Array<{ from: string; to: string }>;
  removed: string[];
}

export function planLabelCodeDelta(existingRows: Label[], plan: LabelSyncPlan): LabelCodeDelta {
  const removedIndices = new Set(plan.toRemove);
  const codeByRenamedIndex = new Map(plan.toRename.map(r => [r.rowIndex, r.code]));
  const codeByAdoptedIndex = new Map(plan.toAdopt.map(a => [a.rowIndex, a.code]));

  const finalCodes = new Set<string>();
  existingRows.forEach((row, i) => {
    if (removedIndices.has(i)) return;
    const code = codeByRenamedIndex.get(i) || codeByAdoptedIndex.get(i) || row.code;
    if (code) finalCodes.add(code);
  });
  plan.toInsert.forEach(entry => {
    if (entry.code) finalCodes.add(entry.code);
  });

  const renamed: Array<{ from: string; to: string }> = [];
  plan.toRename.forEach(({ rowIndex, code }) => {
    const from = existingRows[rowIndex].code;
    if (from && from !== code && !finalCodes.has(from)) renamed.push({ from, to: code });
  });

  const removed = Array.from(
    new Set(plan.toRemove.map(i => existingRows[i].code).filter(code => code && !finalCodes.has(code)))
  ).sort();

  return { renamed, removed };
}

/**
 * Réécriture des affectations éditoriales d'une source Drive après un
 * changement de vocabulaire. Ne renvoie que les sources réellement
 * modifiées, et compare à ensemble (et non à liste) pour qu'un simple
 * désordre d'écriture ancien ne déclenche pas une écriture inutile —
 * une synchro sans changement doit rester un vrai no-op.
 */
export function planSourceLabelCodeRewrites<T extends { id: string; labelCodes: string[] }>(
  sources: T[],
  delta: LabelCodeDelta
): Array<{ id: string; labelCodes: string[] }> {
  if (!delta.renamed.length && !delta.removed.length) return [];

  const renameByCode = new Map(delta.renamed.map(({ from, to }) => [from, to]));
  const removedCodes = new Set(delta.removed);
  const updates: Array<{ id: string; labelCodes: string[] }> = [];

  sources.forEach(source => {
    const current = source.labelCodes || [];
    const next = Array.from(
      new Set(current.map(code => renameByCode.get(code) || code).filter(code => code && !removedCodes.has(code)))
    ).sort();
    const currentAsSet = Array.from(new Set(current.filter(Boolean))).sort();
    if (next.join(' ') !== currentAsSet.join(' ')) updates.push({ id: source.id, labelCodes: next });
  });

  return updates;
}

// ---------------------------------------------------------------------------
// SOFTWARE
// ---------------------------------------------------------------------------

export type SoftwareRole = 'source' | 'target' | 'peripheral';

export interface Software {
  code: string;
  label: string;
  publisher: string;
  role: SoftwareRole;
  migrationStatus: string;
}

export const SOFTWARE_SHEET_NAME = 'SOFTWARE';
export const SOFTWARE_SCHEMA: Record<keyof Software, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  label: { column: 'label', type: 'string' },
  publisher: { column: 'publisher', type: 'string' },
  role: { column: 'role', type: 'string' },
  migrationStatus: { column: 'migrationStatus', type: 'string' }
};

// ---------------------------------------------------------------------------
// PEOPLE
// ---------------------------------------------------------------------------

export interface Person {
  code: string;
  name: string;
  email: string;
  department: string;
  role: string;
}

export const PEOPLE_SHEET_NAME = 'PEOPLE';
export const PEOPLE_SCHEMA: Record<keyof Person, { column: string; type: 'string' }> = {
  code: { column: 'code', type: 'string' },
  name: { column: 'name', type: 'string' },
  email: { column: 'email', type: 'string' },
  department: { column: 'department', type: 'string' },
  role: { column: 'role', type: 'string' }
};

// ---------------------------------------------------------------------------
// STATUSES — machines à états par domaine
// ---------------------------------------------------------------------------

export type Domain = 'document' | 'thread' | 'action' | 'decision' | 'risk' | 'task';

export interface Status {
  code: string;
  domain: Domain;
  label: string;
  order: number;
}

export const STATUSES_SHEET_NAME = 'STATUSES';
export const STATUSES_SCHEMA: { code: { column: string; type: 'string' }; domain: { column: string; type: 'string' }; label: { column: string; type: 'string' }; order: { column: string; type: 'number' } } = {
  code: { column: 'code', type: 'string' },
  domain: { column: 'domain', type: 'string' },
  label: { column: 'label', type: 'string' },
  order: { column: 'order', type: 'number' }
};

// ---------------------------------------------------------------------------
// DOC_TYPES
// ---------------------------------------------------------------------------

export interface DocType {
  code: string;
  label: string;
  mimeTypes: string[];
  extractor: string;
}

export const DOC_TYPES_SHEET_NAME = 'DOC_TYPES';
export const DOC_TYPES_SCHEMA: { code: { column: string; type: 'string' }; label: { column: string; type: 'string' }; mimeTypes: { column: string; type: 'stringArray' }; extractor: { column: string; type: 'string' } } = {
  code: { column: 'code', type: 'string' },
  label: { column: 'label', type: 'string' },
  mimeTypes: { column: 'mimeTypes', type: 'stringArray' },
  extractor: { column: 'extractor', type: 'string' }
};

// ---------------------------------------------------------------------------
// DRIVE_SOURCES — sources Drive explicitement gouvernees avant leur scan.
// ---------------------------------------------------------------------------

export const DRIVE_SOURCE_ITEM_TYPES = ['file', 'folder'] as const;
export type DriveSourceItemType = typeof DRIVE_SOURCE_ITEM_TYPES[number];

export const DRIVE_SOURCE_KINDS = ['document', 'meetingNote'] as const;
export type DriveSourceKind = typeof DRIVE_SOURCE_KINDS[number];

/**
 * Registre canonique des entrees Drive configurees par l'operateur. `driveId`
 * designe toujours la cible (fichier ou dossier) ; `shortcutId` n'est que la
 * projection Drive optionnelle utilisee pour les sources individuelles.
 * L'association multi-projets existe avant le premier scan afin que `rag`
 * puisse echouer ferme sans ouvrir une cible gouvernee par un projet inactif.
 */
export interface DriveSourceEntry extends Entity {
  driveId: string;
  shortcutId: string;
  itemType: DriveSourceItemType;
  kind: DriveSourceKind;
  displayName: string;
  projectCodes: string[];
  /** Affectation éditoriale optionnelle (contrairement à projectCodes, jamais requise) — projetée sur DOCUMENTS.labels au scan suivant, voir rag/sources. */
  labelCodes: string[];
}

export const DRIVE_SOURCES_SHEET_NAME = 'DRIVE_SOURCES';
export const DRIVE_SOURCES_SCHEMA: Schema<DriveSourceEntry> = {
  id: { column: 'id', type: 'string' },
  driveId: { column: 'driveId', type: 'string' },
  shortcutId: { column: 'shortcutId', type: 'string' },
  itemType: { column: 'itemType', type: 'string' },
  kind: { column: 'kind', type: 'string' },
  displayName: { column: 'displayName', type: 'string' },
  projectCodes: { column: 'projectCodes', type: 'stringArray' },
  labelCodes: { column: 'labelCodes', type: 'stringArray' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// DOCUMENTS (§4.3.2) — le registre vit ici, pas dans le classeur de rag.
// ---------------------------------------------------------------------------

export type DocumentStatus = 'active' | 'obsolete' | 'superseded';
export type Confidentiality = 'normal' | 'restricted';

export interface DocumentEntry extends Entity {
  driveId: string;
  url: string;
  title: string;
  mimeType: string;
  typeCode: string;
  projectCode: string;
  labels: string[];
  software: string[];
  documentDate: string;
  author: string;
  contentHash: string;
  /** Pointeur vers le cache JSONL extrait/nettoyé, déposé sur Drive au scan (§4.3.9 "CHUNKS", §6.2 "contenu intégral") — jamais en cellule (règle d'or #15). Vide tant qu'aucun scan n'a écrit de contenu (CONTENT_FOLDER_ID non configuré, ou document sans texte extractible). */
  contentFileId: string;
  /**
   * Versions techniques de l'extracteur/du chunker ayant produit le cache
   * courant, et version du format du fichier JSONL lui-même —
   * `contentFormatVersion` n'est pas encore comparée par le scan (aucun
   * changement de format depuis son introduction), mais existe dès
   * maintenant pour ne pas avoir à retoucher le schéma le jour où il faudra
   * la comparer. Un changement d'`extractorVersion`/`chunkerVersion` force
   * une reconstruction complète au prochain scan, même si `contentHash` n'a
   * pas bougé (voir discovery/index.ts) — c'est ce qui rend la migration
   * vers le modèle CHUNKS auto-pilotée : une valeur vide (ligne DOCUMENTS
   * pré-existante, jamais encore rescannée sous ce schéma) ne correspond
   * jamais à EXTRACTOR_VERSION/CHUNKER_VERSION, donc chaque document est
   * reconstruit une fois, à son prochain passage dans le job de scan.
   */
  extractorVersion: string;
  chunkerVersion: string;
  contentFormatVersion: string;
  scanDate: string;
  scanStatus: string;
  documentStatus: DocumentStatus;
  replacedBy: string;
  confidentiality: Confidentiality;
  writable: boolean;
}

export interface DocFilter {
  projectCode?: string;
  typeCode?: string;
  confidentiality?: Confidentiality;
  documentStatus?: DocumentStatus;
}

export const DOCUMENTS_SHEET_NAME = 'DOCUMENTS';
export const DOCUMENTS_SCHEMA: Schema<DocumentEntry> = {
  id: { column: 'id', type: 'string' },
  driveId: { column: 'driveId', type: 'string' },
  url: { column: 'url', type: 'string' },
  title: { column: 'title', type: 'string' },
  mimeType: { column: 'mimeType', type: 'string' },
  typeCode: { column: 'typeCode', type: 'string' },
  projectCode: { column: 'projectCode', type: 'string' },
  labels: { column: 'labels', type: 'stringArray' },
  software: { column: 'software', type: 'stringArray' },
  documentDate: { column: 'documentDate', type: 'string' },
  author: { column: 'author', type: 'string' },
  contentHash: { column: 'contentHash', type: 'string' },
  contentFileId: { column: 'contentFileId', type: 'string' },
  extractorVersion: { column: 'extractorVersion', type: 'string' },
  chunkerVersion: { column: 'chunkerVersion', type: 'string' },
  contentFormatVersion: { column: 'contentFormatVersion', type: 'string' },
  scanDate: { column: 'scanDate', type: 'string' },
  scanStatus: { column: 'scanStatus', type: 'string' },
  documentStatus: { column: 'documentStatus', type: 'string' },
  replacedBy: { column: 'replacedBy', type: 'string' },
  confidentiality: { column: 'confidentiality', type: 'string' },
  writable: { column: 'writable', type: 'boolean' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// CHUNKS / CHUNK_REVISIONS (§4.3.9) — unité minimale adressable, classable et
// publiable ; un document/fil reste l'unité source, ses chunks permettent de
// représenter plusieurs sujets sans recopier la source dans chaque vue.
// Écrivain : rag, exclusivement. Phase courante : ingestion Drive seule,
// les fils Gmail n'écrivent pas encore ici (ARCHITECTURE.md §9 item 7).
// ---------------------------------------------------------------------------

export type ChunkStatus = 'active' | 'superseded';
export type InjectionLevel = 'integral' | 'synthese' | 'index_seul';

/**
 * `stableKey` est la clé de réconciliation au re-scan (avec `sourceId`) —
 * native quand la source en fournit une (`sheetId` Sheets, `objectId`
 * Slides), sinon une valeur constante à défaut de structure exploitable
 * (`'body'` pour Docs/PDF, un seul chunk pour toute la source). `ordinal`
 * est la position, `anchor` le libellé humain — aucun des deux n'est une
 * clé de réconciliation, seulement de l'affichage.
 *
 * `contentFileId`/`contentKey` retrouvent la révision courante dans le
 * cache JSONL partagé par tous les chunks de la même source :
 * `contentKey` vaut toujours `currentRevisionId` sur cette table (recopié
 * pour que le mécanisme de lookup (contentFileId, contentKey) soit
 * identique qu'on parte d'une ligne CHUNKS ou CHUNK_REVISIONS).
 *
 * `classificationRulesHash`/`summary`/`synthese`/`injectionLevelOverride`/
 * `tokensIntegral`/`tokensSynthese` restent vides/nuls tant que la
 * classification par chunk et les niveaux d'injection ne sont pas
 * implémentés (phases suivantes) — colonnes posées maintenant pour ne pas
 * migrer le schéma une seconde fois.
 */
export interface ChunkEntry extends Entity {
  sourceId: string;
  stableKey: string;
  ordinal: number;
  anchor: string;
  currentRevisionId: string;
  contentFileId: string;
  contentKey: string;
  contentHash: string;
  classificationRulesHash: string;
  summary: string;
  synthese: string;
  injectionLevelOverride: InjectionLevel | '';
  tokensIntegral: number;
  tokensSynthese: number;
  /** Cycle de vie fonctionnel du passage — distinct de `status` (soft-delete technique standard, hérité d'Entity). Une disparition au re-scan passe à `superseded`, jamais de suppression physique. */
  chunkStatus: ChunkStatus;
}

export const CHUNKS_SHEET_NAME = 'CHUNKS';
export const CHUNKS_SCHEMA: Schema<ChunkEntry> = {
  id: { column: 'id', type: 'string' },
  sourceId: { column: 'sourceId', type: 'string' },
  stableKey: { column: 'stableKey', type: 'string' },
  ordinal: { column: 'ordinal', type: 'number' },
  anchor: { column: 'anchor', type: 'string' },
  currentRevisionId: { column: 'currentRevisionId', type: 'string' },
  contentFileId: { column: 'contentFileId', type: 'string' },
  contentKey: { column: 'contentKey', type: 'string' },
  contentHash: { column: 'contentHash', type: 'string' },
  classificationRulesHash: { column: 'classificationRulesHash', type: 'string' },
  summary: { column: 'summary', type: 'string' },
  synthese: { column: 'synthese', type: 'string' },
  injectionLevelOverride: { column: 'injectionLevelOverride', type: 'string' },
  tokensIntegral: { column: 'tokensIntegral', type: 'number' },
  tokensSynthese: { column: 'tokensSynthese', type: 'number' },
  chunkStatus: { column: 'chunkStatus', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

/**
 * Révision immuable d'un chunk — fige le contenu qui a servi ou pourra
 * servir de preuve. `id` = `CRV-{hash(chunkId|contentHash)}` (dérivé, pas
 * séquentiel, voir `Ids.chunkRevisionId`). Contenu et ancrage sont
 * immuables une fois créés ; seul `status` (soft-delete technique) peut
 * évoluer. `contentKey` vaut toujours `id` sur cette table (même
 * mécanisme de lookup que sur CHUNKS, voir plus haut).
 */
export interface ChunkRevisionEntry extends Entity {
  chunkId: string;
  sourceId: string;
  contentHash: string;
  contentFileId: string;
  contentKey: string;
  anchor: string;
}

export const CHUNK_REVISIONS_SHEET_NAME = 'CHUNK_REVISIONS';
export const CHUNK_REVISIONS_SCHEMA: Schema<ChunkRevisionEntry> = {
  id: { column: 'id', type: 'string' },
  chunkId: { column: 'chunkId', type: 'string' },
  sourceId: { column: 'sourceId', type: 'string' },
  contentHash: { column: 'contentHash', type: 'string' },
  contentFileId: { column: 'contentFileId', type: 'string' },
  contentKey: { column: 'contentKey', type: 'string' },
  anchor: { column: 'anchor', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// MEETINGS (§4.3.3) — une note de réunion est un document ; une réunion n'en est pas un.
// ---------------------------------------------------------------------------

export interface MeetingEntry extends Entity {
  docId: string;
  series: string;
  date: string;
  participants: string[];
  projectCode: string;
  eventId: string;
}

export const MEETINGS_SHEET_NAME = 'MEETINGS';
export const MEETINGS_SCHEMA: Schema<MeetingEntry> = {
  id: { column: 'id', type: 'string' },
  docId: { column: 'docId', type: 'string' },
  series: { column: 'series', type: 'string' },
  date: { column: 'date', type: 'string' },
  participants: { column: 'participants', type: 'stringArray' },
  projectCode: { column: 'projectCode', type: 'string' },
  eventId: { column: 'eventId', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// THREADS (§4.3.4) — l'unité d'ingestion Gmail, jamais le message isolé.
// ---------------------------------------------------------------------------

export type MailRegime = 'window' | 'permanent';

export interface ThreadEntry extends Entity {
  gmailThreadId: string;
  subject: string;
  /** Une phrase — sans elle, INDEX.md est illisible (§4.3.4). */
  summary: string;
  projectCode: string;
  labels: string[];
  software: string[];
  /** Codes PEOPLE ; non résolus conservés en champ libre (préfixés "?" par le classifieur, voir rag/mail). */
  participants: string[];
  startDate: string;
  lastMessageDate: string;
  messageCount: number;
  lastHistoryId: string;
  contentFileId: string;
  regime: MailRegime;
  /** Défaut 'restricted' — l'inverse du régime des documents (§5.2.2). */
  confidentiality: Confidentiality;
  scanStatus: string;
  scanDate: string;
}

export interface ThreadFilter {
  projectCode?: string;
  regime?: MailRegime;
  confidentiality?: Confidentiality;
}

export const THREADS_SHEET_NAME = 'THREADS';
export const THREADS_SCHEMA: Schema<ThreadEntry> = {
  id: { column: 'id', type: 'string' },
  gmailThreadId: { column: 'gmailThreadId', type: 'string' },
  subject: { column: 'subject', type: 'string' },
  summary: { column: 'summary', type: 'string' },
  projectCode: { column: 'projectCode', type: 'string' },
  labels: { column: 'labels', type: 'stringArray' },
  software: { column: 'software', type: 'stringArray' },
  participants: { column: 'participants', type: 'stringArray' },
  startDate: { column: 'startDate', type: 'string' },
  lastMessageDate: { column: 'lastMessageDate', type: 'string' },
  messageCount: { column: 'messageCount', type: 'number' },
  lastHistoryId: { column: 'lastHistoryId', type: 'string' },
  contentFileId: { column: 'contentFileId', type: 'string' },
  regime: { column: 'regime', type: 'string' },
  confidentiality: { column: 'confidentiality', type: 'string' },
  scanStatus: { column: 'scanStatus', type: 'string' },
  scanDate: { column: 'scanDate', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// EMAILS (§4.3.5) — curseur d'incrémental, aucun corps de message en cellule.
// ---------------------------------------------------------------------------

export interface EmailEntry extends Entity {
  threadId: string;
  gmailMessageId: string;
  sender: string;
  date: string;
  hasAttachments: boolean;
  extractionDate: string;
}

export const EMAILS_SHEET_NAME = 'EMAILS';
export const EMAILS_SCHEMA: Schema<EmailEntry> = {
  id: { column: 'id', type: 'string' },
  threadId: { column: 'threadId', type: 'string' },
  gmailMessageId: { column: 'gmailMessageId', type: 'string' },
  sender: { column: 'sender', type: 'string' },
  date: { column: 'date', type: 'string' },
  hasAttachments: { column: 'hasAttachments', type: 'boolean' },
  extractionDate: { column: 'extractionDate', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

// ---------------------------------------------------------------------------
// DECISIONS (§7, D-014) — l'entité qui répond, dans huit mois, à « pourquoi
// cet arbitrage a-t-il été rendu ». Écrivain unique : `backlog` ; `rag` et
// `planner` la lisent, d'où sa place dans l'index partagé et non dans le
// classeur propre de backlog.
//
// Aucun `sourceId` : une décision peut être proposée dans un fil, confirmée
// en réunion, puis documentée dans une spécification. Ses preuves sont donc
// des arêtes multiples (`derived_from`, `confirmed_by`, `supports`) ciblant
// une CHUNK_REVISION quand l'ancrage textuel précis est connu, et son
// historique passe par `supersedes` — jamais par une réécriture sur place.
//
// Thèmes, logiciels et projets secondaires passent par ENTITY_LABELS :
// `projetPrincipal` n'est qu'une projection d'affichage, jamais le filtre
// canonique (même règle que `THREADS.projectCode`, §5.2.4).
// ---------------------------------------------------------------------------

export const DECISION_STATUSES = ['candidate', 'confirmed', 'superseded', 'revoked'] as const;

export type DecisionStatus = typeof DECISION_STATUSES[number];

/**
 * Le contenu figé dès la confirmation (D-014). `statut`, `dateRevue`,
 * `decideurs`, `confidentiality` et les champs d'audit restent modifiables :
 * ce sont eux qui portent la vie de la décision après coup. Corriger le
 * fond d'une décision confirmée demande une NOUVELLE décision reliée par
 * `supersedes`.
 */
export const DECISION_FROZEN_FIELDS = ['objet', 'decision', 'alternativesEcartees', 'motif', 'dateEffet'] as const;

export type DecisionFrozenField = typeof DECISION_FROZEN_FIELDS[number];

/**
 * Champs nommés d'après §7, y compris leurs formes françaises : le
 * document de spec est le contrat, et les en-têtes de la feuille, du
 * template `.xlsx` et du seed doivent coïncider avec lui au caractère près.
 */
export interface DecisionEntry extends Entity {
  objet: string;
  decision: string;
  alternativesEcartees: string;
  motif: string;
  statut: DecisionStatus;
  dateDecision: string;
  dateEffet: string;
  dateRevue: string;
  /** Codes PEOPLE ; une valeur non résolue est conservée telle quelle plutôt que rejetée (règle d'or #3 ter, gouvernance souple). */
  decideurs: string[];
  /** Projection d'affichage. Le filtre canonique par projet reste les labels validés — §6.5. */
  projetPrincipal: string;
  /** backlog (D-024) : ID du label Gmail derrière `projetPrincipal`, pour suivre un renommage. */
  projetLabelId?: string;
  confidentiality: Confidentiality;
}

export interface DecisionFilter {
  statut?: DecisionStatus;
  projetPrincipal?: string;
  confidentiality?: Confidentiality;
}

export const DECISIONS_SHEET_NAME = 'DECISIONS';
export const DECISIONS_SCHEMA: Schema<DecisionEntry> = {
  id: { column: 'id', type: 'string' },
  objet: { column: 'objet', type: 'string' },
  decision: { column: 'decision', type: 'string' },
  alternativesEcartees: { column: 'alternativesEcartees', type: 'string' },
  motif: { column: 'motif', type: 'string' },
  statut: { column: 'statut', type: 'string' },
  dateDecision: { column: 'dateDecision', type: 'string' },
  dateEffet: { column: 'dateEffet', type: 'string' },
  dateRevue: { column: 'dateRevue', type: 'string' },
  decideurs: { column: 'decideurs', type: 'stringArray' },
  projetPrincipal: { column: 'projetPrincipal', type: 'string' },
  projetLabelId: { column: 'projetLabelId', type: 'string', autoCreate: true },
  confidentiality: { column: 'confidentiality', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

/** Valide une valeur venant d'une source non typée (feuille, formulaire) — même forme qu'isValidProjectStatus. */
export function isValidDecisionStatus(value: unknown): value is DecisionStatus {
  return typeof value === 'string' && (DECISION_STATUSES as readonly string[]).includes(value);
}

/** Seul `candidate` autorise l'édition du fond ; tous les autres états sont figés (D-014). */
export function isDecisionFrozen(statut: DecisionStatus): boolean {
  return statut !== 'candidate';
}

/**
 * Champs figés que ce correctif changerait RÉELLEMENT — cœur pur de la
 * garde d'immuabilité, testable hors GAS.
 *
 * Réécrire un champ figé avec sa valeur actuelle n'est pas une violation :
 * une UI renvoie le formulaire entier à chaque enregistrement, et refuser
 * ce cas rendrait impossible la seule chose encore permise après
 * confirmation — changer le statut ou la date de revue.
 */
export function decisionFrozenViolations(current: DecisionEntry, patch: Partial<DecisionEntry>): DecisionFrozenField[] {
  if (!isDecisionFrozen(current.statut)) return [];
  return DECISION_FROZEN_FIELDS.filter(
    field => patch[field] !== undefined && patch[field] !== current[field]
  );
}

/**
 * Transitions autorisées. `confirmed` ne redevient jamais `candidate` :
 * ce retour en arrière rouvrirait l'édition d'un contenu déjà figé et
 * viderait D-014 de son sens. `superseded` et `revoked` sont terminaux.
 */
export function isAllowedDecisionTransition(from: DecisionStatus, to: DecisionStatus): boolean {
  if (from === to) return true;
  if (from === 'candidate') return to === 'confirmed' || to === 'revoked';
  if (from === 'confirmed') return to === 'superseded' || to === 'revoked';
  return false;
}

// ---------------------------------------------------------------------------
// RAID (§7) — risques, hypothèses, issues, dépendances. Même classeur, même
// écrivain unique que DECISIONS, forme volontairement plus simple : pas de
// contenu figé, un élément RAID vit et se met à jour jusqu'à sa clôture.
// ---------------------------------------------------------------------------

export const RAID_TYPES = ['risque', 'hypothese', 'issue', 'dependance'] as const;

export type RaidType = typeof RAID_TYPES[number];

export interface RaidEntry extends Entity {
  type: RaidType;
  libelle: string;
  probabilite: string;
  impact: string;
  mitigation: string;
  /** Code PEOPLE, même souplesse que `decideurs`. */
  proprietaire: string;
  statut: string;
  dateRevue: string;
  confidentiality: Confidentiality;
}

export interface RaidFilter {
  type?: RaidType;
  confidentiality?: Confidentiality;
}

export const RAID_SHEET_NAME = 'RAID';
export const RAID_SCHEMA: Schema<RaidEntry> = {
  id: { column: 'id', type: 'string' },
  type: { column: 'type', type: 'string' },
  libelle: { column: 'libelle', type: 'string' },
  probabilite: { column: 'probabilite', type: 'string' },
  impact: { column: 'impact', type: 'string' },
  mitigation: { column: 'mitigation', type: 'string' },
  proprietaire: { column: 'proprietaire', type: 'string' },
  statut: { column: 'statut', type: 'string' },
  dateRevue: { column: 'dateRevue', type: 'string' },
  confidentiality: { column: 'confidentiality', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

export function isValidRaidType(value: unknown): value is RaidType {
  return typeof value === 'string' && (RAID_TYPES as readonly string[]).includes(value);
}

// ---------------------------------------------------------------------------
// CLASSIFICATION_RULES — pré-classification par regex, avant validation humaine.
// ---------------------------------------------------------------------------

export type ClassificationField = 'projectCode' | 'labels' | 'software';

export interface ClassificationRule {
  id: string;
  pattern: string;
  field: ClassificationField;
  value: string;
  active: boolean;
}

export const CLASSIFICATION_RULES_SHEET_NAME = 'CLASSIFICATION_RULES';
export const CLASSIFICATION_RULES_SCHEMA: Record<keyof ClassificationRule, { column: string; type: 'string' | 'boolean' }> = {
  id: { column: 'id', type: 'string' },
  pattern: { column: 'pattern', type: 'string' },
  field: { column: 'field', type: 'string' },
  value: { column: 'value', type: 'string' },
  active: { column: 'active', type: 'boolean' }
};

// ---------------------------------------------------------------------------
// CLEANING_RULES (§5.2.3) — motifs de coupure des mails, ajustables sans déploiement.
// ---------------------------------------------------------------------------

export type CleaningType = 'quote' | 'signature' | 'legal_notice';

export interface CleaningRule {
  type: CleaningType;
  pattern: string;
  active: boolean;
  comment: string;
}

export const CLEANING_RULES_SHEET_NAME = 'CLEANING_RULES';
export const CLEANING_RULES_SCHEMA: Record<keyof CleaningRule, { column: string; type: 'string' | 'boolean' }> = {
  type: { column: 'type', type: 'string' },
  pattern: { column: 'pattern', type: 'string' },
  active: { column: 'active', type: 'boolean' },
  comment: { column: 'comment', type: 'string' }
};
