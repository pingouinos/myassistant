/**
 * Façade de lecture du référentiel partagé (ARCHITECTURE.md §4.3), mise en
 * cache (`CacheService`, TTL 6h, clé versionnée). Les tables de référence
 * simples (PROJECTS, THEMES...) ont une clé naturelle (`code`), pas d'ID
 * généré : elles sont lues directement, pas via `SheetRepository<Entity>`.
 * Les registres applicatifs (DOCUMENTS, MEETINGS, THREADS, EMAILS) ont un ID
 * généré et sont exposés à la fois en lecture ici et via les fabriques de
 * `SheetRepository` en bas de fichier, pour les modules qui doivent y
 * écrire (rag découvre/scanne, backlog transforme une note en réunion).
 * Ces deux familles vivent dans deux classeurs distincts (§4.3bis) — les
 * tables de référence dans `MyAssistant_Reference` (`referentielId`), les
 * registres applicatifs dans `MyAssistant_Index` (`indexId`) — mais cette
 * façade les expose de façon uniforme, l'appelant n'a jamais à savoir lequel.
 *
 * Invalidation : tout écrivain Apps Script doit appeler
 * `Referentiel.invalidateCache()` après une écriture dans une table de
 * référence (les registres à ID généré n'ont pas ce problème, ils ne sont
 * jamais mis en cache ici — un getValues() de plus par lecture reste bon
 * marché face au risque de servir des données périmées). Les scripts
 * Node (`scripts/*.mjs`) qui modifient le référentiel n'ont, eux, aucun
 * accès à CacheService : après un `seed-referentiel.mjs` ou un
 * `sync-gmail-labels.mjs`, relancer manuellement `invalidateCache()` depuis
 * l'éditeur Apps Script de chaque module (ou attendre l'expiration du TTL).
 */

import { SheetRepository, serializeValue, FieldType, ensureWorkbook, schemaColumns } from '../data';
import { getConfig, configProblem } from '../config';
import { ReferentielError } from '../errors';
import { Ids } from '../ids';
import { EntityLabels, EntityLabel, EntityLabelFilter } from '../labels';
import {
  Project, ProjectStatus, projectStatusOrNull, PROJECTS_SHEET_NAME, PROJECTS_SCHEMA,
  Label, LABELS_SHEET_NAME, LABELS_SCHEMA, planLabelSyncFromGmail, planLabelCodeDelta, planSourceLabelCodeRewrites,
  Software, SoftwareRole, SOFTWARE_SHEET_NAME, SOFTWARE_SCHEMA,
  Person, PEOPLE_SHEET_NAME, PEOPLE_SCHEMA,
  Status, Domain, STATUSES_SHEET_NAME, STATUSES_SCHEMA,
  DocType, DOC_TYPES_SHEET_NAME, DOC_TYPES_SCHEMA,
  DriveSourceEntry, DRIVE_SOURCES_SHEET_NAME, DRIVE_SOURCES_SCHEMA,
  DocumentEntry, DocFilter, DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA,
  ChunkEntry, CHUNKS_SHEET_NAME, CHUNKS_SCHEMA,
  ChunkRevisionEntry, CHUNK_REVISIONS_SHEET_NAME, CHUNK_REVISIONS_SCHEMA,
  MeetingEntry, MEETINGS_SHEET_NAME, MEETINGS_SCHEMA,
  ThreadEntry, ThreadFilter, THREADS_SHEET_NAME, THREADS_SCHEMA,
  EmailEntry, EMAILS_SHEET_NAME, EMAILS_SCHEMA,
  DecisionEntry, DecisionFilter, DECISIONS_SHEET_NAME, DECISIONS_SCHEMA,
  RaidEntry, RaidFilter, RAID_SHEET_NAME, RAID_SCHEMA,
  ClassificationRule, CLASSIFICATION_RULES_SHEET_NAME, CLASSIFICATION_RULES_SCHEMA,
  CleaningRule, CLEANING_RULES_SHEET_NAME, CLEANING_RULES_SCHEMA
} from './types';

export * from './types';

// ---------------------------------------------------------------------------
// Installation (ARCHITECTURE.md §3.8) — titres + (nom d'onglet, schéma) de
// chaque classeur partagé, consommés par `core/data`'s `ensureWorkbook` /
// `schemaColumns`. Duplique volontairement les titres de
// `scripts/lib/sheet-schemas.mjs` (fichier Node, ne peut pas importer du
// TypeScript) — les en-têtes, elles, ne sont PAS dupliquées : dérivées ici
// des mêmes `*_SCHEMA` que `SheetRepository`, donc jamais désynchronisées
// du modèle réel.
// ---------------------------------------------------------------------------

export const REFERENTIEL_WORKBOOK_TITLE = 'MyAssistant_Reference';
export const INDEX_WORKBOOK_TITLE = 'MyAssistant_Index';

/** Config curatée à la main — voir §4.3. Les partitions `LINKS_*` n'y sont pas : elles vivent dans le classeur d'index (§4.3bis), posées par `linksPartitionSheets()` — voir core/links. */
export const REFERENTIEL_SHEET_SCHEMAS: Array<[string, Record<string, { column: string }>]> = [
  [PROJECTS_SHEET_NAME, PROJECTS_SCHEMA],
  [LABELS_SHEET_NAME, LABELS_SCHEMA],
  [SOFTWARE_SHEET_NAME, SOFTWARE_SCHEMA],
  [PEOPLE_SHEET_NAME, PEOPLE_SCHEMA],
  [STATUSES_SHEET_NAME, STATUSES_SCHEMA],
  [DOC_TYPES_SHEET_NAME, DOC_TYPES_SCHEMA],
  [CLASSIFICATION_RULES_SHEET_NAME, CLASSIFICATION_RULES_SCHEMA],
  [CLEANING_RULES_SHEET_NAME, CLEANING_RULES_SCHEMA]
];

/** Registres générés par les scans — voir §4.3bis. Les partitions `LINKS_*` et `ENTITY_LABELS_*` vivent dans core/links et core/labels (importées séparément par l'appelant) pour ne pas faire dépendre core/referentiel de ces deux modules. */
export const INDEX_SHEET_SCHEMAS: Array<[string, Record<string, { column: string }>]> = [
  [DRIVE_SOURCES_SHEET_NAME, DRIVE_SOURCES_SCHEMA],
  [DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA],
  [CHUNKS_SHEET_NAME, CHUNKS_SCHEMA],
  [CHUNK_REVISIONS_SHEET_NAME, CHUNK_REVISIONS_SCHEMA],
  [MEETINGS_SHEET_NAME, MEETINGS_SCHEMA],
  [THREADS_SHEET_NAME, THREADS_SCHEMA],
  [EMAILS_SHEET_NAME, EMAILS_SCHEMA],
  [DECISIONS_SHEET_NAME, DECISIONS_SCHEMA],
  [RAID_SHEET_NAME, RAID_SCHEMA]
];

const CACHE_TTL_SECONDS = 21600; // 6h — voir §4.3
// À incrémenter à chaque évolution de la FORME des objets mis en cache (ex: un
// champ qui change de type, comme gmailLabelId string → gmailLabelIds string[]
// ici) — sinon un déploiement peut relire un JSON.parse d'un cache posé par
// l'ancienne forme et planter (ex: gmailLabelIds undefined) jusqu'à expiration
// du TTL de 6h ou un invalidateCache() manuel.
const CACHE_VERSION = 'v4';
const REFERENCE_TABLE_CACHE_KEYS = [
  'projects', 'labels', 'software', 'people', 'statuses', 'docTypes', 'classificationRules', 'cleaningRules'
];

/** MyAssistant_Data prime sur le référentiel historique quand il est configuré (D-020). */
function referentielId(): string {
  const config = getConfig();
  if (config.dataSpreadsheetId) return config.dataSpreadsheetId;
  const id = config.referentielSpreadsheetId;
  if (!id) throw new ReferentielError(`REFERENTIEL_SPREADSHEET_ID not resolved — ${configProblem('REFERENTIEL_SPREADSHEET_ID')}.`);
  return id;
}

/** Classeur `MyAssistant_Index` (§4.3bis) — registres générés, distinct du référentiel curaté. Mêmes garanties que referentielId : jamais de repli silencieux. */
function indexId(): string {
  const id = getConfig().indexSpreadsheetId;
  if (!id) throw new ReferentielError(`INDEX_SPREADSHEET_ID not resolved — ${configProblem('INDEX_SPREADSHEET_ID')}.`);
  return id;
}

/**
 * Classeur des registres de pilotage (DECISIONS, RAID, et les partitions
 * LINKS/ENTITY_LABELS que backlog y écrit) : MyAssistant_Data quand il est
 * configuré (D-020), sinon l'Index historique.
 */
export function pmoSpreadsheetId(): string {
  const config = getConfig();
  return config.dataSpreadsheetId || indexId();
}

/** Exportée pour être testable directement (vitest) — reste un détail d'implémentation de readReferenceTable pour le reste du code. */
export function coerce(raw: unknown, type: string): unknown {
  if (type === 'stringArray') {
    return String(raw ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }
  if (type === 'boolean') return raw === true || String(raw).trim().toLowerCase() === 'true';
  if (type === 'number') return raw === '' || raw === null || raw === undefined ? null : Number(raw);
  return raw === null || raw === undefined ? '' : String(raw);
}

/** Valeur par défaut d'un champ dont la colonne est absente de la feuille — mêmes types que `coerce`, pour qu'un champ « toléré absent » (voir readReferenceTable) reste du type attendu par l'appelant plutôt que `undefined`. Exportée pour être testable directement (vitest), même raison que `coerce`. */
export function defaultForType(type: string): unknown {
  if (type === 'stringArray') return [];
  if (type === 'boolean') return false;
  if (type === 'number') return null;
  return '';
}

/** Lecture générique et mise en cache d'une table de référence à clé naturelle `code`. */
function readReferenceTable<T>(sheetName: string, columnMap: Record<string, { column: string; type: string }>, cacheKey: string): T[] {
  const cache = CacheService.getScriptCache();
  const key = `referentiel:${cacheKey}:${CACHE_VERSION}`;
  const cached = cache.get(key);
  if (cached) {
    try {
      return JSON.parse(cached) as T[];
    } catch {
      // cache corrompu : on retombe sur une lecture fraîche ci-dessous.
    }
  }

  const ss = SpreadsheetApp.openById(referentielId());
  const sheet = ss.getSheetByName(sheetName);
  // Onglet facultatif absent (MyAssistant_Data ne crée PEOPLE, STATUSES,
  // LABELS... que s'ils ont du contenu, D-020) : table vide.
  if (!sheet) return [];

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2) return [];

  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const fieldByIndex: Array<{ field: string; type: string } | null> = headers.map(header => {
    const entry = Object.entries(columnMap).find(([, def]) => def.column === header);
    return entry ? { field: entry[0], type: entry[1].type } : null;
  });

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const rows: T[] = [];
  values.forEach(row => {
    const obj: Record<string, unknown> = {};
    // Un champ déclaré dans columnMap mais absent de la feuille réelle (voir
    // upsertReferenceRow, qui ajoute les colonnes à la volée mais ne migre
    // jamais les feuilles déjà existantes) reste tolérée : la boucle
    // ci-dessous ne l'écrase que si sa colonne existe, donc sans ce
    // pré-remplissage l'appelant recevrait `undefined` au lieu d'un tableau
    // vide/chaîne vide — voir le crash `.includes()` sur gmailLabelIds.
    Object.entries(columnMap).forEach(([field, def]) => { obj[field] = defaultForType(def.type); });
    let hasKey = false;
    fieldByIndex.forEach((mapping, index) => {
      if (!mapping) return;
      const raw = row[index];
      obj[mapping.field] = coerce(raw, mapping.type);
      if (mapping.field === 'code' && raw) hasKey = true;
    });
    if (hasKey) rows.push(obj as T);
  });

  cache.put(key, JSON.stringify(rows), CACHE_TTL_SECONDS);
  return rows;
}

/**
 * Écriture générique dans une table de référence à clé naturelle `code` —
 * crée une ligne si `code` est inconnu, sinon met à jour uniquement les
 * champs présents dans `patch` (les autres colonnes de la ligne existante
 * sont préservées telles quelles). Ajoute à la volée les colonnes du
 * schéma absentes de la feuille (§4.3 : un classeur référentiel déjà en
 * production n'a pas forcément encore les champs ajoutés récemment au
 * schéma) — pas de script de migration à faire tourner avant la première
 * écriture d'un nouveau champ, cette fonction pose la colonne elle-même.
 * L'appelant reste responsable d'appeler `Referentiel.invalidateCache()`
 * ensuite (voir `upsertProject`).
 */
function upsertReferenceRow<T extends { code: string }>(
  sheetName: string,
  columnMap: Record<string, { column: string; type: string }>,
  patch: Partial<T> & { code: string }
): T {
  const ss = SpreadsheetApp.openById(referentielId());
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new ReferentielError(`Sheet "${sheetName}" not found in referentiel.`);

  const lastCol = sheet.getLastColumn();
  let headers = lastCol > 0 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim()) : [];

  const missingColumns = Object.values(columnMap)
    .map(c => c.column)
    .filter(c => !headers.includes(c));
  if (missingColumns.length) {
    headers = headers.concat(missingColumns);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  const fieldByColumn: Record<string, string> = {};
  Object.entries(columnMap).forEach(([field, def]) => (fieldByColumn[def.column] = field));

  const codeColumn = columnMap.code?.column;
  if (!codeColumn) throw new ReferentielError(`No "code" field declared for "${sheetName}".`);
  const codeColIndex = headers.indexOf(codeColumn);

  const lastRow = sheet.getLastRow();
  const existingCodes = lastRow >= 2 ? sheet.getRange(2, codeColIndex + 1, lastRow - 1, 1).getValues().map(r => String(r[0] || '')) : [];
  const dataRowIndex = existingCodes.indexOf(patch.code);
  const targetRow = dataRowIndex === -1 ? lastRow + 1 : dataRowIndex + 2;
  const currentValues = dataRowIndex === -1 ? headers.map(() => '') : sheet.getRange(targetRow, 1, 1, headers.length).getValues()[0];

  const newValues = headers.map((header, i) => {
    const field = fieldByColumn[header];
    if (field && field in patch) return serializeValue((patch as Record<string, unknown>)[field], columnMap[field].type as FieldType);
    return currentValues[i];
  });

  sheet.getRange(targetRow, 1, 1, headers.length).setValues([newValues]);

  const result: Record<string, unknown> = {};
  headers.forEach((header, i) => {
    const field = fieldByColumn[header];
    if (field) result[field] = coerce(newValues[i], columnMap[field].type);
  });
  return result as T;
}

export class Referentiel {
  static projects(): Project[] {
    return readReferenceTable<Project>(PROJECTS_SHEET_NAME, PROJECTS_SCHEMA, 'projects')
      .map(project => ({ ...project, projectStatus: projectStatusOrNull(project.projectStatus) }));
  }

  /** Résolution par ID de label Gmail — jamais par nom (règle d'or #4). */
  static projectByGmailLabelId(labelId: string): Project | null {
    return Referentiel.projects().find(p => p.gmailLabelIds.includes(labelId)) || null;
  }

  /**
   * Crée ou met à jour un projet — seuls les champs présents dans `patch`
   * sont écrits, les autres colonnes d'une ligne existante sont préservées
   * (l'écran d'administration modifie une section à la fois, jamais la ligne
   * entière). Invalide le cache pour que la lecture suivante voie l'écriture.
   */
  static upsertProject(
    patch: Omit<Partial<Project>, 'projectStatus'> & { code: string; projectStatus?: ProjectStatus }
  ): Project {
    const saved = upsertReferenceRow<Project>(PROJECTS_SHEET_NAME, PROJECTS_SCHEMA, patch);
    Referentiel.invalidateCache();
    return { ...saved, projectStatus: projectStatusOrNull(saved.projectStatus) };
  }

  static labels(): Label[] {
    return readReferenceTable<Label>(LABELS_SHEET_NAME, LABELS_SCHEMA, 'labels');
  }

  /** Crée ou renomme un label — seule la table de vocabulaire, jamais un libellé libre ; pas les associations ENTITY_LABELS qui la référencent. */
  static upsertLabel(patch: Label): Label {
    const saved = upsertReferenceRow<Label>(LABELS_SHEET_NAME, LABELS_SCHEMA, patch);
    Referentiel.invalidateCache();
    return saved;
  }

  /**
   * Synchronise LABELS depuis Gmail (source de vérité, voir mail/labels.ts)
   * en un seul passage — une lecture, un lot de renommages en place, un lot
   * d'insertions, un retrait des lignes devenues sans correspondance.
   * Un label déjà importé est retrouvé par `gmailLabelId`, jamais par
   * code/nom : un renommage dans Gmail renomme la ligne existante au
   * prochain import au lieu d'en créer une seconde.
   *
   * Exception unique et transitoire : une ligne héritée sans `gmailLabelId`
   * (importée avant l'ajout de la colonne, que la migration ne backfille
   * pas) est rattachée une fois par `code`, puis suit la règle générale.
   *
   * `LABELS` étant un miroir de Gmail (voir `planLabelSyncFromGmail`),
   * toute ligne sans label Gmail correspondant est retirée — c'est ce
   * qui fait disparaître l'ancien nom après un renommage.
   *
   * Les codes étant stockés en dur dans `DRIVE_SOURCES.labelCodes`, un
   * renommage ou un retrait y est propagé dans la foulée : c'est le seul
   * point où un code change, donc le seul endroit d'où la propagation ne
   * peut pas être oubliée.
   */
  static syncLabelsFromGmail(
    gmailLabels: Label[]
  ): { imported: number; renamed: number; adopted: number; removed: number; sourcesRewritten: number } {
    const ss = SpreadsheetApp.openById(referentielId());
    const sheet = ss.getSheetByName(LABELS_SHEET_NAME);
    if (!sheet) throw new ReferentielError(`Sheet "${LABELS_SHEET_NAME}" not found in referentiel.`);

    const lastCol = sheet.getLastColumn();
    let headers = lastCol > 0 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim()) : [];
    const missingColumns = Object.values(LABELS_SCHEMA).map(c => c.column).filter(c => !headers.includes(c));
    if (missingColumns.length) {
      headers = headers.concat(missingColumns);
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }

    const codeColIndex = headers.indexOf(LABELS_SCHEMA.code.column);
    const labelColIndex = headers.indexOf(LABELS_SCHEMA.label.column);
    const gmailIdColIndex = headers.indexOf(LABELS_SCHEMA.gmailLabelId.column);

    const lastRow = sheet.getLastRow();
    const values = lastRow >= 2 ? sheet.getRange(2, 1, lastRow - 1, headers.length).getValues() : [];
    const existingRows: Label[] = values.map(row => ({
      code: String(row[codeColIndex] || ''),
      label: String(row[labelColIndex] || ''),
      gmailLabelId: String(row[gmailIdColIndex] || '')
    }));

    const plan = planLabelSyncFromGmail(existingRows, gmailLabels);
    const { toRename, toAdopt, toInsert, toRemove } = plan;
    if (!toRename.length && !toAdopt.length && !toInsert.length && !toRemove.length) {
      return { imported: 0, renamed: 0, adopted: 0, removed: 0, sourcesRewritten: 0 };
    }

    toRename.forEach(({ rowIndex, code, label }) => {
      values[rowIndex][codeColIndex] = code;
      values[rowIndex][labelColIndex] = label;
    });
    // Reprise d'une ligne héritée : on écrit aussi le `gmailLabelId` manquant,
    // sans quoi elle resterait invisible au prochain renommage.
    toAdopt.forEach(({ rowIndex, code, label, gmailLabelId }) => {
      values[rowIndex][codeColIndex] = code;
      values[rowIndex][labelColIndex] = label;
      values[rowIndex][gmailIdColIndex] = gmailLabelId;
    });

    // Le bloc de données est reconstruit en entier plutôt que corrigé ligne à
    // ligne : les retraits décalent les index, et `deleteRow` en boucle coûte
    // un appel par ligne tout en touchant la mise en forme de la feuille.
    const removed = new Set(toRemove);
    const finalRows = values.filter((_, i) => !removed.has(i));
    toInsert.forEach(entry => {
      const row = headers.map(() => '');
      row[codeColIndex] = entry.code;
      row[labelColIndex] = entry.label;
      row[gmailIdColIndex] = entry.gmailLabelId;
      finalRows.push(row);
    });

    if (lastRow >= 2) sheet.getRange(2, 1, lastRow - 1, headers.length).clearContent();
    if (finalRows.length) sheet.getRange(2, 1, finalRows.length, headers.length).setValues(finalRows);

    // `DRIVE_SOURCES.labelCodes` stocke des codes en dur : sans cette
    // réécriture, un renommage y laisserait une référence pendante que
    // `validateSourceLabelCodes` rejetterait, et le scan suivant
    // retirerait le label `origin:'manual'` du document (discovery.ts).
    // Fait ici, au seul point où un code change, pour qu'aucun appelant
    // ne puisse l'oublier.
    // Court-circuit si le vocabulaire n'a pas bougé (cas courant : un simple
    // ajout de label) — inutile d'ouvrir le classeur Index pour rien.
    const codeDelta = planLabelCodeDelta(existingRows, plan);
    let sourceRewrites: Array<{ id: string; labelCodes: string[] }> = [];
    if (codeDelta.renamed.length || codeDelta.removed.length) {
      const sources = driveSourcesRepo();
      // Les tombstones aussi : une source restaurée ne doit pas revenir
      // avec un code périmé.
      sourceRewrites = planSourceLabelCodeRewrites(sources.findAll(true), codeDelta);
      if (sourceRewrites.length) sources.updateMany(sourceRewrites);
    }

    Referentiel.invalidateCache();
    return {
      imported: toInsert.length,
      renamed: toRename.length,
      adopted: toAdopt.length,
      removed: toRemove.length,
      sourcesRewritten: sourceRewrites.length
    };
  }

  static software(role?: SoftwareRole): Software[] {
    const all = readReferenceTable<Software>(SOFTWARE_SHEET_NAME, SOFTWARE_SCHEMA, 'software');
    return role ? all.filter(l => l.role === role) : all;
  }

  static people(): Person[] {
    return readReferenceTable<Person>(PEOPLE_SHEET_NAME, PEOPLE_SCHEMA, 'people');
  }

  static personByEmail(email: string): Person | null {
    const needle = email.trim().toLowerCase();
    return Referentiel.people().find(p => p.email.trim().toLowerCase() === needle) || null;
  }

  static statuses(domain: Domain): Status[] {
    return readReferenceTable<Status>(STATUSES_SHEET_NAME, STATUSES_SCHEMA, 'statuses').filter(s => s.domain === domain);
  }

  static docTypes(): DocType[] {
    return readReferenceTable<DocType>(DOC_TYPES_SHEET_NAME, DOC_TYPES_SCHEMA, 'docTypes');
  }

  /** Sources Drive gouvernées ; les tombstones ne sont exposés que sur demande explicite. */
  static driveSources(includeDeleted = false): DriveSourceEntry[] {
    return driveSourcesRepo().findAll(includeDeleted);
  }

  /** Pré-classification par regex (§5.1) — seules les règles actives sont retournées. */
  static classificationRules(): ClassificationRule[] {
    return readReferenceTable<ClassificationRule>(CLASSIFICATION_RULES_SHEET_NAME, CLASSIFICATION_RULES_SCHEMA, 'classificationRules').filter(
      r => r.active
    );
  }

  /** Motifs de coupure des mails (§5.2.3) — seules les règles actives sont retournées. */
  static cleaningRules(): CleaningRule[] {
    return readReferenceTable<CleaningRule>(CLEANING_RULES_SHEET_NAME, CLEANING_RULES_SCHEMA, 'cleaningRules').filter(r => r.active);
  }

  static documents(filter?: DocFilter): DocumentEntry[] {
    let all = documentsRepo().findAll();
    if (filter?.projectCode) all = all.filter(d => d.projectCode === filter.projectCode);
    if (filter?.typeCode) all = all.filter(d => d.typeCode === filter.typeCode);
    if (filter?.confidentiality) all = all.filter(d => d.confidentiality === filter.confidentiality);
    if (filter?.documentStatus) all = all.filter(d => d.documentStatus === filter.documentStatus);
    return all;
  }

  static threads(filter?: ThreadFilter): ThreadEntry[] {
    let all = threadsRepo().findAll();
    if (filter?.projectCode) all = all.filter(t => t.projectCode === filter.projectCode);
    if (filter?.regime) all = all.filter(t => t.regime === filter.regime);
    if (filter?.confidentiality) all = all.filter(t => t.confidentiality === filter.confidentiality);
    return all;
  }

  /**
   * Décisions confirmées, candidates et historiques (§7). Lecture ouverte
   * aux trois modules ; seul `backlog` écrit. Le filtrage fin « par projet
   * et par sujet » ne se fait PAS ici : il passe par les labels validés
   * (§6.5), `projetPrincipal` n'étant qu'une projection d'affichage.
   */
  static decisions(filter?: DecisionFilter): DecisionEntry[] {
    let all = decisionsRepo().findAll();
    if (filter?.statut) all = all.filter(d => d.statut === filter.statut);
    if (filter?.projetPrincipal) all = all.filter(d => d.projetPrincipal === filter.projetPrincipal);
    if (filter?.confidentiality) all = all.filter(d => d.confidentiality === filter.confidentiality);
    return all;
  }

  /** Éléments RAID — mêmes règles de lecture/écriture que `decisions`. */
  static raid(filter?: RaidFilter): RaidEntry[] {
    let all = raidRepo().findAll();
    if (filter?.type) all = all.filter(r => r.type === filter.type);
    if (filter?.confidentiality) all = all.filter(r => r.confidentiality === filter.confidentiality);
    return all;
  }

  /** Labels génériques par entité — délègue à core/labels, qui porte le partitionnement par écrivain. */
  static entityLabels(filter?: EntityLabelFilter): EntityLabel[] {
    return EntityLabels.list(indexId(), filter);
  }

  /** Résolution générique par code contre l'une des tables de référence. */
  static resolve<T>(collection: 'projects' | 'labels' | 'software' | 'people', code: string): T | null {
    const needle = code.trim().toUpperCase();
    switch (collection) {
      case 'projects':
        return (Referentiel.projects().find(p => p.code === needle) as unknown as T) || null;
      case 'labels':
        return (Referentiel.labels().find(l => l.code === needle) as unknown as T) || null;
      case 'software':
        return (Referentiel.software().find(l => l.code === needle) as unknown as T) || null;
      case 'people':
        return (Referentiel.people().find(p => p.code === needle) as unknown as T) || null;
      default:
        return null;
    }
  }

  /** À appeler après toute écriture dans une table de référence — les registres à ID généré (DOCUMENTS...) ne sont jamais mis en cache ici. */
  static invalidateCache(): void {
    const cache = CacheService.getScriptCache();
    REFERENCE_TABLE_CACHE_KEYS.forEach(key => cache.remove(`referentiel:${key}:${CACHE_VERSION}`));
  }
}

// ---------------------------------------------------------------------------
// Fabriques de repository pour les modules écrivains — règle d'or #2 :
// aucun accès direct à SpreadsheetApp hors de core/data. rag écrit
// DOCUMENTS/THREADS/EMAILS, backlog écrit MEETINGS ; les deux passent par
// ici plutôt que d'ouvrir le classeur eux-mêmes. Ces registres vivent dans
// `MyAssistant_Index` (indexId), pas dans le référentiel curaté à la main
// (referentielId) — voir §4.3bis.
// ---------------------------------------------------------------------------

export function documentsRepo(): SheetRepository<DocumentEntry> {
  return new SheetRepository<DocumentEntry>(indexId(), DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA, () => Ids.next('DOC'));
}

let ensuredDriveSourcesSpreadsheetId = '';

/**
 * Registre mono-écrivain de `rag`. L'assurance additive rend la première
 * lecture/écriture compatible avec un index existant : seul l'onglet absent
 * (ou entièrement vide) est créé/initialisé, sans toucher aux autres onglets.
 * Le chemin normal reste l'installation, qui consomme aussi
 * `INDEX_SHEET_SCHEMAS` et pose la même structure.
 */
export function driveSourcesRepo(): SheetRepository<DriveSourceEntry> {
  const spreadsheetId = indexId();
  if (ensuredDriveSourcesSpreadsheetId !== spreadsheetId) {
    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      if (ensuredDriveSourcesSpreadsheetId !== spreadsheetId) {
        ensureWorkbook(
          spreadsheetId,
          INDEX_WORKBOOK_TITLE,
          [[DRIVE_SOURCES_SHEET_NAME, schemaColumns(DRIVE_SOURCES_SCHEMA)]]
        );
        ensuredDriveSourcesSpreadsheetId = spreadsheetId;
      }
    } finally {
      lock.releaseLock();
    }
  }
  return new SheetRepository<DriveSourceEntry>(spreadsheetId, DRIVE_SOURCES_SHEET_NAME, DRIVE_SOURCES_SCHEMA, () => Ids.next('SRC'));
}

let ensuredChunkSheetsSpreadsheetId = '';

/**
 * Registres mono-écrivain de `rag`, toujours provisionnés ensemble (tout
 * write path les touche tous les deux) — même assurance additive que
 * `driveSourcesRepo` : seuls les onglets absents sont créés, sans toucher au
 * reste d'un index déjà en production (§4.3.9, ajouté après que des
 * installations existent déjà sur le terrain, même raison que DRIVE_SOURCES).
 */
function ensureChunkSheets_(): void {
  const spreadsheetId = indexId();
  if (ensuredChunkSheetsSpreadsheetId === spreadsheetId) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (ensuredChunkSheetsSpreadsheetId !== spreadsheetId) {
      ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE, [
        [CHUNKS_SHEET_NAME, schemaColumns(CHUNKS_SCHEMA)],
        [CHUNK_REVISIONS_SHEET_NAME, schemaColumns(CHUNK_REVISIONS_SCHEMA)]
      ]);
      ensuredChunkSheetsSpreadsheetId = spreadsheetId;
    }
  } finally {
    lock.releaseLock();
  }
}

export function chunksRepo(): SheetRepository<ChunkEntry> {
  ensureChunkSheets_();
  return new SheetRepository<ChunkEntry>(indexId(), CHUNKS_SHEET_NAME, CHUNKS_SCHEMA, () => Ids.next('CHK'));
}

/** Pas d'idGenerator : les IDs CRV sont toujours dérivés (Ids.chunkRevisionId), jamais générés par le repository — voir chunker/index.ts. */
export function chunkRevisionsRepo(): SheetRepository<ChunkRevisionEntry> {
  ensureChunkSheets_();
  return new SheetRepository<ChunkRevisionEntry>(indexId(), CHUNK_REVISIONS_SHEET_NAME, CHUNK_REVISIONS_SCHEMA);
}

export function meetingsRepo(): SheetRepository<MeetingEntry> {
  return new SheetRepository<MeetingEntry>(indexId(), MEETINGS_SHEET_NAME, MEETINGS_SCHEMA, () => Ids.next('MTG'));
}

export function threadsRepo(): SheetRepository<ThreadEntry> {
  return new SheetRepository<ThreadEntry>(indexId(), THREADS_SHEET_NAME, THREADS_SCHEMA, () => Ids.next('THR'));
}

export function emailsRepo(): SheetRepository<EmailEntry> {
  return new SheetRepository<EmailEntry>(indexId(), EMAILS_SHEET_NAME, EMAILS_SCHEMA, () => Ids.next('MSG'));
}

const ensuredPmoSheets = new Set<string>();

/**
 * `DECISIONS` ou `RAID`, chacun créé seulement quand on y accède : lire les
 * décisions ne fait plus apparaître un onglet RAID vide dans
 * MyAssistant_Data (D-022). Même assurance additive que
 * `ensureChunkSheets_` : seul l'onglet absent est créé.
 */
function ensurePmoSheet_(sheetName: string, columns: string[]): void {
  const spreadsheetId = pmoSpreadsheetId();
  const key = `${spreadsheetId}|${sheetName}`;
  if (ensuredPmoSheets.has(key)) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (!ensuredPmoSheets.has(key)) {
      ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE, [[sheetName, columns]]);
      ensuredPmoSheets.add(key);
    }
  } finally {
    lock.releaseLock();
  }
}

/**
 * Écrivain unique : `backlog` (règle d'or #7, D-014). Le repository est
 * exposé ici parce que `rag` (rendu du fichier décisions/RAID du GEM,
 * calcul de la confidentialité effective) et `planner` doivent LIRE ces
 * lignes — les lire depuis le classeur propre de backlog aurait obligé
 * chaque module à connaître un second classeur.
 */
export function decisionsRepo(): SheetRepository<DecisionEntry> {
  ensurePmoSheet_(DECISIONS_SHEET_NAME, schemaColumns(DECISIONS_SCHEMA));
  return new SheetRepository<DecisionEntry>(pmoSpreadsheetId(), DECISIONS_SHEET_NAME, DECISIONS_SCHEMA, () => Ids.next('DEC'));
}

/** Même écrivain unique et mêmes lecteurs que `decisionsRepo`. */
export function raidRepo(): SheetRepository<RaidEntry> {
  ensurePmoSheet_(RAID_SHEET_NAME, schemaColumns(RAID_SCHEMA));
  return new SheetRepository<RaidEntry>(pmoSpreadsheetId(), RAID_SHEET_NAME, RAID_SCHEMA, () => Ids.next('RSK'));
}
