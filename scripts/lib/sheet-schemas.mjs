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
export const RAG_LOGS_TITLE = 'MyAssistant_Rag_Logs';
export const BACKLOG_TITLE = 'MyAssistant_Backlog';
export const PLANNER_TITLE = 'MyAssistant_Planner';

// Voir packages/core/src/log/index.ts (LOG_SHEET_NAME/LOG_HEADERS) — classeur
// propre à rag, n'accueille qu'un onglet, jamais partagé avec les autres
// modules (voir ARCHITECTURE.md §3.8).
export const RAG_LOGS_SHEET_NAME = 'LOGS';
export const RAG_LOGS_HEADERS = ['Timestamp', 'Level', 'Module', 'Message', 'Detail'];

// Arborescence Drive imposée (ARCHITECTURE.md §3.8) — noms en anglais,
// l'interface l'est. Voir packages/rag/src/discovery/index.ts et
// packages/rag/src/sources/index.ts pour l'usage réel de chaque dossier
// (scan/notes/sources curées/markdown/contenu extrait).
export const ROOT_FOLDER_NAME = 'MyAssistant';
export const RAG_MODULE_FOLDER_NAME = 'Rag';
export const BACKLOG_MODULE_FOLDER_NAME = 'Backlog';
export const PLANNER_MODULE_FOLDER_NAME = 'Planner';
export const RAG_DOCUMENTS_FOLDER_NAME = 'Documents to scan';
export const RAG_MEETING_NOTES_FOLDER_NAME = 'Meeting notes';
export const RAG_CURATED_FOLDER_NAME = 'Individual sources';
export const RAG_MARKDOWN_FOLDER_NAME = 'Markdown GEM';
export const RAG_CONTENT_FOLDER_NAME = 'Extracted content';

// (nom d'onglet, en-têtes) — voir packages/core/src/referentiel/types.ts.
// Config curatée à la main, change rarement — classeur MyAssistant_Reference
// (REFERENTIEL_SPREADSHEET_ID). Les registres générés par un scan vivent à
// part, voir INDEX_SHEETS_SPEC ci-dessous (ARCHITECTURE.md §4.3bis).
export const REFERENTIEL_SHEETS_SPEC = [
  ['PROJECTS', ['code', 'label', 'scope', 'projectStatus', 'lead', 'startDate', 'endDate', 'gmailLabelId', 'gmailLabelName']],
  ['THEMES', ['code', 'label']],
  ['SUBTHEMES', ['code', 'label', 'themeCode']],
  ['SOFTWARE', ['code', 'label', 'publisher', 'role', 'migrationStatus']],
  ['PEOPLE', ['code', 'name', 'email', 'department', 'role']],
  ['STATUSES', ['code', 'domain', 'label', 'order']],
  ['DOC_TYPES', ['code', 'label', 'mimeTypes', 'extractor']],
  ['CLASSIFICATION_RULES', ['id', 'pattern', 'field', 'value', 'active']],
  ['CLEANING_RULES', ['type', 'pattern', 'active', 'comment']]
];

// Registres générés par les scans rag/backlog, jamais édités à la main —
// classeur MyAssistant_Index (INDEX_SPREADSHEET_ID), séparé du référentiel
// ci-dessus pour ne pas mélanger config curatée et données qui grossissent
// à chaque exécution (ARCHITECTURE.md §4.3bis).
export const INDEX_SHEETS_SPEC = [
  [
    'DOCUMENTS',
    [
      'id', 'driveId', 'url', 'title', 'mimeType', 'typeCode', 'projectCode', 'themes', 'subThemes', 'software',
      'documentDate', 'author', 'contentHash', 'contentFileId', 'scanDate', 'scanStatus', 'documentStatus', 'replacedBy',
      'confidentiality', 'writable', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  ['MEETINGS', ['id', 'docId', 'series', 'date', 'participants', 'projectCode', 'eventId', 'createdAt', 'updatedAt', 'status']],
  [
    'THREADS',
    [
      'id', 'gmailThreadId', 'subject', 'summary', 'projectCode', 'themes', 'subThemes', 'software', 'participants',
      'startDate', 'lastMessageDate', 'messageCount', 'lastHistoryId', 'contentFileId', 'regime',
      'confidentiality', 'scanStatus', 'scanDate', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  ['EMAILS', ['id', 'threadId', 'gmailMessageId', 'sender', 'date', 'hasAttachments', 'extractionDate', 'createdAt', 'updatedAt', 'status']],
  ['LINKS', ['id', 'sourceId', 'targetId', 'relation', 'createdBy', 'createdAt', 'updatedAt', 'status']]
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
  'id', 'projectCode', 'description', 'owner', 'dueDate', 'statusCode', 'priority',
  'frequency', 'type', 'comments', 'sourceId', 'createdAt', 'updatedAt', 'status'
];

// Voir packages/planner/src/service/schema.ts (SHEET_NAME/RESOURCES_SHEET_NAME)
// et packages/planner/src/service/setup.ts (setupSampleSheet) — même exemple
// que le bouton "Create sample here" de la webapp planner, à garder
// synchrone. Rappel : les en-têtes ci-dessous ne sont qu'UNE orthographe
// reconnue parmi d'autres (FIELD_SYNONYMS, schema.ts) — planner accepte
// aussi bien du français que des variantes anglaises sur un Sheet existant.
export const PLANNER_SHEET_NAME = 'Tasks';
export const PLANNER_RESOURCES_SHEET_NAME = 'Resources';
export const PLANNER_TASKS_HEADERS = ['ID', 'Task', 'Parent', 'Start Date', 'End Date', 'Progress', 'Dependencies', 'Resource', 'Color', 'Notes'];

// [id, task, parent, startOffsetDays, endOffsetDays, progress, dependencies, resource, color, notes] —
// décalages en jours depuis la date de génération, résolus en vraies dates
// par generate-xlsx-templates.mjs (même principe que d() dans setup.ts).
export const PLANNER_SAMPLE_TASKS = [
  ['TSK-000001', 'Phase 1 - Preparation', '', 0, 5, 63, '', '', '', ''],
  ['TSK-000002', 'Project scoping', 'TSK-000001', 0, 2, 100, '', 'Alice', '#4f8cff', ''],
  ['TSK-000003', 'Requirements document', 'TSK-000001', 2, 5, 60, 'TSK-000002', 'Alice', '#4f8cff', ''],
  ['TSK-000004', 'Client sign-off', 'TSK-000001', 5, 5, 0, 'TSK-000003', 'Bob', '#4f8cff', ''],
  ['TSK-000005', 'Phase 2 - Design', '', 5, 9, 0, '', '', '', ''],
  ['TSK-000006', 'UI mockups', 'TSK-000005', 5, 9, 0, 'TSK-000004', 'Chloe', '#f5a623', ''],
  ['TSK-000007', 'Technical architecture', 'TSK-000005', 5, 8, 0, 'TSK-000004', 'David', '#f5a623', ''],
  ['TSK-000008', 'Phase 3 - Build', '', 9, 23, 0, '', '', '', ''],
  ['TSK-000009', 'Development', 'TSK-000008', 9, 19, 0, '', '', '', ''],
  ['TSK-000010', 'Backend implementation', 'TSK-000009', 9, 15, 0, 'TSK-000006,TSK-000007', 'David', '#7ed321', ''],
  ['TSK-000011', 'Frontend implementation', 'TSK-000009', 9, 19, 0, 'TSK-000006,TSK-000007', 'David', '#7ed321', ''],
  ['TSK-000012', 'Testing & QA', 'TSK-000008', 19, 23, 0, 'TSK-000009', 'Bob, Chloe', '#7ed321', ''],
  ['TSK-000013', 'Phase 4 - Launch', '', 23, 23, 0, '', '', '', ''],
  ['TSK-000014', 'Go live', 'TSK-000013', 23, 23, 0, 'TSK-000012', 'Alice', '#d0021b', '']
];

export const PLANNER_RESOURCES_HEADERS = ['Name'];
export const PLANNER_SAMPLE_RESOURCES = [['Alice'], ['Bob'], ['Chloe'], ['David']];
