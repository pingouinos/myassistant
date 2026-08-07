/**
 * Gère la Google Sheet "active" (source de données courante) et la liste
 * d'administrateurs du projet actif — porté depuis l'ancien
 * ProjectConfig.gs. `planner` garde volontairement CE mécanisme (pas
 * `@plm-toolkit/core`'s `getConfig()`) : c'est le seul module où
 * l'utilisateur bascule la source de données à l'exécution, pas à la
 * configuration du script — le référentiel partagé ne concerne pas
 * `planner` (ARCHITECTURE.md : "un projet y est une Sheet entière").
 *
 * ⚠️ Sécurité : ce réglage est global au déploiement. Voir le README pour
 * la note sur l'accès "Anyone, even anonymous" et la gestion d'admins.
 */

import { CACHE_KEYS, cacheGet, cacheSet, clearAllCaches } from './cache';

const ACTIVE_SHEET_PROPERTY = 'ACTIVE_SPREADSHEET_ID';
const ADMINS_SHEET_NAME = 'Admins';

let activeSpreadsheetIdMemo: string | null | undefined;

export function getActiveSpreadsheetId(): string | null {
  if (activeSpreadsheetIdMemo === undefined) {
    activeSpreadsheetIdMemo = PropertiesService.getScriptProperties().getProperty(ACTIVE_SHEET_PROPERTY) || null;
  }
  return activeSpreadsheetIdMemo;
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

  PropertiesService.getScriptProperties().setProperty(ACTIVE_SHEET_PROPERTY, id);
  activeSpreadsheetIdMemo = id;
  clearAllCaches();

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

  const ss = SpreadsheetApp.openById(id);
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
