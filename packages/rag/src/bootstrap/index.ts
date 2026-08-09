/**
 * Bootstrap "un clic" (Réglages > Sources) : crée les classeurs partagés
 * (référentiel + index, §4.3/§4.3bis) et l'arborescence de dossiers Drive
 * par défaut de rag, quand ils manquent — jamais destructif, un champ déjà
 * configuré n'est jamais recréé ni déplacé, `ensureWorkbook` (core/data)
 * n'écrase jamais un onglet dont la ligne 1 est déjà posée. Ne publie rien
 * lui-même : c'est `api.setConfigValues` (main.ts) qui appelle
 * `DriveIndex.writeSharedConfig` une fois les IDs effectivement enregistrés
 * — tant que l'utilisateur n'a pas cliqué "Enregistrer", rien n'est promis
 * à backlog/planner.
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

const RAG_WORKBOOK_TITLE = 'MyAssistant_Rag';
const ROOT_FOLDER_NAME = 'MyAssistant';
const DOCUMENTS_FOLDER_NAME = 'Documents à scanner';
const MEETING_NOTES_FOLDER_NAME = 'Notes de réunion';
const CURATED_FOLDER_NAME = 'Sources individuelles';
const MARKDOWN_FOLDER_NAME = 'Markdown GEM';
const CONTENT_FOLDER_NAME = 'Contenu extrait';

function toColumnSheets_(schemas: Array<[string, Record<string, { column: string }>]>): Array<[string, string[]]> {
  return schemas.map(([name, schema]): [string, string[]] => [name, schemaColumns(schema)]);
}

/** Cherché par nom plutôt que par ID configuré : la racine n'a pas sa propre ScriptProperty, seuls ses enfants en ont une. */
function ensureRootFolder_(): GoogleAppsScript.Drive.Folder {
  const it = DriveApp.getFoldersByName(ROOT_FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(ROOT_FOLDER_NAME);
}

function ensureFolder_(parent: GoogleAppsScript.Drive.Folder, name: string): GoogleAppsScript.Drive.Folder {
  const existing = parent.getFoldersByName(name);
  return existing.hasNext() ? existing.next() : parent.createFolder(name);
}

export function bootstrapRag(): BootstrapResult {
  const config = getConfig();

  const referentielSpreadsheetId = ensureWorkbook(config.referentielSpreadsheetId, REFERENTIEL_WORKBOOK_TITLE, toColumnSheets_(REFERENTIEL_SHEET_SCHEMAS));
  const indexSpreadsheetId = ensureWorkbook(
    config.indexSpreadsheetId,
    INDEX_WORKBOOK_TITLE,
    toColumnSheets_([...INDEX_SHEET_SCHEMAS, [LINKS_SHEET_NAME, LINKS_SCHEMA]])
  );
  // Classeur propre à rag (jamais partagé, jamais publié dans
  // myassistant-config.json) — sert uniquement à isoler l'onglet LOGS
  // (voir core/log) hors du référentiel/index quand RAG_SPREADSHEET_ID
  // n'est pas configuré, Logger_.flush écrit directement dans le
  // référentiel (repli déjà en place, voir operationalSpreadsheetId dans
  // main.ts) — un onglet de logs qui grossit à chaque scan planifié.
  const ragSpreadsheetId = ensureWorkbook(config.ragSpreadsheetId, RAG_WORKBOOK_TITLE, [[LOG_SHEET_NAME, LOG_HEADERS]]);

  let scanFolderIds = config.scanFolderIds;
  let meetingNotesFolderId = config.meetingNotesFolderId;
  let curatedFolderId = config.curatedFolderId;
  let markdownFolderId = config.markdownFolderId;
  let contentFolderId = config.contentFolderId;

  // Dossiers Drive : seulement ceux qui manquent encore — un champ déjà
  // configuré n'est jamais touché, pour ne jamais créer un dossier
  // orphelin à côté d'une configuration existante.
  if (!scanFolderIds.length || !meetingNotesFolderId || !curatedFolderId || !markdownFolderId || !contentFolderId) {
    const root = ensureRootFolder_();

    if (!scanFolderIds.length) {
      const documentsFolder = ensureFolder_(root, DOCUMENTS_FOLDER_NAME);
      const meetingNotesFolder = ensureFolder_(root, MEETING_NOTES_FOLDER_NAME);
      scanFolderIds = [documentsFolder.getId(), meetingNotesFolder.getId()];
      meetingNotesFolderId = meetingNotesFolder.getId();
    } else if (!meetingNotesFolderId) {
      // Des dossiers de scan existent déjà mais aucun n'est désigné comme
      // dossier de notes : on en crée un et on l'AJOUTE à la liste — il
      // doit en être un membre explicite (voir sources/index.ts,
      // meetingNotesFolderId_), sinon jamais balayé.
      const meetingNotesFolder = ensureFolder_(root, MEETING_NOTES_FOLDER_NAME);
      meetingNotesFolderId = meetingNotesFolder.getId();
      scanFolderIds = scanFolderIds.concat(meetingNotesFolderId);
    }
    if (!curatedFolderId) curatedFolderId = ensureFolder_(root, CURATED_FOLDER_NAME).getId();
    if (!markdownFolderId) markdownFolderId = ensureFolder_(root, MARKDOWN_FOLDER_NAME).getId();
    if (!contentFolderId) contentFolderId = ensureFolder_(root, CONTENT_FOLDER_NAME).getId();
  }

  return { referentielSpreadsheetId, indexSpreadsheetId, ragSpreadsheetId, scanFolderIds, meetingNotesFolderId, curatedFolderId, markdownFolderId, contentFolderId };
}
