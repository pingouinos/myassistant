/**
 * Registre des tags avec couleur (onglet "Tags", propre au classeur planner
 * actif — même principe que RESOURCES_SHEET_NAME dans schema.ts). Une tâche
 * ne stocke qu'un nom de tag en texte libre (service/tasks.ts, task.tags) ;
 * ce fichier fait la correspondance nom -> couleur pour l'affichage en
 * étiquette colorée (issue #98) et l'expose à l'écran d'administration
 * "Tags". Volontairement pas dans core/referentiel : contrairement à
 * `Label`, ce registre est scopé au classeur d'un seul projet planner, pas
 * partagé entre rag/backlog/planner.
 */

import { getActiveSpreadsheetId, assertIsAdmin } from './config';
import { CACHE_KEYS, cacheGet, cacheSet } from './cache';

export const TAGS_SHEET_NAME = 'Tags';
const TAGS_HEADERS = ['Name', 'Color'];
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

// Palette cyclique utilisée pour l'auto-assignation d'une couleur à un tag
// tout juste créé depuis la modale de tâche (issue #91) — un administrateur
// peut ensuite la changer depuis l'écran "Tags". Dupliquée en littéral dans
// scripts/lib/sheet-schemas.mjs (PLANNER_SAMPLE_TAGS) pour que l'exemple
// "Create sample here" garde les mêmes couleurs qu'un auto-enregistrement.
const AUTO_COLOR_PALETTE = ['#4f8cff', '#f5a623', '#7ed321', '#d0021b', '#9013fe', '#50e3c2', '#b8860b', '#ff6f91'];

export interface TagDef {
  name: string;
  color: string;
}

export interface TagInput {
  name: string;
  color: string;
}

function normalizeTagName(name: unknown): string {
  return String(name || '').trim();
}

function getTagsSheet(ss: GoogleAppsScript.Spreadsheet.Spreadsheet): GoogleAppsScript.Spreadsheet.Sheet | null {
  return ss.getSheetByName(TAGS_SHEET_NAME);
}

function ensureTagsSheet(ss: GoogleAppsScript.Spreadsheet.Spreadsheet): GoogleAppsScript.Spreadsheet.Sheet {
  let sheet = getTagsSheet(ss);
  if (!sheet) {
    sheet = ss.insertSheet(TAGS_SHEET_NAME);
    sheet.getRange(1, 1, 1, TAGS_HEADERS.length).setValues([TAGS_HEADERS]).setFontWeight('bold').setBackground('#f1f3f4');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readTagsFromSheet(ss: GoogleAppsScript.Spreadsheet.Spreadsheet): TagDef[] {
  const sheet = getTagsSheet(ss);
  if (!sheet) return [];

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const seen: Record<string, boolean> = {};
  const tags: TagDef[] = [];
  sheet.getRange(2, 1, lastRow - 1, TAGS_HEADERS.length).getValues().forEach(row => {
    const name = normalizeTagName(row[0]);
    const key = name.toLowerCase();
    if (!name || seen[key]) return;
    seen[key] = true;
    tags.push({ name, color: String(row[1] || '').trim() });
  });

  return tags.sort((a, b) => a.name.localeCompare(b.name));
}

export function getTagsList(forceRefresh = false): TagDef[] {
  if (!forceRefresh) {
    const cached = cacheGet<TagDef[]>(CACHE_KEYS.TAGS);
    if (cached) return cached;
  }

  const id = getActiveSpreadsheetId();
  if (!id) return [];

  const tags = readTagsFromSheet(SpreadsheetApp.openById(id));
  cacheSet(CACHE_KEYS.TAGS, tags);
  return tags;
}

/**
 * Auto-enregistre les tags encore inconnus avec une couleur de la palette.
 * Toujours appelée depuis createTask/updateTask (service/tasks.ts), qui
 * détiennent déjà le verrou exclusif de la feuille Tasks pour cette même
 * exécution : un second LockService.getScriptLock() ici serait redondant.
 */
export function ensureTagsRegistered(names: string[]): void {
  const id = getActiveSpreadsheetId();
  if (!id || !names.length) return;

  const ss = SpreadsheetApp.openById(id);
  const existing = readTagsFromSheet(ss);
  const known: Record<string, boolean> = {};
  existing.forEach(tag => { known[tag.name.toLowerCase()] = true; });

  const missing: string[] = [];
  names.forEach(name => {
    const normalized = normalizeTagName(name);
    const key = normalized.toLowerCase();
    if (normalized && !known[key]) {
      known[key] = true;
      missing.push(normalized);
    }
  });
  if (!missing.length) return;

  const sheet = ensureTagsSheet(ss);
  const startRow = sheet.getLastRow() + 1;
  const rows = missing.map((name, i) => [name, AUTO_COLOR_PALETTE[(existing.length + i) % AUTO_COLOR_PALETTE.length]]);
  sheet.getRange(startRow, 1, rows.length, TAGS_HEADERS.length).setValues(rows);
  cacheSet(CACHE_KEYS.TAGS, readTagsFromSheet(ss));
}

function findTagRow(sheet: GoogleAppsScript.Spreadsheet.Sheet, name: string): number | null {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const index = values.findIndex(row => String(row[0] || '').trim().toLowerCase() === name.toLowerCase());
  return index >= 0 ? index + 2 : null;
}

/** Ajoute un tag ou modifie sa couleur — réservé aux administrateurs (écran "Tags"). */
export function upsertTag(input: TagInput): TagDef[] {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No active project configured.');
  assertIsAdmin();

  const name = normalizeTagName(input && input.name);
  if (!name) throw new Error('Tag name is required.');
  const color = String((input && input.color) || '').trim();
  if (!HEX_COLOR_RE.test(color)) throw new Error('Color must be a hex value like #4f8cff.');

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.openById(id);
    const sheet = ensureTagsSheet(ss);
    const row = findTagRow(sheet, name);
    if (row) {
      sheet.getRange(row, 1, 1, TAGS_HEADERS.length).setValues([[name, color]]);
    } else {
      sheet.getRange(sheet.getLastRow() + 1, 1, 1, TAGS_HEADERS.length).setValues([[name, color]]);
    }
    const tags = readTagsFromSheet(ss);
    cacheSet(CACHE_KEYS.TAGS, tags);
    return tags;
  } finally {
    lock.releaseLock();
  }
}

/** Retire un tag du registre de couleurs — les tâches qui le référencent encore le conservent en texte libre, simplement sans couleur assignée. */
export function deleteTag(name: unknown): TagDef[] {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No active project configured.');
  assertIsAdmin();

  const normalized = normalizeTagName(name);

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const ss = SpreadsheetApp.openById(id);
    const sheet = getTagsSheet(ss);
    const row = sheet ? findTagRow(sheet, normalized) : null;
    if (sheet && row) sheet.deleteRow(row);

    const tags = readTagsFromSheet(ss);
    cacheSet(CACHE_KEYS.TAGS, tags);
    return tags;
  } finally {
    lock.releaseLock();
  }
}
