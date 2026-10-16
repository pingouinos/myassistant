/**
 * Lecture et écriture d'onglets entiers. Les onglets de gouvernance (Users,
 * ProjectRegistry, Members) ne font que quelques dizaines de lignes : on les
 * relit et réécrit en entier sous verrou plutôt que de gérer des lignes.
 */

type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

export function readRows(ss: Spreadsheet, name: string, width: number): unknown[][] {
  const sheet = ss.getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues();
}

/** Crée l'onglet avec ses en-têtes s'il manque ; complète les en-têtes d'un onglet existant. */
export function ensureSheet(ss: Spreadsheet, name: string, headers: string[]): GoogleAppsScript.Spreadsheet.Sheet {
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  return sheet;
}

export function writeRows(ss: Spreadsheet, name: string, headers: string[], rows: unknown[][]): void {
  const sheet = ensureSheet(ss, name, headers);
  const last = sheet.getLastRow();
  if (last > 1) sheet.getRange(2, 1, last - 1, headers.length).clearContent();
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

/** Verrou du script : partagé par tous les utilisateurs, même en exécution « en tant qu'utilisateur ». */
export function withLock<T>(fn: () => T): T {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}
