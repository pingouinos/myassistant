#!/usr/bin/env node
/**
 * Bootstrap centralisé "un seul script" pour toute l'arborescence
 * MyAssistant (ARCHITECTURE.md §3.8) — les cinq classeurs (partagés et
 * propres à chaque module) et l'arborescence de dossiers Drive imposée,
 * en un seul passage. Remplace l'ancien bouton "Bootstrap" de `rag`
 * (retiré le 2026-08-09) : celui-ci ne pouvait créer que ce que `rag`
 * connaît (les classeurs partagés + ses propres dossiers), jamais
 * `MyAssistant_Backlog`/`MyAssistant_Planner`, puisque chaque module est
 * un projet Apps Script strictement indépendant — une création
 * centralisée pour les trois ne peut vivre que hors d'Apps Script, ici,
 * avec l'infrastructure OAuth déjà en place pour `scripts/*.mjs`.
 *
 *   MyAssistant/
 *     ├── MyAssistant_Reference, MyAssistant_Index
 *     ├── Rag/       MyAssistant_Rag_Logs, Documents to scan, Meeting notes, Individual sources, Markdown GEM, Extracted content
 *     ├── Backlog/   MyAssistant_Backlog (ACTIONS)
 *     └── Planner/   MyAssistant_Planner (Tasks + Resources, même exemple que le bouton "Create sample here")
 *
 * Idempotent comme seed-referentiel.mjs : relit plm-toolkit.local.json
 * pour ne jamais recréer ce qui existe déjà (dossier trouvé par nom,
 * classeur par ID déjà connu), puis réécrit ce même fichier avec le
 * résultat complet — scripts/print-properties.mjs a alors tout de suite
 * ce qu'il lui faut, sans édition manuelle du JSON.
 *
 * Usage : node scripts/bootstrap-myassistant.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';
import { ensureWorkbook, ensureFolder } from './lib/sheets-bootstrap.mjs';
import {
  REFERENTIEL_TITLE, REFERENTIEL_SHEETS_SPEC, SEED_SOFTWARE,
  INDEX_TITLE, INDEX_SHEETS_SPEC,
  RAG_LOGS_TITLE, RAG_LOGS_SHEET_NAME, RAG_LOGS_HEADERS,
  BACKLOG_TITLE, ACTIONS_SHEET_NAME, ACTIONS_HEADERS,
  PLANNER_TITLE, PLANNER_SHEET_NAME, PLANNER_RESOURCES_SHEET_NAME,
  PLANNER_TASKS_HEADERS, PLANNER_SAMPLE_TASKS, PLANNER_RESOURCES_HEADERS, PLANNER_SAMPLE_RESOURCES,
  ROOT_FOLDER_NAME, RAG_MODULE_FOLDER_NAME, BACKLOG_MODULE_FOLDER_NAME, PLANNER_MODULE_FOLDER_NAME,
  RAG_DOCUMENTS_FOLDER_NAME, RAG_MEETING_NOTES_FOLDER_NAME, RAG_CURATED_FOLDER_NAME, RAG_MARKDOWN_FOLDER_NAME, RAG_CONTENT_FOLDER_NAME
} from './lib/sheet-schemas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LOCAL_CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

function loadLocalConfig() {
  if (!fs.existsSync(LOCAL_CONFIG_PATH)) return {};
  try {
    return JSON.parse(fs.readFileSync(LOCAL_CONFIG_PATH, 'utf8'));
  } catch (e) {
    console.warn(`Impossible de lire ${LOCAL_CONFIG_PATH} (${e.message}) — on repart d'une config vide.`);
    return {};
  }
}

function saveLocalConfig(config) {
  fs.writeFileSync(LOCAL_CONFIG_PATH, JSON.stringify(config, null, 2) + '\n', { mode: 0o600 });
}

/** [id, task, parent, startOffsetDays, endOffsetDays, ...] -> vraies dates ISO, même principe que fromOffset() dans generate-xlsx-templates.mjs. */
function resolvePlannerSampleTasks() {
  const today = new Date();
  const iso = offsetDays => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  };
  return PLANNER_SAMPLE_TASKS.map(([id, task, parent, startOffset, endOffset, progress, deps, resource, color, notes]) => [
    id, task, parent, iso(startOffset), iso(endOffset), progress, deps, resource, color, notes
  ]);
}

async function main() {
  const config = loadLocalConfig();
  const auth = await getAuthorizedClient([...SCOPES.SHEETS, ...SCOPES.DRIVE]);
  const sheets = google.sheets({ version: 'v4', auth });
  const drive = google.drive({ version: 'v3', auth });

  const rootFolderId = await ensureFolder(drive, ROOT_FOLDER_NAME);
  const ragFolderId = await ensureFolder(drive, RAG_MODULE_FOLDER_NAME, rootFolderId);
  const backlogFolderId = await ensureFolder(drive, BACKLOG_MODULE_FOLDER_NAME, rootFolderId);
  const plannerFolderId = await ensureFolder(drive, PLANNER_MODULE_FOLDER_NAME, rootFolderId);

  const documentsFolderId = await ensureFolder(drive, RAG_DOCUMENTS_FOLDER_NAME, ragFolderId);
  const meetingNotesFolderId = await ensureFolder(drive, RAG_MEETING_NOTES_FOLDER_NAME, ragFolderId);
  const curatedFolderId = await ensureFolder(drive, RAG_CURATED_FOLDER_NAME, ragFolderId);
  const markdownFolderId = await ensureFolder(drive, RAG_MARKDOWN_FOLDER_NAME, ragFolderId);
  const contentFolderId = await ensureFolder(drive, RAG_CONTENT_FOLDER_NAME, ragFolderId);

  const referentielSpreadsheetId = await ensureWorkbook(sheets, drive, {
    targetId: config.referentielSpreadsheetId,
    title: REFERENTIEL_TITLE,
    sheetsSpec: REFERENTIEL_SHEETS_SPEC,
    parentFolderId: rootFolderId,
    seeds: [{ sheetName: 'SOFTWARE', rows: SEED_SOFTWARE }]
  });

  const indexSpreadsheetId = await ensureWorkbook(sheets, drive, {
    targetId: config.indexSpreadsheetId,
    title: INDEX_TITLE,
    sheetsSpec: INDEX_SHEETS_SPEC,
    parentFolderId: rootFolderId
  });

  const ragSpreadsheetId = await ensureWorkbook(sheets, drive, {
    targetId: config.ragSpreadsheetId,
    title: RAG_LOGS_TITLE,
    sheetsSpec: [[RAG_LOGS_SHEET_NAME, RAG_LOGS_HEADERS]],
    parentFolderId: ragFolderId
  });

  const backlogSpreadsheetId = await ensureWorkbook(sheets, drive, {
    targetId: config.backlogSpreadsheetId,
    title: BACKLOG_TITLE,
    sheetsSpec: [[ACTIONS_SHEET_NAME, ACTIONS_HEADERS]],
    parentFolderId: backlogFolderId
  });

  const plannerSpreadsheetId = await ensureWorkbook(sheets, drive, {
    targetId: config.plannerSpreadsheetId,
    title: PLANNER_TITLE,
    sheetsSpec: [
      [PLANNER_SHEET_NAME, PLANNER_TASKS_HEADERS],
      [PLANNER_RESOURCES_SHEET_NAME, PLANNER_RESOURCES_HEADERS]
    ],
    parentFolderId: plannerFolderId,
    seeds: [
      { sheetName: PLANNER_SHEET_NAME, rows: resolvePlannerSampleTasks(), valueInputOption: 'USER_ENTERED' },
      { sheetName: PLANNER_RESOURCES_SHEET_NAME, rows: PLANNER_SAMPLE_RESOURCES }
    ]
  });

  saveLocalConfig({
    ...config,
    referentielSpreadsheetId,
    indexSpreadsheetId,
    ragSpreadsheetId,
    backlogSpreadsheetId,
    plannerSpreadsheetId,
    markdownFolderId: config.markdownFolderId || markdownFolderId,
    contentFolderId: config.contentFolderId || contentFolderId,
    scanFolderIds: config.scanFolderIds && config.scanFolderIds.length ? config.scanFolderIds : [documentsFolderId, meetingNotesFolderId],
    meetingNotesFolderId: config.meetingNotesFolderId || meetingNotesFolderId,
    curatedFolderId: config.curatedFolderId || curatedFolderId
  });

  console.log(`\nOK — arborescence créée/vérifiée sous "${ROOT_FOLDER_NAME}/" sur Drive.`);
  console.log(`${LOCAL_CONFIG_PATH} mis à jour avec tous les IDs.`);
  console.log('Lancez maintenant : node scripts/print-properties.mjs — pour les blocs ScriptProperties prêts à coller dans les trois projets Apps Script.');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
