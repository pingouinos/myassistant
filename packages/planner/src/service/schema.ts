/**
 * Détection dynamique du schéma de la feuille "Tasks" à partir de ses
 * en-têtes — porté depuis l'ancien Config.gs (FIELD_SYNONYMS) et
 * SchemaService.gs, inchangé. C'est ce qui permet d'ajouter/renommer/
 * réordonner des colonnes sans casser l'application.
 */

import { normalizeKey } from './utils';
import { getActiveSpreadsheetId } from './config';
import { CACHE_KEYS, cacheGet, cacheSet, SCHEMA_CACHE_TTL_SECONDS } from './cache';

export const SHEET_NAME = 'Tasks';
export const RESOURCES_SHEET_NAME = 'Resources';
const REQUIRED_FIELDS = ['id', 'name', 'start', 'end'];

export const FIELD_SYNONYMS: Record<string, string[]> = {
  id: ['id', 'identifiant', 'code'],
  name: ['tache', 'nom', 'name', 'task', 'titre', 'libelle'],
  start: ['datedebut', 'debut', 'startdate', 'start', 'ddebut'],
  end: ['datefin', 'fin', 'enddate', 'end', 'dfin'],
  progress: ['avancement', 'progress', 'pourcentage', 'percent', 'avancementpourcent'],
  dependencies: ['dependances', 'dependencies', 'deps', 'predecesseurs', 'predecessors'],
  resource: ['ressource', 'resource', 'assigne', 'responsable', 'owner', 'assignee'],
  color: ['couleur', 'color', 'couleurhex', 'hexcolor'],
  parent: ['parent', 'tacheparent', 'tacheparente', 'parenttask', 'soustachede', 'phaseparente'],
  locked: ['locked', 'verrouille', 'verrouillee', 'verrou', 'lock', 'fige', 'figee'],
  tags: ['tags', 'tag', 'etiquette', 'etiquettes', 'label', 'labels']
};

export interface ColumnInfo {
  header: string;
  index: number;
}

export interface Schema {
  map: Record<string, ColumnInfo>;
  extra: ColumnInfo[];
  columnCount: number;
}

export function getTasksSheet(): GoogleAppsScript.Spreadsheet.Sheet {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No source Google Sheet configured. Use the "⚙️" button to select one.');

  let ss: GoogleAppsScript.Spreadsheet.Spreadsheet;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch {
    throw new Error('Could not open the configured Google Sheet. Check your access rights or switch to a different sheet.');
  }

  const sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    throw new Error(`Sheet "${SHEET_NAME}" not found in "${ss.getName()}". Use the "➕ Create sample" button on the configuration screen to generate it automatically.`);
  }
  return sheet;
}

export function getSchema(forceRefresh = false): Schema {
  if (!forceRefresh) {
    const cached = cacheGet<Schema>(CACHE_KEYS.SCHEMA);
    if (cached) return cached;
  }

  const sheet = getTasksSheet();
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) {
    throw new Error(`Sheet "${SHEET_NAME}" is empty: add at least a header row on row 1.`);
  }

  const rawHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const map: Record<string, ColumnInfo> = {};
  const extra: ColumnInfo[] = [];

  rawHeaders.forEach((rawHeader, index) => {
    const header = String(rawHeader || '').trim();
    if (!header) return;

    const norm = normalizeKey(header);
    let matchedKey: string | null = null;
    for (const key in FIELD_SYNONYMS) {
      if (FIELD_SYNONYMS[key].indexOf(norm) !== -1) {
        matchedKey = key;
        break;
      }
    }

    if (matchedKey && !map[matchedKey]) {
      map[matchedKey] = { header, index };
    } else {
      extra.push({ header, index });
    }
  });

  const missing = REQUIRED_FIELDS.filter(f => !map[f]);
  if (missing.length > 0) {
    throw new Error(`Required column(s) not found in sheet "${SHEET_NAME}": ${missing.join(', ')}. Check the header row (e.g. ID, Task, Start Date, End Date).`);
  }

  const schema: Schema = { map, extra, columnCount: lastCol };
  cacheSet(CACHE_KEYS.SCHEMA, schema, SCHEMA_CACHE_TTL_SECONDS);
  return schema;
}

export function getResourcesList(forceRefresh = false): string[] {
  if (!forceRefresh) {
    const cached = cacheGet<string[]>(CACHE_KEYS.RESOURCES);
    if (cached) return cached;
  }

  const id = getActiveSpreadsheetId();
  if (!id) return [];

  const ss = SpreadsheetApp.openById(id);
  const sheet = ss.getSheetByName(RESOURCES_SHEET_NAME);
  if (!sheet) return [];

  const lastRow = sheet.getLastRow();
  const names: string[] = [];
  if (lastRow >= 2) {
    const seen: Record<string, boolean> = {};
    sheet
      .getRange(2, 1, lastRow - 1, 1)
      .getValues()
      .forEach(row => {
        const name = String(row[0] || '').trim();
        if (name && !seen[name]) {
          seen[name] = true;
          names.push(name);
        }
      });
  }

  cacheSet(CACHE_KEYS.RESOURCES, names, SCHEMA_CACHE_TTL_SECONDS);
  return names;
}
