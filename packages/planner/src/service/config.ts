/**
 * Gère la Google Sheet "active" (source de données courante) et la liste
 * d'administrateurs du projet actif.
 *
 * Corrige l'écart D-009 (DECISIONS.md) : `planner` lit/écrit désormais son
 * ID de classeur actif via `core/config` (`plannerSpreadsheetId`,
 * ScriptProperty `PLANNER_SPREADSHEET_ID`) au lieu d'une propriété locale
 * dupliquée — même mécanisme que `rag`/`backlog`. Ce qui RESTE local à ce
 * fichier (liste d'admins, bascule d'une Sheet à l'autre à l'exécution)
 * n'a pas d'équivalent dans `core` : ce sont des concepts propres à
 * `planner` (onglet "Admins", multi-projets), pas des `ScriptProperties`
 * partagées avec les deux autres modules.
 */

import { getConfig, setConfigValue, setConfigValues, invalidateConfigCache, CONFIG_FIELDS, getConfigValues, DriveIndex } from '@myassistant/core';
import type { ConfigFieldDescriptor } from '@myassistant/core';
import { CACHE_KEYS, cacheGet, cacheSet, clearAllCaches } from './cache';

const ADMINS_SHEET_NAME = 'Admins';

export function getActiveSpreadsheetId(): string | null {
  return getConfig().plannerSpreadsheetId || null;
}

function extractSpreadsheetId(urlOrId: string): string {
  const str = String(urlOrId || '').trim();
  const match = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(str);
  if (match) return match[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(str)) return str;
  throw new Error('Invalid Google Sheet URL or ID. Paste the full sheet URL (e.g. https://docs.google.com/spreadsheets/d/xxxxxxxx/edit).');
}

export interface ActiveSheetInfo {
  id: string;
  name: string;
  url: string;
  isAdmin: boolean;
  currentUserEmail: string;
}

export function setActiveSpreadsheet(urlOrId: string): ActiveSheetInfo {
  if (getActiveSpreadsheetId() && getProjectAdmins(false).length && !isCurrentUserAdmin()) {
    throw new Error('You do not have edit access to this project. Ask a project admin for access.');
  }

  const id = extractSpreadsheetId(urlOrId);

  let ss: GoogleAppsScript.Spreadsheet.Spreadsheet;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch {
    throw new Error('Could not open this Google Sheet. Check the URL and that you have access to it.');
  }

  setConfigValue('PLANNER_SPREADSHEET_ID', id);
  clearAllCaches(); // les caches en mémoire appartiennent à l'ancien projet actif

  return { id, name: ss.getName(), url: ss.getUrl(), isAdmin: isCurrentUserAdmin(), currentUserEmail: getCurrentUserEmail() };
}

export function getCurrentUserEmail(): string {
  try {
    return String(Session.getActiveUser().getEmail() || '').toLowerCase();
  } catch {
    return '';
  }
}

export interface ActiveProjectInfo {
  configured: boolean;
  id: string | null;
  name: string | null;
  url: string | null;
  isAdmin: boolean;
  currentUserEmail: string;
}

export function getActiveProjectInfo(): ActiveProjectInfo {
  const id = getActiveSpreadsheetId();
  if (!id) return { configured: false, id: null, name: null, url: null, isAdmin: true, currentUserEmail: getCurrentUserEmail() };

  try {
    const ss = SpreadsheetApp.openById(id);
    return {
      configured: true,
      id,
      name: ss.getName(),
      url: ss.getUrl(),
      isAdmin: isCurrentUserAdmin(),
      currentUserEmail: getCurrentUserEmail()
    };
  } catch {
    return { configured: false, id: null, name: null, url: null, isAdmin: true, currentUserEmail: getCurrentUserEmail() };
  }
}

export function getProjectAdmins(forceRefresh = false): string[] {
  if (!forceRefresh) {
    const cached = cacheGet<string[]>(CACHE_KEYS.ADMINS);
    if (cached) return cached;
  }

  const id = getActiveSpreadsheetId();
  if (!id) return [];

  // Le classeur actif enregistré peut avoir été supprimé/perdu son accès
  // entre-temps (ScriptProperty restée sur un ID mort) — sans ce catch,
  // ça remonte comme une exception Apps Script brute et bloque au passage
  // setActiveSpreadsheet (qui appelle cette fonction pour vérifier les
  // droits AVANT même d'ouvrir le nouveau classeur qu'on cherche à lier).
  // Un classeur inaccessible équivaut à "pas de liste d'admins" (même
  // sémantique qu'une liste vide : voir isCurrentUserAdmin).
  let ss: GoogleAppsScript.Spreadsheet.Spreadsheet;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch {
    return [];
  }
  const sheet = ss.getSheetByName(ADMINS_SHEET_NAME);
  if (!sheet) return [];

  const lastRow = sheet.getLastRow();
  const emails: string[] = [];
  if (lastRow >= 2) {
    const seen: Record<string, boolean> = {};
    sheet
      .getRange(2, 1, lastRow - 1, 1)
      .getValues()
      .forEach(row => {
        const email = String(row[0] || '').trim().toLowerCase();
        if (email && !seen[email]) {
          seen[email] = true;
          emails.push(email);
        }
      });
  }

  cacheSet(CACHE_KEYS.ADMINS, emails, 300);
  return emails;
}

export function isCurrentUserAdmin(): boolean {
  const admins = getProjectAdmins(false);
  if (!admins.length) return true;
  const email = getCurrentUserEmail();
  return !!email && admins.indexOf(email) !== -1;
}

export function assertIsAdmin(): void {
  if (!isCurrentUserAdmin()) {
    throw new Error('You do not have edit access to this project. Ask a project admin for access.');
  }
}

export function setProjectAdmins(emails: string[]): string[] {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No active project configured.');

  const currentAdmins = getProjectAdmins(false);
  if (currentAdmins.length && !isCurrentUserAdmin()) {
    throw new Error('You do not have edit access to this project. Ask a project admin for access.');
  }

  const normalized = (Array.isArray(emails) ? emails : [])
    .map(e => String(e || '').trim().toLowerCase())
    .filter((e, idx, arr) => e && arr.indexOf(e) === idx);

  const ss = SpreadsheetApp.openById(id);
  let sheet = ss.getSheetByName(ADMINS_SHEET_NAME);
  if (sheet) {
    sheet.clear();
  } else {
    sheet = ss.insertSheet(ADMINS_SHEET_NAME);
  }
  sheet.getRange(1, 1, 1, 1).setValues([['Email']]).setFontWeight('bold').setBackground('#f1f3f4');
  if (normalized.length) {
    sheet.getRange(2, 1, normalized.length, 1).setValues(normalized.map(e => [e]));
  }
  sheet.setFrozenRows(1);

  cacheSet(CACHE_KEYS.ADMINS, normalized, 300);
  return normalized;
}

/** Champs de configuration partagée pertinents pour `planner` (voir CONFIG_FIELDS dans core/config). */
export function getPlannerConfigFields(): ConfigFieldDescriptor[] {
  return CONFIG_FIELDS.filter(f => f.modules.includes('planner'));
}

/** Réservé aux administrateurs — les réglages partagés (IDs de classeurs, e-mail d'alerte...) affectent tout le déploiement. */
export function getSharedConfigValues(): Record<string, string> {
  assertIsAdmin();
  return getConfigValues();
}

export function setSharedConfigValues(values: Record<string, string>): Record<string, string> {
  assertIsAdmin();
  setConfigValues(values);
  return getConfigValues();
}

/** Retrouve les IDs de classeurs partagés publiés par l'installation de rag (ARCHITECTURE.md §3.8) — `null` si rag n'a encore rien publié. */
export function discoverSharedConfig(): Record<string, string> | null {
  assertIsAdmin();
  return DriveIndex.discoverSharedConfig();
}

export { getConfig, setConfigValue, invalidateConfigCache };
