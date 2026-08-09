/**
 * Bootstrap "un clic" (Réglages > Sources) : crée les classeurs partagés
 * (référentiel + index, §4.3/§4.3bis) et l'arborescence de dossiers Drive
 * par défaut de rag, quand ils manquent — jamais destructif, un champ déjà
 * configuré n'est jamais recréé ni déplacé, `ensureWorkbook` (core/data)
 * n'écrase jamais un onglet dont la ligne 1 est déjà posée et ne déplace
 * jamais un classeur déjà existant. Ne publie rien lui-même : c'est
 * `api.setConfigValues` (main.ts) qui appelle `DriveIndex.writeSharedConfig`
 * une fois les IDs effectivement enregistrés — tant que l'utilisateur n'a
 * pas cliqué "Enregistrer", rien n'est promis à backlog/planner.
 *
 * Arborescence Drive imposée (demande explicite de l'utilisateur) :
 *
 *   MyAssistant/
 *     ├── MyAssistant_Reference, MyAssistant_Index   (classeurs partagés — à la racine, aucun module n'en est seul propriétaire)
 *     ├── Rag/       MyAssistant_Rag_Logs, Documents to scan, Meeting notes, Individual sources, Markdown GEM, Extracted content
 *     ├── Backlog/   (créé en ancre — backlog n'a pas de bootstrap de dossiers propre pour l'instant)
 *     └── Planner/   (idem)
 *
 * Une exécution antérieure de ce bootstrap (avant l'introduction de cette
 * arborescence imbriquée) a pu créer les dossiers de rag directement sous
 * `MyAssistant/`, à plat — ils ne sont jamais déplacés rétroactivement
 * (même règle "jamais destructif" que pour un renommage). Seuls les champs
 * encore vides adoptent la nouvelle structure.
 */

import {
  getConfig, ensureWorkbook, schemaColumns,
  REFERENTIEL_WORKBOOK_TITLE, INDEX_WORKBOOK_TITLE, REFERENTIEL_SHEET_SCHEMAS, INDEX_SHEET_SCHEMAS,
  LINKS_SHEET_NAME, LINKS_SCHEMA, LOG_SHEET_NAME, LOG_HEADERS
} from '@myassistant/core';

export interface BootstrapResult {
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

/** Cherché par nom plutôt que par ID configuré : ni la racine ni les dossiers de module n'ont leur propre ScriptProperty, seul ce qu'ils contiennent en a une. */
function ensureFolder_(parent: GoogleAppsScript.Drive.Folder, name: string): GoogleAppsScript.Drive.Folder {
  const existing = parent.getFoldersByName(name);
  return existing.hasNext() ? existing.next() : parent.createFolder(name);
}

function ensureRootFolder_(): GoogleAppsScript.Drive.Folder {
  const it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
}

export function bootstrapRag(): BootstrapResult {
  const config = getConfig();
  const root = ensureRootFolder_();

  const referentielSpreadsheetId = ensureWorkbook(config.referentielSpreadsheetId, REFERENTIEL_WORKBOOK_TITLE, toColumnSheets_(REFERENTIEL_SHEET_SCHEMAS), root);
  const indexSpreadsheetId = ensureWorkbook(
    config.indexSpreadsheetId,
    INDEX_WORKBOOK_TITLE,
    toColumnSheets_([...INDEX_SHEET_SCHEMAS, [LINKS_SHEET_NAME, LINKS_SCHEMA]]),
    root
  );

  // Dossiers d'ancrage par module — Backlog/Planner restent vides pour
  // l'instant (aucun des deux n'a de bootstrap de dossiers propre), mais
  // l'arborescence les prévoit dès maintenant plutôt que de les ajouter
  // seulement le jour où ils auront quelque chose à y déposer.
  const ragFolder = ensureFolder_(root, RAG_MODULE_FOLDER_NAME);
  ensureFolder_(root, BACKLOG_MODULE_FOLDER_NAME);
  ensureFolder_(root, PLANNER_MODULE_FOLDER_NAME);

  // Classeur propre à rag (jamais partagé, jamais publié dans
  // myassistant-config.json) — sert uniquement à isoler l'onglet LOGS
  // (voir core/log) hors du référentiel/index quand RAG_SPREADSHEET_ID
  // n'est pas configuré, Logger_.flush écrit directement dans le
  // référentiel (repli déjà en place, voir operationalSpreadsheetId dans
  // main.ts) — un onglet de logs qui grossit à chaque scan planifié.
  const ragSpreadsheetId = ensureWorkbook(config.ragSpreadsheetId, RAG_WORKBOOK_TITLE, [[LOG_SHEET_NAME, LOG_HEADERS]], ragFolder);

  let scanFolderIds = config.scanFolderIds;
  let meetingNotesFolderId = config.meetingNotesFolderId;
  let curatedFolderId = config.curatedFolderId;
  let markdownFolderId = config.markdownFolderId;
  let contentFolderId = config.contentFolderId;

  // Dossiers Drive de rag, tous sous Rag/ — seulement ceux qui manquent
  // encore, un champ déjà configuré n'est jamais touché.
  if (!scanFolderIds.length) {
    const documentsFolder = ensureFolder_(ragFolder, DOCUMENTS_FOLDER_NAME);
    const meetingNotesFolder = ensureFolder_(ragFolder, MEETING_NOTES_FOLDER_NAME);
    scanFolderIds = [documentsFolder.getId(), meetingNotesFolder.getId()];
    meetingNotesFolderId = meetingNotesFolder.getId();
  } else if (!meetingNotesFolderId) {
    // Des dossiers de scan existent déjà mais aucun n'est désigné comme
    // dossier de notes : on en crée un et on l'AJOUTE à la liste — il
    // doit en être un membre explicite (voir sources/index.ts,
    // meetingNotesFolderId_), sinon jamais balayé.
    const meetingNotesFolder = ensureFolder_(ragFolder, MEETING_NOTES_FOLDER_NAME);
    meetingNotesFolderId = meetingNotesFolder.getId();
    scanFolderIds = scanFolderIds.concat(meetingNotesFolderId);
  }
  if (!curatedFolderId) curatedFolderId = ensureFolder_(ragFolder, CURATED_FOLDER_NAME).getId();
  if (!markdownFolderId) markdownFolderId = ensureFolder_(ragFolder, MARKDOWN_FOLDER_NAME).getId();
  if (!contentFolderId) contentFolderId = ensureFolder_(ragFolder, CONTENT_FOLDER_NAME).getId();

  return { referentielSpreadsheetId, indexSpreadsheetId, ragSpreadsheetId, scanFolderIds, meetingNotesFolderId, curatedFolderId, markdownFolderId, contentFolderId };
}
