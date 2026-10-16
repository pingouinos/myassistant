/**
 * Onglets et colonnes des classeurs de `projects` (DECISIONS.md D-030).
 * Miroir de `PROJECTS_CENTRAL_SHEETS_SPEC` / `PROJECT_SHEETS_SPEC` dans
 * scripts/lib/sheet-schemas.mjs (modèles .xlsx) : changer les deux ensemble.
 */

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
export const TASKS_HEADERS = [
  'ID', 'Parent ID', 'Title', 'Description', 'Status', 'Priority', 'Owner', 'Tags',
  'In Planning', 'Start', 'End', 'Due', 'Progress', 'Order',
  'Source', 'Source ID', 'Tasks Account', 'Links',
  'Created At', 'Created By', 'Updated At', 'Updated By', 'Legacy Notes'
];
export const TAGS_SHEET = 'Tags';
export const TAGS_HEADERS = ['ID', 'Name', 'Color', 'Gmail Label ID'];
export const ACTIVITY_SHEET = 'Activity';
export const ACTIVITY_HEADERS = ['ID', 'Task ID', 'At', 'By', 'Kind', 'Field', 'Before', 'After', 'Text'];

export const PROJECT_SHEETS: Array<[string, string[]]> = [
  [TASKS_SHEET, TASKS_HEADERS],
  [MEMBERS_SHEET, MEMBERS_HEADERS],
  [TAGS_SHEET, TAGS_HEADERS],
  [ACTIVITY_SHEET, ACTIVITY_HEADERS]
];

export const PROJECT_WORKBOOK_PREFIX = 'MyAssistant_Project_';
