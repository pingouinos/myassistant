/**
 * Installation "un clic" (Réglages) pour backlog — DECISIONS.md D-020,
 * D-022 : crée `MyAssistant_Data`, le seul classeur que backlog lit, avec
 * ses trois onglets PROJECTS, ACTIONS et DECISIONS.
 *
 * backlog est autonome (D-022) : rien n'est lu ni recopié depuis les
 * classeurs des autres modules, ni d'aucun autre classeur : changer de
 * backlog = changer l'ID de MyAssistant_Data dans les Réglages.
 *
 * Jamais destructif : dans un classeur déjà configuré, seuls les onglets
 * manquants sont créés ; rien n'est jamais vidé.
 */

import {
  getConfig, setConfigValue, ensureWorkbook, describeSheets, schemaColumns, SheetCheck, ExpectedColumn,
  Referentiel, PROJECTS_SHEET_NAME, PROJECTS_SCHEMA, DECISIONS_SHEET_NAME, DECISIONS_SCHEMA
} from '@myassistant/core';
import { ACTIONS_SHEET_NAME, ACTIONS_SCHEMA } from '../service';

export const DATA_WORKBOOK_TITLE = 'MyAssistant_Data';

/**
 * Le contrat de MyAssistant_Data : chaque onglet et ses en-têtes. C'est la
 * seule liste à tenir à jour — installation et vérification la lisent
 * toutes deux. Un onglet qui n'y figure pas (STATUSES, LOGS...) est
 * facultatif : absent, il se lit comme une table vide.
 */
export const DATA_SHEETS: Array<[string, string[]]> = [
  [PROJECTS_SHEET_NAME, schemaColumns(PROJECTS_SCHEMA)],
  [ACTIONS_SHEET_NAME, schemaColumns(ACTIONS_SCHEMA)],
  [DECISIONS_SHEET_NAME, schemaColumns(DECISIONS_SCHEMA)]
];

/** Même contrat avec alias et autoCreate : « Vérifier » accepte les en-têtes saisis à la main que SheetRepository sait lire. */
const DATA_SHEETS_CHECK: Array<[string, ExpectedColumn[]]> = [
  [PROJECTS_SHEET_NAME, Object.values(PROJECTS_SCHEMA)],
  [ACTIONS_SHEET_NAME, Object.values(ACTIONS_SCHEMA)],
  [DECISIONS_SHEET_NAME, Object.values(DECISIONS_SCHEMA)]
];

export interface InstallResult {
  dataSpreadsheetId: string;
  alreadyConfigured: boolean;
}

export function installBacklog(): InstallResult {
  const config = getConfig();
  const alreadyConfigured = !!config.dataSpreadsheetId;
  const dataSpreadsheetId = ensureWorkbook(config.dataSpreadsheetId, DATA_WORKBOOK_TITLE, DATA_SHEETS);
  if (!alreadyConfigured) setConfigValue('DATA_SPREADSHEET_ID', dataSpreadsheetId);
  // Le cache des tables de référence n'est pas indexé par classeur : sans
  // ça, backlog relirait jusqu'à 6 h les projets d'un ancien classeur.
  Referentiel.invalidateCache();
  return { dataSpreadsheetId, alreadyConfigured };
}

export interface SetupReport {
  dataSpreadsheetId: string;
  sheets: SheetCheck[];
}

/** « Vérifier l'installation » : ce qui est présent, manquant ou incomplet — sans rien modifier. */
export function checkBacklogSetup(): SetupReport {
  const dataSpreadsheetId = getConfig().dataSpreadsheetId;
  if (!dataSpreadsheetId) return { dataSpreadsheetId: '', sheets: [] };
  return { dataSpreadsheetId, sheets: describeSheets(dataSpreadsheetId, DATA_SHEETS_CHECK) };
}
