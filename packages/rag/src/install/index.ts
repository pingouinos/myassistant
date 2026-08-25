/**
 * Installation "un clic" (Réglages > Installation) : crée l'arborescence de
 * dossiers Drive et les classeurs partagés (référentiel + index, §4.3/§4.3bis)
 * quand ils manquent — jamais destructif, un champ déjà configuré n'est
 * jamais recréé ni déplacé. Contrairement à l'ancienne version de ce
 * bootstrap, enregistre directement les IDs créés dans les ScriptProperties
 * de ce projet (`setConfigValues`) : un clic suffit, pas besoin de vérifier
 * puis cliquer "Enregistrer" séparément.
 *
 * Publie ensuite les classeurs partagés ET les dossiers Backlog/Planner
 * dans myassistant-config.json (`DriveIndex.writeSharedConfig`, désormais
 * fusionné plutôt qu'écrasé) — c'est ce fichier, pas ce module, qui
 * coordonne les trois installations indépendantes : `backlog`/`planner`
 * lisent l'ID du dossier qui leur est propre pour y créer leur propre
 * classeur (voir leurs `src/install/` respectifs), sans jamais que `rag`
 * ait besoin de connaître leur schéma, ni inversement (ARCHITECTURE.md §3.8).
 *
 * Arborescence Drive imposée (demande explicite de l'utilisateur) :
 *
 *   MyAssistant/
 *     ├── MyAssistant_Reference, MyAssistant_Index
 *     ├── Rag/       MyAssistant_Rag_Logs, Documents to scan, Meeting notes, Individual sources, Markdown GEM, Extracted content
 *     ├── Backlog/   (backlog y crée MyAssistant_Backlog lui-même)
 *     └── Planner/   (planner y crée MyAssistant_Planner lui-même)
 */

import {
  getConfig, setConfigValues, ensureWorkbook, ensureColumnListValidation, schemaColumns, DriveIndex,
  REFERENTIEL_WORKBOOK_TITLE, INDEX_WORKBOOK_TITLE, REFERENTIEL_SHEET_SCHEMAS, INDEX_SHEET_SCHEMAS,
  linksPartitionSheets, entityLabelsPartitionSheets, LOG_SHEET_NAME, LOG_HEADERS,
  PROJECTS_SHEET_NAME, PROJECT_STATUS_VALUES
} from '@myassistant/core';

export interface InstallResult {
  referentielSpreadsheetId: string;
  indexSpreadsheetId: string;
  ragSpreadsheetId: string;
  scanFolderIds: string[];
  meetingNotesFolderId: string;
  curatedFolderId: string;
  markdownFolderId: string;
  contentFolderId: string;
}

const RAG_WORKBOOK_TITLE = 'MyAssistant_Rag_Logs';
const ROOT_FOLDER_NAME = 'MyAssistant';
const RAG_MODULE_FOLDER_NAME = 'Rag';
const BACKLOG_MODULE_FOLDER_NAME = 'Backlog';
const PLANNER_MODULE_FOLDER_NAME = 'Planner';
const DOCUMENTS_FOLDER_NAME = 'Documents to scan';
const MEETING_NOTES_FOLDER_NAME = 'Meeting notes';
const CURATED_FOLDER_NAME = 'Individual sources';
const MARKDOWN_FOLDER_NAME = 'Markdown GEM';
const CONTENT_FOLDER_NAME = 'Extracted content';

function toColumnSheets_(schemas: Array<[string, Record<string, { column: string }>]>): Array<[string, string[]]> {
  return schemas.map(([name, schema]): [string, string[]] => [name, schemaColumns(schema)]);
}

export function installMyAssistant(): InstallResult {
  const config = getConfig();
  const rootFolderId = DriveIndex.ensureFolder(ROOT_FOLDER_NAME);

  const referentielSpreadsheetId = ensureWorkbook(config.referentielSpreadsheetId, REFERENTIEL_WORKBOOK_TITLE, toColumnSheets_(REFERENTIEL_SHEET_SCHEMAS), rootFolderId);
  ensureColumnListValidation(
    referentielSpreadsheetId,
    PROJECTS_SHEET_NAME,
    'projectStatus',
    PROJECT_STATUS_VALUES,
    'Valeurs autorisées : in_progress, paused, completed, cancelled.'
  );
  const indexSpreadsheetId = ensureWorkbook(
    config.indexSpreadsheetId,
    INDEX_WORKBOOK_TITLE,
    // rag crée le classeur partagé (§3.8), donc il y pose les six
    // partitions d'un coup — backlog et planner n'ont jamais à créer une
    // feuille chez le voisin, et `ENTITY_LABELS_RAG` déjà présent est
    // conservé tel quel par ensureWorkbook.
    toColumnSheets_([...INDEX_SHEET_SCHEMAS, ...linksPartitionSheets(), ...entityLabelsPartitionSheets()]),
    rootFolderId
  );

  const ragFolderId = DriveIndex.ensureFolder(RAG_MODULE_FOLDER_NAME, rootFolderId);
  const backlogFolderId = DriveIndex.ensureFolder(BACKLOG_MODULE_FOLDER_NAME, rootFolderId);
  const plannerFolderId = DriveIndex.ensureFolder(PLANNER_MODULE_FOLDER_NAME, rootFolderId);

  // Classeur propre à rag (jamais partagé, jamais publié dans
  // myassistant-config.json) — sert uniquement à isoler l'onglet LOGS
  // (voir core/log) hors du référentiel/index quand RAG_SPREADSHEET_ID
  // n'est pas configuré, Logger_.flush écrit directement dans le
  // référentiel (repli déjà en place, voir operationalSpreadsheetId dans
  // main.ts) — un onglet de logs qui grossit à chaque scan planifié.
  const ragSpreadsheetId = ensureWorkbook(config.ragSpreadsheetId, RAG_WORKBOOK_TITLE, [[LOG_SHEET_NAME, LOG_HEADERS]], ragFolderId);

  let scanFolderIds = config.scanFolderIds;
  let meetingNotesFolderId = config.meetingNotesFolderId;
  let curatedFolderId = config.curatedFolderId;
  let markdownFolderId = config.markdownFolderId;
  let contentFolderId = config.contentFolderId;

  // Dossiers Drive de rag, tous sous Rag/ — seulement ceux qui manquent
  // encore, un champ déjà configuré n'est jamais touché.
  if (!scanFolderIds.length) {
    const documentsFolderId = DriveIndex.ensureFolder(DOCUMENTS_FOLDER_NAME, ragFolderId);
    meetingNotesFolderId = DriveIndex.ensureFolder(MEETING_NOTES_FOLDER_NAME, ragFolderId);
    scanFolderIds = [documentsFolderId, meetingNotesFolderId];
  } else if (!meetingNotesFolderId) {
    // Des dossiers de scan existent déjà mais aucun n'est désigné comme
    // dossier de notes : on en crée un et on l'AJOUTE à la liste — il
    // doit en être un membre explicite (voir sources/index.ts,
    // meetingNotesFolderId_), sinon jamais balayé.
    meetingNotesFolderId = DriveIndex.ensureFolder(MEETING_NOTES_FOLDER_NAME, ragFolderId);
    scanFolderIds = scanFolderIds.concat(meetingNotesFolderId);
  }
  if (!curatedFolderId) curatedFolderId = DriveIndex.ensureFolder(CURATED_FOLDER_NAME, ragFolderId);
  if (!markdownFolderId) markdownFolderId = DriveIndex.ensureFolder(MARKDOWN_FOLDER_NAME, ragFolderId);
  if (!contentFolderId) contentFolderId = DriveIndex.ensureFolder(CONTENT_FOLDER_NAME, ragFolderId);

  setConfigValues({
    REFERENTIEL_SPREADSHEET_ID: referentielSpreadsheetId,
    INDEX_SPREADSHEET_ID: indexSpreadsheetId,
    RAG_SPREADSHEET_ID: ragSpreadsheetId,
    SCAN_FOLDER_IDS: scanFolderIds.join(','),
    MEETING_NOTES_FOLDER_ID: meetingNotesFolderId,
    CURATED_FOLDER_ID: curatedFolderId,
    MARKDOWN_FOLDER_ID: markdownFolderId,
    CONTENT_FOLDER_ID: contentFolderId
  });

  DriveIndex.writeSharedConfig({ referentielSpreadsheetId, indexSpreadsheetId, backlogFolderId, plannerFolderId });

  return { referentielSpreadsheetId, indexSpreadsheetId, ragSpreadsheetId, scanFolderIds, meetingNotesFolderId, curatedFolderId, markdownFolderId, contentFolderId };
}
