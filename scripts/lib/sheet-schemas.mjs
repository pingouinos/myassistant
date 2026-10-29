/**
 * Source unique des en-têtes de colonnes/onglets — consommée à la fois par
 * `seed-referentiel.mjs` (création via l'API Sheets) et
 * `generate-xlsx-templates.mjs` (classeurs .xlsx hors-ligne, sans OAuth,
 * pour import manuel dans Drive). Les noms de colonnes DOIVENT correspondre
 * exactement à `column` dans packages/core/src/referentiel/types.ts,
 * packages/backlog/src/service/index.ts (`ACTIONS_SCHEMA`) et
 * packages/planner/src/service/schema.ts — en cas de changement du modèle
 * de données, mettre à jour ICI et régénérer (voir `npm run templates`).
 */

export const REFERENTIEL_TITLE = 'MyAssistant_Reference';
export const INDEX_TITLE = 'MyAssistant_Index';
export const BACKLOG_TITLE = 'MyAssistant_Backlog';
export const PLANNER_TITLE = 'MyAssistant_Planner';

// Garder synchronisé avec PROJECT_STATUS_VALUES dans
// packages/core/src/referentiel/types.ts (les scripts Node ne peuvent pas
// importer directement le TypeScript destiné à Apps Script).
export const PROJECT_STATUS_VALUES = ['in_progress', 'paused', 'completed', 'cancelled'];

// (nom d'onglet, en-têtes) — voir packages/core/src/referentiel/types.ts.
// Config curatée à la main, change rarement — classeur MyAssistant_Reference
// (REFERENTIEL_SPREADSHEET_ID). Les registres générés par un scan vivent à
// part, voir INDEX_SHEETS_SPEC ci-dessous (ARCHITECTURE.md §4.3bis).
export const REFERENTIEL_SHEETS_SPEC = [
  ['PROJECTS', ['code', 'label', 'scope', 'projectStatus', 'startDate', 'endDate', 'gmailLabelId', 'gmailLabelName', 'spreadsheetId', 'parentCode', 'milestonesSpreadsheetId']],
  ['LABELS', ['code', 'label', 'gmailLabelId']],
  ['SOFTWARE', ['code', 'label', 'publisher', 'role', 'migrationStatus']],
  ['PEOPLE', ['code', 'name', 'email', 'department', 'role']],
  ['STATUSES', ['code', 'domain', 'label', 'order']],
  ['DOC_TYPES', ['code', 'label', 'mimeTypes', 'extractor']],
  ['CLASSIFICATION_RULES', ['id', 'pattern', 'field', 'value', 'active']],
  ['CLEANING_RULES', ['type', 'pattern', 'active', 'comment']]
];

// Vues logiques `LINKS` et `ENTITY_LABELS`, physiquement partitionnées par
// module écrivain (DECISIONS.md D-015) : une feuille par projet Apps
// Script, donc un LockService suffisant par feuille. Les façades du core
// (LinkGraph, EntityLabels) en lisent l'union — voir
// packages/core/src/data/index.ts (partitionSheetName/mergePartitionRows).
// Miroir de linksPartitionSheets()/entityLabelsPartitionSheets().
const MODULE_WRITERS = ['RAG', 'BACKLOG', 'PLANNER'];

const LINKS_HEADERS = ['id', 'sourceId', 'targetId', 'relation', 'createdBy', 'createdAt', 'updatedAt', 'status'];

const ENTITY_LABELS_HEADERS = [
  'id', 'entityId', 'labelCode', 'origin', 'disposition', 'propagation', 'ruleIds', 'confidence',
  'validationStatus', 'evidenceRevisionIds', 'validatedBy', 'validatedAt', 'createdAt', 'updatedAt', 'status'
];

export const LINKS_PARTITIONS = MODULE_WRITERS.map(writer => [`LINKS_${writer}`, LINKS_HEADERS]);

export const ENTITY_LABELS_PARTITIONS = MODULE_WRITERS.map(writer => [`ENTITY_LABELS_${writer}`, ENTITY_LABELS_HEADERS]);

// Registres générés par les scans rag/backlog, jamais édités à la main —
// classeur MyAssistant_Index (INDEX_SPREADSHEET_ID), séparé du référentiel
// ci-dessus pour ne pas mélanger config curatée et données qui grossissent
// à chaque exécution (ARCHITECTURE.md §4.3bis).
export const INDEX_SHEETS_SPEC = [
  [
    'DRIVE_SOURCES',
    ['id', 'driveId', 'shortcutId', 'itemType', 'kind', 'displayName', 'projectCodes', 'labelCodes', 'createdAt', 'updatedAt', 'status']
  ],
  [
    'DOCUMENTS',
    [
      'id', 'driveId', 'url', 'title', 'mimeType', 'typeCode', 'projectCode', 'labels', 'software',
      'documentDate', 'author', 'contentHash', 'contentFileId', 'extractorVersion', 'chunkerVersion', 'contentFormatVersion',
      'scanDate', 'scanStatus', 'documentStatus', 'replacedBy', 'confidentiality', 'writable', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  [
    'CHUNKS',
    [
      'id', 'sourceId', 'stableKey', 'ordinal', 'anchor', 'currentRevisionId', 'contentFileId', 'contentKey', 'contentHash',
      'classificationRulesHash', 'summary', 'synthese', 'injectionLevelOverride', 'tokensIntegral', 'tokensSynthese',
      'chunkStatus', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  [
    'CHUNK_REVISIONS',
    ['id', 'chunkId', 'sourceId', 'contentHash', 'contentFileId', 'contentKey', 'anchor', 'createdAt', 'updatedAt', 'status']
  ],
  ['MEETINGS', ['id', 'docId', 'series', 'date', 'participants', 'projectCode', 'eventId', 'createdAt', 'updatedAt', 'status']],
  [
    'THREADS',
    [
      'id', 'gmailThreadId', 'subject', 'summary', 'projectCode', 'labels', 'software', 'participants',
      'startDate', 'lastMessageDate', 'messageCount', 'lastHistoryId', 'contentFileId', 'regime',
      'confidentiality', 'scanStatus', 'scanDate', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  ['EMAILS', ['id', 'threadId', 'gmailMessageId', 'sender', 'date', 'hasAttachments', 'extractionDate', 'createdAt', 'updatedAt', 'status']],
  [
    'DECISIONS',
    [
      'id', 'objet', 'decision', 'alternativesEcartees', 'motif', 'statut', 'dateDecision', 'dateEffet',
      'dateRevue', 'decideurs', 'projetPrincipal', 'projetLabelId', 'confidentiality', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  [
    'RAID',
    [
      'id', 'type', 'libelle', 'probabilite', 'impact', 'mitigation', 'proprietaire', 'statut',
      'dateRevue', 'confidentiality', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  ...LINKS_PARTITIONS,
  ...ENTITY_LABELS_PARTITIONS
];


// Jeu initial de logiciels connus (§8 étape 5 d'ARCHITECTURE.md) — à ajuster
// à la main une fois le classeur créé (rôles/statuts de migration réels).
export const SEED_SOFTWARE = [
  ['WINDCHILL', 'Windchill', 'PTC', 'target', 'in_progress'],
  ['CATIA_V5R33', 'CATIA V5 R33', 'Dassault Systèmes', 'peripheral', 'stable'],
  ['VPM', 'VPM', 'Dassault Systèmes', 'peripheral', 'stable'],
  ['CIRCE', 'CIRCE', '', 'source', 'to_replace'],
  ['CAPITAL', 'Siemens Capital', 'Siemens', 'target', 'in_progress']
];

// Voir packages/backlog/src/service/index.ts (ACTIONS_SCHEMA) — pas de
// jeu de données initial : un classeur ACTIONS neuf n'a pas de contenu à
// pré-remplir (contrairement à SOFTWARE/planner ci-dessous).
export const ACTIONS_SHEET_NAME = 'ACTIONS';
export const ACTIONS_HEADERS = [
  'id', 'projectCode', 'projectLabelId', 'labels', 'labelIds', 'description', 'owner', 'ownerPeople', 'dueDate', 'statusCode', 'priority',
  'frequency', 'type', 'comments', 'file', 'planningTaskRef', 'planningTask', 'sourceId', 'sourceUrl', 'source', 'tasksAccount', 'createdAt', 'updatedAt', 'status'
];

// Voir packages/planner/src/service/schema.ts (SHEET_NAME/RESOURCES_SHEET_NAME)
// et packages/planner/src/service/setup.ts (setupSampleSheet) — même exemple
// que le bouton "Create sample here" de la webapp planner, à garder
// synchrone. Rappel : les en-têtes ci-dessous ne sont qu'UNE orthographe
// reconnue parmi d'autres (FIELD_SYNONYMS, schema.ts) — planner accepte
// aussi bien du français que des variantes anglaises sur un Sheet existant.
export const PLANNER_SHEET_NAME = 'Tasks';
export const PLANNER_RESOURCES_SHEET_NAME = 'Resources';
export const PLANNER_TASKS_HEADERS = ['ID', 'Task', 'Parent', 'Start Date', 'End Date', 'Progress', 'Dependencies', 'Resource', 'Tags', 'Color', 'Notes', 'Locked'];

// [id, task, parent, startOffsetDays, endOffsetDays, progress, dependencies, resource, tags, color, notes, locked] —
// décalages en jours depuis la date de génération, résolus en vraies dates
// par generate-xlsx-templates.mjs (même principe que d() dans setup.ts).
export const PLANNER_SAMPLE_TASKS = [
  ['TSK-000001', 'Phase 1 - Preparation', '', 0, 5, 63, '', '', '', '', '', false],
  ['TSK-000002', 'Project scoping', 'TSK-000001', 0, 2, 100, '', 'Alice', 'scoping', '#4f8cff', '', false],
  ['TSK-000003', 'Requirements document', 'TSK-000001', 2, 5, 60, 'TSK-000002', 'Alice', 'docs', '#4f8cff', '', false],
  ['TSK-000004', 'Client sign-off', 'TSK-000001', 5, 5, 0, 'TSK-000003', 'Bob', 'sign-off', '#4f8cff', '', false],
  ['TSK-000005', 'Phase 2 - Design', '', 5, 9, 0, '', '', '', '', '', false],
  ['TSK-000006', 'UI mockups', 'TSK-000005', 5, 9, 0, 'TSK-000004', 'Chloe', 'design', '#f5a623', '', false],
  ['TSK-000007', 'Technical architecture', 'TSK-000005', 5, 8, 0, 'TSK-000004', 'David', 'design,architecture', '#f5a623', '', false],
  ['TSK-000008', 'Phase 3 - Build', '', 9, 23, 0, '', '', '', '', '', false],
  ['TSK-000009', 'Development', 'TSK-000008', 9, 19, 0, '', '', '', '', '', false],
  ['TSK-000010', 'Backend implementation', 'TSK-000009', 9, 15, 0, 'TSK-000006,TSK-000007', 'David', 'backend,dev', '#7ed321', '', false],
  ['TSK-000011', 'Frontend implementation', 'TSK-000009', 9, 19, 0, 'TSK-000006,TSK-000007', 'David', 'frontend,dev', '#7ed321', '', false],
  ['TSK-000012', 'Testing & QA', 'TSK-000008', 19, 23, 0, 'TSK-000009', 'Bob, Chloe', 'qa,testing', '#7ed321', '', false],
  ['TSK-000013', 'Phase 4 - Launch', '', 23, 23, 0, '', '', '', '', '', false],
  ['TSK-000014', 'Go live', 'TSK-000013', 23, 23, 0, 'TSK-000012', 'Alice', 'launch', '#d0021b', '', false]
];

export const PLANNER_RESOURCES_HEADERS = ['Name'];
export const PLANNER_SAMPLE_RESOURCES = [['Alice'], ['Bob'], ['Chloe'], ['David']];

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
    'customFields', 'template', 'activeFields', 'createdBy', 'updatedBy', 'createdAt', 'updatedAt', 'status'
  ]],
  ['Members', ['Email', 'Role', 'Updated At', 'Updated By']],
  ['Tags', ['ID', 'Name', 'Color', 'Gmail Label ID']],
  ['Activity', ['id', 'taskId', 'at', 'by', 'kind', 'field', 'before', 'after', 'text', 'createdAt', 'updatedAt', 'status']],
  ['Versions', ['versionId', 'versionName', 'parentId', 'frozenAt', 'frozenBy', 'note', 'taskId', 'taskTitle', 'taskParent', 'start', 'end', 'progress', 'milestone', 'dependencies', 'order']],
  ['Settings', ['Key', 'Value']],
  ['Fields', ['ID', 'Name', 'Type', 'Options', 'On Card']]
];
