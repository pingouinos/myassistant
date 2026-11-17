/**
 * Lecture et écriture d'onglets entiers. Les onglets de gouvernance (Users,
 * ProjectRegistry, Members) ne font que quelques dizaines de lignes : on les
 * relit et réécrit en entier sous verrou plutôt que de gérer des lignes.
 */

import { noteChange } from './revisions';

type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

/**
 * Lignes de données, colonnes rangées dans l'ordre de `headers` d'après la
 * ligne 1 : une colonne déplacée à la main reste lue au bon endroit, une
 * colonne absente se lit vide.
 */
export function readRows(ss: Spreadsheet, name: string, headers: string[]): unknown[][] {
  const sheet = ss.getSheetByName(name);
  if (!sheet) return [];
  // Une seule lecture, en-têtes compris : chaque appel à Sheets est un aller-retour.
  const values = sheet.getDataRange().getValues();
  if (values.length < 2) return [];
  const actual = values[0].map(h => String(h || '').trim());
  const idx = headers.map(h => actual.indexOf(h));
  return values.slice(1).map(r => idx.map(i => (i >= 0 ? r[i] : '')));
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

// --- Verrous par classeur ---------------------------------------------------------
// LockService n'a qu'un verrou par script, partagé par tous les utilisateurs et
// tous les projets : une écriture sur un projet faisait attendre tous les autres.
// Le verrou du script ne sert plus qu'à poser ou retirer, en quelques
// millisecondes, un bail nommé dans le cache du script ; c'est ce bail qui
// protège le classeur pendant l'écriture. Un bail dure au plus une exécution
// (6 minutes) : une exécution tuée en plein travail ne bloque son projet que
// jusque-là.

/** Clé du verrou du classeur central (utilisateurs et registre). */
export const CENTRAL_LOCK = 'central';

const LEASE_SECONDS = 360;
const WAIT_MS = 30000;
const held = new Set<string>();

const leaseKey = (key: string): string => 'projects:lock:' + key;

/** Pose le bail s'il est libre ou échu ; le verrou du script rend la vérification et la pose atomiques. */
function tryLease(key: string, token: string): boolean {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return false;
  try {
    const cache = CacheService.getScriptCache();
    const current = cache.get(leaseKey(key));
    if (current && Number(current.split('|')[1]) > Date.now()) return false;
    cache.put(leaseKey(key), token + '|' + (Date.now() + LEASE_SECONDS * 1000), LEASE_SECONDS);
    return true;
  } finally {
    lock.releaseLock();
  }
}

/** Retire le bail s'il est encore le sien : échu et repris par un autre, il n'est pas touché. */
function releaseLease(key: string, token: string): void {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return; // Il expirera de lui-même.
  try {
    const cache = CacheService.getScriptCache();
    const current = cache.get(leaseKey(key));
    if (current && current.split('|')[0] === token) cache.remove(leaseKey(key));
  } finally {
    lock.releaseLock();
  }
}

/**
 * Verrou nommé, en pratique l'ID du classeur à écrire : deux projets ne
 * s'attendent plus. Réentrant dans une même exécution (un appel sous verrou
 * peut en appeler un autre sur la même clé).
 */
export function withLock<T>(key: string, fn: () => T): T {
  if (held.has(key)) return fn();
  const token = Utilities.getUuid();
  let waited = 0;
  while (!tryLease(key, token)) {
    if (waited >= WAIT_MS) throw new Error('Ce projet est en cours de modification par quelqu\'un d\'autre : réessaie dans un instant.');
    const pause = 200 + Math.floor(Math.random() * 300);
    Utilities.sleep(pause);
    waited += pause;
  }
  held.add(key);
  try {
    const out = fn();
    // Les autres écrans ouverts sur ce projet verront « modifié par … » (revisions.ts).
    if (key !== CENTRAL_LOCK) noteChange(key);
    return out;
  } finally {
    held.delete(key);
    releaseLease(key, token);
  }
}
