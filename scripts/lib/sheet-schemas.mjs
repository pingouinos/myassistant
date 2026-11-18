/**
 * Source unique des onglets et en-têtes des classeurs de `projects`,
 * consommée par `generate-xlsx-templates.mjs` (modèles .xlsx hors ligne) et
 * `generate-demo-data.mjs`. En cas de changement du modèle de données,
 * mettre à jour ICI et régénérer (voir `npm run templates`).
 */

// Voir packages/projects/src/model/schema.ts (D-030) — miroir vérifié par
// packages/projects/src/model/schema.test.ts. Le classeur central
// (MyAssistant_Data) reçoit Users et ProjectRegistry ; chaque projet a son
// classeur. L'onglet caché `_Meta` (version du modèle) n'est pas dans le
// modèle : l'app l'ajoute à la première ouverture par un éditeur.
export const PROJECTS_CENTRAL_TITLE = 'MyAssistant_Projects_Central';
export const PROJECT_TITLE = 'MyAssistant_Project';
export const PROJECTS_CENTRAL_SHEETS_SPEC = [
  ['Users', ['Email', 'Name', 'Role', 'Active', 'Updated At', 'Updated By']],
  ['ProjectRegistry', ['Code', 'Name', 'Color', 'Status', 'Workbook ID', 'Gmail Label ID', 'Created At', 'Created By']]
];
export const PROJECT_SHEETS_SPEC = [
  ['Tasks', [
    'id', 'parentId', 'title', 'description', 'state', 'priority', 'owner', 'ownerPeople', 'tags', 'inPlanning', 'start', 'end', 'due',
    'progress', 'order', 'dependencies', 'milestone', 'locked', 'type', 'frequency', 'recurrence', 'source', 'sourceId', 'sourceUrl', 'tasksAccount', 'links',
    'customFields', 'template', 'activeFields', 'watchers', 'effort', 'assignments', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt', 'status'
  ]],
  ['Members', ['Email', 'Role', 'Updated At', 'Updated By']],
  ['Tags', ['ID', 'Name', 'Color', 'Gmail Label ID']],
  ['Activity', ['id', 'taskId', 'at', 'by', 'kind', 'field', 'before', 'after', 'text', 'createdAt', 'updatedAt', 'status']],
  ['Versions', ['versionId', 'versionName', 'parentId', 'frozenAt', 'frozenBy', 'note', 'taskId', 'taskTitle', 'taskParent', 'start', 'end', 'progress', 'milestone', 'dependencies', 'order']],
  ['Settings', ['Key', 'Value']],
  ['Fields', ['ID', 'Name', 'Type', 'Options', 'On Card']]
];
