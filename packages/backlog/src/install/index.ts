/**
 * Installation "un clic" (Réglages) pour backlog — DECISIONS.md D-020 :
 * crée `MyAssistant_Data`, le classeur unique de pilotage, et y RECOPIE
 * les onglets que backlog lisait jusque-là dans trois classeurs
 * (MyAssistant_Reference, MyAssistant_Index, MyAssistant_Backlog).
 *
 * Jamais destructif, dans les deux sens :
 *   - un onglet de Data qui contient déjà des lignes n'est jamais écrasé
 *     (relancer l'installation est sans risque) ;
 *   - les anciens classeurs ne sont jamais modifiés : vider
 *     `DATA_SPREADSHEET_ID` dans les Réglages ramène backlog exactement
 *     à l'ancien fonctionnement.
 *
 * Ne dépend plus de rag ni de myassistant-config.json : le classeur est
 * créé à côté de l'ancien MyAssistant_Backlog s'il existe, sinon à la
 * racine du Drive.
 */

import {
  getConfig, setConfigValue, ensureWorkbook, copySheetIfEmpty, describeSheets, schemaColumns, SheetCheck,
  Referentiel, DriveIndex,
  PROJECTS_SHEET_NAME, PROJECTS_SCHEMA, PEOPLE_SHEET_NAME, PEOPLE_SCHEMA,
  STATUSES_SHEET_NAME, STATUSES_SCHEMA, LABELS_SHEET_NAME, LABELS_SCHEMA,
  DECISIONS_SHEET_NAME, DECISIONS_SCHEMA, RAID_SHEET_NAME, RAID_SCHEMA,
  linksSheetName, LINKS_SCHEMA, LEGACY_LINKS_SHEET_NAME, entityLabelsSheetName, ENTITY_LABELS_SCHEMA,
  LOG_SHEET_NAME, LOG_HEADERS
} from '@myassistant/core';
import { ACTIONS_SHEET_NAME, ACTIONS_SCHEMA } from '../service';

export const DATA_WORKBOOK_TITLE = 'MyAssistant_Data';

type Origin = 'referentiel' | 'index' | 'backlog' | 'none';

/**
 * Le contrat de MyAssistant_Data pour backlog : chaque onglet, ses
 * en-têtes, et l'ancien classeur d'où l'installation le recopie. C'est la
 * seule liste à tenir à jour — installation et vérification la lisent
 * toutes deux.
 *
 * Seuls les onglets `required` sont créés d'office (projets, actions,
 * décisions, RAID). Les autres n'apparaissent que s'il y a quelque chose à
 * y mettre : recopiés d'un ancien classeur qui en contient, ou créés à la
 * première écriture (liens, labels d'entités, LOGS). Leur absence est
 * normale et lue comme une table vide.
 */
export const DATA_SHEETS: Array<{ name: string; columns: string[]; origin: Origin; required: boolean }> = [
  { name: PROJECTS_SHEET_NAME, columns: schemaColumns(PROJECTS_SCHEMA), origin: 'referentiel', required: true },
  { name: ACTIONS_SHEET_NAME, columns: schemaColumns(ACTIONS_SCHEMA), origin: 'backlog', required: true },
  { name: DECISIONS_SHEET_NAME, columns: schemaColumns(DECISIONS_SCHEMA), origin: 'index', required: true },
  { name: RAID_SHEET_NAME, columns: schemaColumns(RAID_SCHEMA), origin: 'index', required: true },
  { name: PEOPLE_SHEET_NAME, columns: schemaColumns(PEOPLE_SCHEMA), origin: 'referentiel', required: false },
  { name: STATUSES_SHEET_NAME, columns: schemaColumns(STATUSES_SCHEMA), origin: 'referentiel', required: false },
  { name: LABELS_SHEET_NAME, columns: schemaColumns(LABELS_SCHEMA), origin: 'referentiel', required: false },
  { name: linksSheetName('backlog'), columns: schemaColumns(LINKS_SCHEMA), origin: 'index', required: false },
  { name: entityLabelsSheetName('backlog'), columns: schemaColumns(ENTITY_LABELS_SCHEMA), origin: 'index', required: false },
  { name: LOG_SHEET_NAME, columns: LOG_HEADERS, origin: 'none', required: false }
];

export interface InstallResult {
  dataSpreadsheetId: string;
  alreadyConfigured: boolean;
  /** Onglets recopiés depuis les anciens classeurs lors de cet appel. */
  copied: string[];
}

function originId_(origin: Origin): string {
  const config = getConfig();
  if (origin === 'referentiel') return config.referentielSpreadsheetId;
  if (origin === 'index') return config.indexSpreadsheetId;
  if (origin === 'backlog') return config.backlogSpreadsheetId;
  return '';
}

/** Dossier de l'ancien MyAssistant_Backlog, pour y poser Data à côté — best-effort, jamais bloquant. */
function parentFolderOf_(fileId: string): string | undefined {
  if (!fileId) return undefined;
  try {
    return DriveIndex.parentFolderId(fileId) || undefined;
  } catch (e) {
    return undefined;
  }
}

export function installBacklog(): InstallResult {
  const config = getConfig();
  const alreadyConfigured = !!config.dataSpreadsheetId;

  const dataSpreadsheetId = ensureWorkbook(
    config.dataSpreadsheetId,
    DATA_WORKBOOK_TITLE,
    DATA_SHEETS.filter(sheet => sheet.required).map((sheet): [string, string[]] => [sheet.name, sheet.columns]),
    alreadyConfigured ? undefined : parentFolderOf_(config.backlogSpreadsheetId)
  );

  const copied: string[] = [];
  DATA_SHEETS.forEach(sheet => {
    const sourceId = originId_(sheet.origin);
    if (sourceId && sourceId !== dataSpreadsheetId && copySheetIfEmpty(sourceId, dataSpreadsheetId, sheet.name)) {
      copied.push(sheet.name);
    }
  });
  // Arêtes écrites avant le partitionnement (D-015) : toujours lues en
  // dernier par LinkGraph, donc recopiées aussi pour ne perdre aucun lien.
  if (config.indexSpreadsheetId && copySheetIfEmpty(config.indexSpreadsheetId, dataSpreadsheetId, LEGACY_LINKS_SHEET_NAME)) {
    copied.push(LEGACY_LINKS_SHEET_NAME);
  }

  if (!alreadyConfigured) setConfigValue('DATA_SPREADSHEET_ID', dataSpreadsheetId);
  // Le cache des tables de référence n'est pas indexé par classeur : sans
  // ça, backlog relirait jusqu'à 6 h les projets de l'ancien référentiel.
  Referentiel.invalidateCache();

  return { dataSpreadsheetId, alreadyConfigured, copied };
}

export interface SetupReport {
  dataSpreadsheetId: string;
  sheets: SheetCheck[];
  /** Fonctions alimentées par les scans de rag : actives seulement si un Index est configuré (D-020). */
  indexFeatures: boolean;
}

/** « Vérifier l'installation » : ce qui est présent, manquant ou incomplet — sans rien modifier. */
export function checkBacklogSetup(): SetupReport {
  const config = getConfig();
  const indexFeatures = !!config.indexSpreadsheetId;
  if (!config.dataSpreadsheetId) {
    return { dataSpreadsheetId: '', sheets: [], indexFeatures };
  }
  const optional = new Set(DATA_SHEETS.filter(sheet => !sheet.required).map(sheet => sheet.name));
  const sheets = describeSheets(
    config.dataSpreadsheetId,
    DATA_SHEETS.map((sheet): [string, string[]] => [sheet.name, sheet.columns])
  ).filter(check => !(check.status === 'missing' && optional.has(check.sheet)));
  return { dataSpreadsheetId: config.dataSpreadsheetId, sheets, indexFeatures };
}
