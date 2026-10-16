/**
 * Lecture et écriture d'onglets entiers. Les onglets de gouvernance (Users,
 * ProjectRegistry, Members) ne font que quelques dizaines de lignes : on les
 * relit et réécrit en entier sous verrou plutôt que de gérer des lignes.
 */

type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

/**
 * Lignes de données, colonnes rangées dans l'ordre de `headers` d'après la
 * ligne 1 : une colonne déplacée à la main reste lue au bon endroit, une
 * colonne absente se lit vide.
 */
export function readRows(ss: Spreadsheet, name: string, headers: string[]): unknown[][] {
  const sheet = ss.getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const actual = readHeaders(ss, name) || [];
  const idx = headers.map(h => actual.indexOf(h));
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, actual.length).getValues();
  return values.map(r => idx.map(i => (i >= 0 ? r[i] : '')));
}

/**
 * Crée l'onglet avec ses en-têtes s'il manque. Sur un onglet existant,
 * n'ajoute à droite que les en-têtes absents : un en-tête renommé ou
 * réordonné à la main n'est jamais écrasé.
 */
export function ensureSheet(ss: Spreadsheet, name: string, headers: string[]): GoogleAppsScript.Spreadsheet.Sheet {
  const existing = ss.getSheetByName(name);
  const sheet = existing || ss.insertSheet(name);
  const width = sheet.getLastColumn();
  const have = width ? sheet.getRange(1, 1, 1, width).getValues()[0].map(h => String(h || '').trim()) : [];
  const missing = headers.filter(h => have.indexOf(h) === -1);
  if (missing.length) sheet.getRange(1, have.length + 1, 1, missing.length).setValues([missing]).setFontWeight('bold');
  if (!existing) sheet.setFrozenRows(1);
  return sheet;
}

/** En-têtes de la ligne 1, ou null si l'onglet n'existe pas. */
export function readHeaders(ss: Spreadsheet, name: string): string[] | null {
  const sheet = ss.getSheetByName(name);
  if (!sheet) return null;
  const width = sheet.getLastColumn();
  return width ? sheet.getRange(1, 1, 1, width).getValues()[0].map(h => String(h || '').trim()) : [];
}

/**
 * Réécrit les colonnes `headers` de l'onglet (créé ou complété au besoin).
 * Les autres colonnes, ajoutées à la main, ne sont pas touchées.
 */
export function writeRows(ss: Spreadsheet, name: string, headers: string[], rows: unknown[][]): void {
  const sheet = ensureSheet(ss, name, headers);
  const actual = readHeaders(ss, name) || [];
  const last = sheet.getLastRow();
  headers.forEach((h, k) => {
    const col = actual.indexOf(h) + 1;
    if (last > 1) sheet.getRange(2, col, last - 1, 1).clearContent();
    if (rows.length) sheet.getRange(2, col, rows.length, 1).setValues(rows.map(r => [r[k]]));
  });
}

let lockDepth = 0;

/**
 * Verrou du script : partagé par tous les utilisateurs, même en exécution
 * « en tant qu'utilisateur ». Réentrant dans une même exécution (un appel
 * sous verrou peut en appeler un autre).
 */
export function withLock<T>(fn: () => T): T {
  if (lockDepth > 0) return fn();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  lockDepth++;
  try {
    return fn();
  } finally {
    lockDepth--;
    lock.releaseLock();
  }
}
