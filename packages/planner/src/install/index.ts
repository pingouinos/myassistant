/**
 * Installation "un clic" pour planner : crée `MyAssistant_Planner` (Tasks +
 * Resources, même jeu d'exemple que "Create sample here", voir
 * service/setup.ts) dans le dossier Planner/ publié par l'installation de
 * rag, si aucun classeur actif n'est encore configuré
 * (`PLANNER_SPREADSHEET_ID`). Diffère de `setupSampleSheet` : celui-ci
 * suppose un classeur déjà actif et se contente de le peupler, celui-ci
 * crée le CLASSEUR lui-même — d'où l'appel à `setupSampleSheet` en
 * interne plutôt qu'une troisième copie du jeu d'exemple.
 *
 * Ne crée qu'un onglet Tasks (en-têtes) via `ensureWorkbook` — Resources
 * est volontairement laissé à `setupSampleSheet`, qui ne repeuple que les
 * onglets absents (voir sa propre logique) ; le pré-créer ici l'aurait
 * laissé sans les 4 ressources d'exemple.
 */

import { setConfigValue, ensureWorkbook, DriveIndex } from '@myassistant/core';
import { SHEET_NAME } from '../service/schema';
import { setupSampleSheet } from '../service/setup';
import { getActiveProjectInfo } from '../service/config';

const PLANNER_WORKBOOK_TITLE = 'MyAssistant_Planner';
const TASKS_HEADERS = ['ID', 'Task', 'Parent', 'Start Date', 'End Date', 'Progress', 'Dependencies', 'Resource', 'Color', 'Notes', 'Locked'];

export interface InstallResult {
  plannerSpreadsheetId: string;
  alreadyConfigured: boolean;
}

export function installPlanner(): InstallResult {
  // `getConfig().plannerSpreadsheetId` seul ne suffit pas : la ScriptProperty
  // peut rester renseignée alors que le classeur visé a été supprimé/est
  // devenu inaccessible (ID mort). getActiveProjectInfo() est déjà le point
  // qui vérifie l'accès réel (voir l'écran de connexion) — on s'appuie
  // dessus pour ne traiter comme "déjà configuré" qu'un classeur réellement
  // joignable, sinon on repart sur une installation neuve plutôt que de
  // planter sur SpreadsheetApp.openById(id-mort) dans ensureWorkbook.
  const info = getActiveProjectInfo();
  const alreadyConfigured = info.configured;

  const shared = DriveIndex.discoverSharedConfig();
  const parentFolderId = shared && shared.plannerFolderId ? shared.plannerFolderId : undefined;

  const plannerSpreadsheetId = ensureWorkbook(alreadyConfigured ? (info.id as string) : '', PLANNER_WORKBOOK_TITLE, [[SHEET_NAME, TASKS_HEADERS]], parentFolderId);

  if (!alreadyConfigured) {
    setConfigValue('PLANNER_SPREADSHEET_ID', plannerSpreadsheetId);
    setupSampleSheet(true);
  }
  DriveIndex.writeSharedConfig({ plannerSpreadsheetId });

  return { plannerSpreadsheetId, alreadyConfigured };
}
