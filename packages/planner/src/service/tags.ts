/**
 * Tags des tâches = labels Gmail du compte qui a déployé planner
 * (DECISIONS.md D-028), comme les projets et labels des actions de backlog
 * (D-024). Gmail est maître : on choisit un tag parmi les labels, avec la
 * couleur choisie dans Gmail ; plus d'onglet « Tags » ni d'écran
 * d'administration pour les créer. Une tâche garde le NOM du label en
 * texte (colonne Tags) ; un tag qui n'est pas (ou plus) un label reste
 * affiché, en gris.
 *
 * Renommages : l'onglet masqué « TagLabels » garde le dernier nom connu de
 * chaque label (par identifiant Gmail). À chaque lecture de Gmail (cache
 * expiré ou rafraîchissement), un label dont le nom a changé est renommé
 * dans la colonne Tags de toutes les tâches.
 */

import { loadGmailLabels } from '@myassistant/core';
import type { GmailLabel } from '@myassistant/core';
import { CACHE_KEYS, cacheGet, cacheRemove, cacheSet } from './cache';
import { getActiveSpreadsheetId } from './config';
import { getSchema, getTasksSheet } from './schema';
import { joinDependencies, parseDependencies } from './utils';

export const TAG_LABELS_SHEET_NAME = 'TagLabels';
const TAG_LABELS_HEADERS = ['labelId', 'name'];

export interface TagDef {
  name: string;
  /** Fond et texte choisis dans Gmail ; vides pour un label sans couleur. */
  color: string;
  textColor: string;
}

export interface TagsRead {
  tags: TagDef[];
  /** Vide si la lecture a réussi ; sinon, quoi faire. */
  error: string;
}

export interface LabelRename {
  from: string;
  to: string;
}

/** Labels connus (id → dernier nom) dont le nom Gmail a changé. */
export function planLabelRenames(known: Record<string, string>, labels: Pick<GmailLabel, 'id' | 'name'>[]): LabelRename[] {
  const renames: LabelRename[] = [];
  labels.forEach(l => {
    const before = known[l.id];
    if (before && before !== l.name) renames.push({ from: before, to: l.name });
  });
  return renames;
}

/**
 * Applique les renommages à une cellule « Tags » (noms séparés par des
 * virgules, sans tenir compte de la casse). Renvoie null si rien ne change.
 * Les renommages sont appliqués en une passe : un échange A↔B fonctionne.
 */
export function renameTagsInCell(cell: unknown, renames: LabelRename[]): string | null {
  if (!renames.length) return null;
  const map: Record<string, string> = {};
  renames.forEach(r => { map[r.from.toLowerCase()] = r.to; });
  const tags = parseDependencies(cell);
  let changed = false;
  const out: string[] = [];
  tags.forEach(t => {
    const next = map[t.toLowerCase()];
    if (next !== undefined) changed = true;
    const name = next !== undefined ? next : t;
    if (!out.some(o => o.toLowerCase() === name.toLowerCase())) out.push(name);
  });
  return changed ? joinDependencies(out) : null;
}

function tagLabelsSheet(): GoogleAppsScript.Spreadsheet.Sheet | null {
  const id = getActiveSpreadsheetId();
  if (!id) return null;
  const ss = SpreadsheetApp.openById(id);
  let sheet = ss.getSheetByName(TAG_LABELS_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(TAG_LABELS_SHEET_NAME);
    sheet.getRange(1, 1, 1, TAG_LABELS_HEADERS.length).setValues([TAG_LABELS_HEADERS]).setFontWeight('bold');
    sheet.hideSheet();
  }
  return sheet;
}

/** Renomme dans les tâches les labels renommés dans Gmail, puis mémorise les noms actuels. */
function followLabelRenames(labels: GmailLabel[]): void {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return; // un autre appel s'en charge
  try {
    const sheet = tagLabelsSheet();
    if (!sheet) return;
    const known: Record<string, string> = {};
    if (sheet.getLastRow() > 1) {
      sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues().forEach(r => {
        if (r[0]) known[String(r[0])] = String(r[1]);
      });
    }
    const renames = planLabelRenames(known, labels);
    if (renames.length) {
      const schema = getSchema(false);
      const tasksSheet = getTasksSheet();
      const lastRow = tasksSheet.getLastRow();
      if (schema.map.tags && lastRow > 1) {
        const range = tasksSheet.getRange(2, schema.map.tags.index + 1, lastRow - 1, 1);
        const values = range.getValues();
        let changed = false;
        values.forEach(row => {
          const next = renameTagsInCell(row[0], renames);
          if (next !== null) { row[0] = next; changed = true; }
        });
        if (changed) {
          range.setValues(values);
          cacheRemove(CACHE_KEYS.TASKS);
        }
      }
    }
    const sameSet = labels.length === Object.keys(known).length && !renames.length && labels.every(l => known[l.id] === l.name);
    if (!sameSet) {
      if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).clearContent();
      if (labels.length) {
        const range = sheet.getRange(2, 1, labels.length, 2);
        range.setNumberFormat('@');
        range.setValues(labels.map(l => [l.id, l.name]));
      }
    }
  } finally {
    lock.releaseLock();
  }
}

export function readTags(forceRefresh = false): TagsRead {
  if (!forceRefresh) {
    const cached = cacheGet<TagDef[]>(CACHE_KEYS.TAGS);
    if (cached) return { tags: cached, error: '' };
  }
  const read = loadGmailLabels();
  if (!read.labels) return { tags: [], error: read.error };
  try {
    followLabelRenames(read.labels);
  } catch (e) {
    // Ne bloque jamais l'affichage du planning.
    Logger.log('planner tags: label renames not applied: ' + (e instanceof Error ? e.message : String(e)));
  }
  const tags = read.labels.map(l => ({ name: l.name, color: l.backgroundColor || '', textColor: l.textColor || '' }));
  cacheSet(CACHE_KEYS.TAGS, tags);
  return { tags, error: '' };
}

export function getTagsList(forceRefresh = false): TagDef[] {
  return readTags(forceRefresh).tags;
}
