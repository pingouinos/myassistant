/**
 * Installation "un clic" (Réglages) pour backlog : crée `MyAssistant_Backlog`
 * si `BACKLOG_SPREADSHEET_ID` n'est pas encore configuré, dans le dossier
 * Backlog/ publié par l'installation de rag (retrouvé via le fichier de
 * découverte partagé — voir DriveIndex.discoverSharedConfig,
 * ARCHITECTURE.md §3.8). backlog ne connaît que son propre schéma ACTIONS,
 * jamais celui de rag/planner : c'est cette indépendance, pas un script
 * unique, qui coordonne les trois installations.
 *
 * Si rag n'a pas encore été installé (pas de `backlogFolderId` publié), le
 * classeur est quand même créé — juste à la racine du Drive plutôt que
 * dans Backlog/ — jamais bloquant (même logique que le reste du repo : un
 * champ non résolu dégrade, n'empêche jamais).
 */

import { getConfig, setConfigValue, ensureWorkbook, schemaColumns, DriveIndex } from '@myassistant/core';
import { ACTIONS_SHEET_NAME, ACTIONS_SCHEMA } from '../service';

const BACKLOG_WORKBOOK_TITLE = 'MyAssistant_Backlog';

export interface InstallResult {
  backlogSpreadsheetId: string;
  alreadyConfigured: boolean;
}

export function installBacklog(): InstallResult {
  const config = getConfig();
  const alreadyConfigured = !!config.backlogSpreadsheetId;

  const shared = DriveIndex.discoverSharedConfig();
  const parentFolderId = shared && shared.backlogFolderId ? shared.backlogFolderId : undefined;

  const backlogSpreadsheetId = ensureWorkbook(
    config.backlogSpreadsheetId,
    BACKLOG_WORKBOOK_TITLE,
    [[ACTIONS_SHEET_NAME, schemaColumns(ACTIONS_SCHEMA)]],
    parentFolderId
  );

  if (!alreadyConfigured) {
    setConfigValue('BACKLOG_SPREADSHEET_ID', backlogSpreadsheetId);
  }
  DriveIndex.writeSharedConfig({ backlogSpreadsheetId });

  return { backlogSpreadsheetId, alreadyConfigured };
}
