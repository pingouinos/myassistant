/**
 * Onglets et colonnes des classeurs de `projects` (DECISIONS.md D-030).
 * Miroir de `PROJECTS_CENTRAL_SHEETS_SPEC` / `PROJECT_SHEETS_SPEC` dans
 * scripts/lib/sheet-schemas.mjs (modèles .xlsx) : changer les deux ensemble.
 */

import { schemaColumns } from '@myassistant/core';
import { TASKS_SCHEMA } from './task';
import { ACTIVITY_SCHEMA } from './activity';
import { VERSIONS_HEADERS } from './versions';

/** Classeur central (MyAssistant_Data, DATA_SPREADSHEET_ID). */
export const USERS_SHEET = 'Users';
/** Même forme que l'onglet écrit par l'Administration du backlog : la liste sert aux deux. */
export const USERS_HEADERS = ['Email', 'Name', 'Role', 'Active', 'Updated At', 'Updated By'];
export const REGISTRY_SHEET = 'ProjectRegistry';
export const REGISTRY_HEADERS = ['Code', 'Name', 'Color', 'Status', 'Workbook ID', 'Gmail Label ID', 'Created At', 'Created By'];

/** Classeur d'un projet. */
export const MEMBERS_SHEET = 'Members';
export const MEMBERS_HEADERS = ['Email', 'Role', 'Updated At', 'Updated By'];
export const TASKS_SHEET = 'Tasks';
/** Colonnes : voir TASKS_SCHEMA (model/task.ts). */
export const TASKS_HEADERS = schemaColumns(TASKS_SCHEMA);
export const TAGS_SHEET = 'Tags';
export const TAGS_HEADERS = ['ID', 'Name', 'Color', 'Gmail Label ID'];
export const ACTIVITY_SHEET = 'Activity';
/** Colonnes : voir ACTIVITY_SCHEMA (model/activity.ts). */
export const ACTIVITY_HEADERS = schemaColumns(ACTIVITY_SCHEMA);

/** Versions figées du planning : voir model/versions.ts. */
export const VERSIONS_SHEET = 'Versions';
export { VERSIONS_HEADERS };

/** Réglages du projet, une ligne par clé (jours travaillés : `workingDays`, D-032). */
export const SETTINGS_SHEET = 'Settings';
export const SETTINGS_HEADERS = ['Key', 'Value'];

/** Champs personnalisés du projet, un par ligne dans l'ordre d'affichage (model/fields.ts). */
export const FIELDS_SHEET = 'Fields';
export const FIELDS_HEADERS = ['ID', 'Name', 'Type', 'Options', 'On Card'];

/**
 * Ce qui a été poussé vers Zoho Projects (model/zoho-sync.ts, D-038). Créé au
 * premier envoi, hors de PROJECT_SHEETS : un projet non lié n'a pas l'onglet.
 */
export const ZOHO_SYNC_SHEET = 'ZohoSync';

export const PROJECT_SHEETS: Array<[string, string[]]> = [
  [TASKS_SHEET, TASKS_HEADERS],
  [MEMBERS_SHEET, MEMBERS_HEADERS],
  [TAGS_SHEET, TAGS_HEADERS],
  [ACTIVITY_SHEET, ACTIVITY_HEADERS],
  [VERSIONS_SHEET, VERSIONS_HEADERS],
  [SETTINGS_SHEET, SETTINGS_HEADERS],
  [FIELDS_SHEET, FIELDS_HEADERS]
];

export const PROJECT_WORKBOOK_PREFIX = 'MyAssistant_Project_';
/** Nom du classeur central quand l'installation le crée (même nom que le modèle .xlsx). */
export const CENTRAL_WORKBOOK_NAME = 'MyAssistant_Projects_Central';
