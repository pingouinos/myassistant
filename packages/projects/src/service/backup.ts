/**
 * Sauvegarde des classeurs : chaque nuit (ou à la demande), une copie du
 * classeur central et de chaque classeur projet dans un dossier daté, sous un
 * dossier de sauvegardes créé à côté du classeur central (ou choisi par
 * l'administrateur, de préférence hors du Drive partagé des originaux). Les N dernières
 * sauvegardes complètes sont gardées ; les plus anciennes vont à la corbeille
 * de Drive (récupérables 30 jours).
 *
 * Le déclencheur s'exécute en tant que l'administrateur qui l'a activé : un
 * administrateur de l'application est éditeur de tous les classeurs projet,
 * il peut donc tous les copier. Un seul déclencheur pour l'application : son
 * propriétaire est noté dans les propriétés du script, et un déclencheur
 * d'un autre compte se retire de lui-même.
 */

import { MEMBERS_SHEET, PROJECT_SHEETS } from '../model/schema';
import { RegistryEntry } from '../model/access';
import { adminRegistry, forgetProjectWorkbook, me } from './workspace';
import { withLock } from './sheets';
import { SCHEMA_VERSION, readSchemaVersion, upgradeWorkbook } from './upgrades';
import { refreshReadme } from './readme';

type Folder = GoogleAppsScript.Drive.Folder;
type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

export const BACKUP_TRIGGER_HANDLER = 'onBackupTimer';
export const BACKUP_FOLDER_NAME = 'MyAssistant_Sauvegardes';
export const MANIFEST_NAME = 'backup.json';
export const DEFAULT_KEEP = 14;
export const MAX_KEEP = 90;
/** Heure de la sauvegarde nocturne, dans le fuseau du script. */
export const BACKUP_HOUR = 2;
/** Marge sous les 6 minutes d'une exécution Apps Script : au-delà, les classeurs restants sont signalés. */
const TIME_BUDGET_MS = 4.5 * 60 * 1000;

const FOLDER_KEY = 'BACKUP_FOLDER_ID';
const KEEP_KEY = 'BACKUP_KEEP';
const OWNER_KEY = 'BACKUP_OWNER';
const LAST_KEY = 'BACKUP_LAST';

/** Onglets d'un classeur projet que la restauration remplace ; `Members` (et donc les partages Drive) n'est pas touché. */
const RESTORED_SHEETS = PROJECT_SHEETS.map(([name]) => name).filter(n => n !== MEMBERS_SHEET).concat(['_Meta']);

export interface BackupManifest {
  at: string;
  by: string;
  schemaVersion: number;
  complete: boolean;
  central: { id: string; name: string; copyId: string } | null;
  projects: Array<{ code: string; name: string; workbookId: string; copyId: string }>;
  errors: string[];
}

export interface BackupRun {
  at: string;
  by: string;
  complete: boolean;
  copied: number;
  errors: string[];
  folderUrl: string;
}

export interface BackupSet {
  id: string;
  at: string;
  url: string;
  complete: boolean;
  projects: Array<{ code: string; name: string }>;
}

export interface BackupStatus {
  /** Compte dont le déclencheur fait la sauvegarde nocturne, vide si elle est coupée. */
  owner: string;
  /** Le déclencheur est-il celui de la personne connectée ? */
  mine: boolean;
  keep: number;
  hour: number;
  folderUrl: string;
  folderName: string;
  last: BackupRun | null;
  sets: BackupSet[];
}

const props = (): GoogleAppsScript.Properties.Properties => PropertiesService.getScriptProperties();

export function normalizeKeep(value: unknown): number {
  const n = Math.round(Number(value));
  return isFinite(n) && n >= 1 ? Math.min(n, MAX_KEEP) : DEFAULT_KEEP;
}

function keepCount(): number {
  return normalizeKeep(props().getProperty(KEEP_KEY) || DEFAULT_KEEP);
}

function ownTriggers(): GoogleAppsScript.Script.Trigger[] {
  // getProjectTriggers ne renvoie que les déclencheurs de l'utilisateur courant.
  return ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === BACKUP_TRIGGER_HANDLER);
}

/** Dossier des sauvegardes : celui retenu s'il existe encore (même déplacé), sinon un nouveau à côté du classeur central. */
function backupFolder(centralId: string, create: boolean): Folder | null {
  const id = props().getProperty(FOLDER_KEY);
  if (id) {
    try {
      const folder = DriveApp.getFolderById(id);
      if (!folder.isTrashed()) return folder;
    } catch {
      // Supprimé ou plus accessible : on en crée un autre.
    }
  }
  if (!create) return null;
  const parents = DriveApp.getFileById(centralId).getParents();
  const parent = parents.hasNext() ? parents.next() : DriveApp.getRootFolder();
  // Un dossier du même nom déjà là (retour au dossier par défaut) est repris plutôt que doublé.
  const same = parent.getFoldersByName(BACKUP_FOLDER_NAME);
  let folder: Folder | null = null;
  while (same.hasNext() && !folder) {
    const f = same.next();
    if (!f.isTrashed()) folder = f;
  }
  if (!folder) folder = parent.createFolder(BACKUP_FOLDER_NAME);
  props().setProperty(FOLDER_KEY, folder.getId());
  return folder;
}

/** ID Drive d'un lien de dossier collé (…/folders/<id>…) ou d'un ID nu. */
export function folderIdFrom(value: unknown): string {
  const text = String(value || '').trim();
  const m = text.match(/\/folders\/([\w-]{10,})/) || text.match(/[?&]id=([\w-]{10,})/) || text.match(/^([\w-]{10,})$/);
  if (!m) throw new Error('Colle le lien d\'un dossier Google Drive (https://drive.google.com/drive/folders/…).');
  return m[1];
}

/**
 * Range les prochaines sauvegardes dans un autre dossier (lien collé), ou, lien
 * vide, revient au dossier créé à côté du classeur central. Les sauvegardes
 * déjà faites restent où elles sont. Réservé aux administrateurs de l'application.
 */
export function setBackupFolder(link: unknown): BackupStatus {
  adminRegistry();
  if (!String(link || '').trim()) {
    props().setProperty(FOLDER_KEY, '');
    return getBackupStatus();
  }
  const id = folderIdFrom(link);
  let folder: Folder;
  try {
    folder = DriveApp.getFolderById(id);
    if (folder.isTrashed()) throw new Error('dans la corbeille');
  } catch {
    throw new Error('Ce dossier ne s\'ouvre pas avec ton compte : vérifie le lien, ou qu\'il t\'est partagé en modification.');
  }
  props().setProperty(FOLDER_KEY, folder.getId());
  return getBackupStatus();
}

/** Ce que le dossier d'une sauvegarde dit d'elle (sa description), sans ouvrir le manifeste. */
function setInfo(folder: Folder): { at: string; complete: boolean } | null {
  try {
    const d = JSON.parse(folder.getDescription() || '') as { at?: unknown; complete?: unknown };
    return d && typeof d.at === 'string' ? { at: d.at, complete: !!d.complete } : null;
  } catch {
    return null;
  }
}

/** Sauvegardes du dossier, de la plus récente à la plus ancienne ; les dossiers posés là à la main sont ignorés. */
function listSets(root: Folder): Array<{ folder: Folder; at: string; complete: boolean }> {
  const out: Array<{ folder: Folder; at: string; complete: boolean; i: number }> = [];
  const it = root.getFolders();
  while (it.hasNext()) {
    const folder = it.next();
    if (folder.isTrashed()) continue;
    const info = setInfo(folder);
    if (info) out.push({ folder, ...info, i: out.length });
  }
  return out.sort((a, b) => (a.at === b.at ? b.i - a.i : a.at < b.at ? 1 : -1));
}

/**
 * Sauvegardes à mettre à la corbeille : on garde les `keep` plus récentes
 * complètes, et les incomplètes plus récentes qu'elles. Une sauvegarde ratée
 * chaque nuit ne chasse donc jamais les bonnes.
 */
export function setsToPrune<T extends { complete: boolean }>(sets: T[], keep: number): T[] {
  let complete = 0;
  const out: T[] = [];
  for (const s of sets) {
    if (complete >= keep) out.push(s);
    else if (s.complete) complete++;
  }
  return out;
}

function readManifest(folder: Folder): BackupManifest | null {
  const files = folder.getFilesByName(MANIFEST_NAME);
  if (!files.hasNext()) return null;
  try {
    return JSON.parse(files.next().getBlob().getDataAsString()) as BackupManifest;
  } catch {
    return null;
  }
}

function stamp(d: Date): string {
  return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm');
}

/** Copie le classeur central et tous les classeurs du registre ; réservé aux administrateurs de l'application. */
export function runBackup(): BackupRun {
  const started = Date.now();
  const { centralId, centralName, registry } = adminRegistry();
  const root = backupFolder(centralId, true) as Folder;
  const now = new Date();
  const set = root.createFolder(stamp(now));
  const manifest: BackupManifest = {
    at: now.toISOString(), by: me(), schemaVersion: SCHEMA_VERSION, complete: false, central: null, projects: [], errors: []
  };
  const copy = (id: string, name: string): string => DriveApp.getFileById(id).makeCopy(name, set).getId();
  try {
    manifest.central = { id: centralId, name: centralName, copyId: copy(centralId, centralName) };
  } catch (e) {
    manifest.errors.push(`Classeur central : ${(e as Error).message}`);
  }
  registry.forEach((entry: RegistryEntry) => {
    if (Date.now() - started > TIME_BUDGET_MS) {
      manifest.errors.push(`${entry.code} : pas sauvegardé, temps d'exécution écoulé.`);
      return;
    }
    try {
      const name = DriveApp.getFileById(entry.workbookId).getName();
      manifest.projects.push({ code: entry.code, name: entry.name, workbookId: entry.workbookId, copyId: copy(entry.workbookId, name) });
    } catch (e) {
      manifest.errors.push(`${entry.code} : ${(e as Error).message}`);
    }
  });
  manifest.complete = !manifest.errors.length;
  set.createFile(MANIFEST_NAME, JSON.stringify(manifest, null, 1), 'application/json');
  set.setDescription(JSON.stringify({ at: manifest.at, complete: manifest.complete }));
  setsToPrune(listSets(root), keepCount()).forEach(s => {
    try { s.folder.setTrashed(true); } catch (e) { manifest.errors.push(`Ancienne sauvegarde non supprimée : ${(e as Error).message}`); }
  });
  const run: BackupRun = {
    at: manifest.at, by: manifest.by, complete: manifest.complete,
    copied: manifest.projects.length + (manifest.central ? 1 : 0), errors: manifest.errors, folderUrl: set.getUrl()
  };
  props().setProperty(LAST_KEY, JSON.stringify(run));
  return run;
}

/** État de la sauvegarde et liste des sauvegardes gardées ; réservé aux administrateurs de l'application. */
export function getBackupStatus(): BackupStatus {
  const { centralId } = adminRegistry();
  const root = backupFolder(centralId, false);
  let last: BackupRun | null = null;
  try { last = JSON.parse(props().getProperty(LAST_KEY) || 'null') as BackupRun | null; } catch { /* illisible : ignoré */ }
  const sets: BackupSet[] = root ? listSets(root).map(s => {
    const m = readManifest(s.folder);
    return {
      id: s.folder.getId(), at: s.at, url: s.folder.getUrl(), complete: s.complete,
      projects: m ? m.projects.map(p => ({ code: p.code, name: p.name })) : []
    };
  }) : [];
  const owner = props().getProperty(OWNER_KEY) || '';
  return {
    owner, mine: !!owner && owner === me() && ownTriggers().length > 0,
    keep: keepCount(), hour: BACKUP_HOUR, folderUrl: root ? root.getUrl() : '', folderName: root ? root.getName() : '', last, sets
  };
}

/**
 * Active (au nom de la personne connectée) ou coupe la sauvegarde nocturne, et
 * règle le nombre de sauvegardes gardées. Activer depuis un autre compte
 * reprend la main : l'ancien déclencheur se retirera à son prochain passage.
 */
export function setBackupSchedule(enabled: boolean, keep?: unknown): BackupStatus {
  adminRegistry();
  if (keep !== undefined && keep !== null && keep !== '') props().setProperty(KEEP_KEY, String(normalizeKeep(keep)));
  ownTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  if (enabled) {
    ScriptApp.newTrigger(BACKUP_TRIGGER_HANDLER).timeBased().everyDays(1).atHour(BACKUP_HOUR).create();
    props().setProperty(OWNER_KEY, me());
  } else {
    props().setProperty(OWNER_KEY, '');
  }
  return getBackupStatus();
}

/**
 * Point d'entrée du déclencheur nocturne. Une erreur est relancée : Google
 * envoie alors son avis d'échec au propriétaire du déclencheur.
 */
export function backupTrigger(): void {
  if (props().getProperty(OWNER_KEY) !== me()) {
    // Un autre administrateur a repris la sauvegarde, ou elle a été coupée.
    ownTriggers().forEach(t => ScriptApp.deleteTrigger(t));
    return;
  }
  const run = runBackup();
  if (run.errors.length) throw new Error(`Sauvegarde incomplète : ${run.errors.join(' ; ')}`);
}

function copySheetContent(from: Spreadsheet, to: Spreadsheet, name: string): void {
  const source = from.getSheetByName(name);
  let target = to.getSheetByName(name);
  if (!source) {
    if (target) target.clearContents();
    return;
  }
  if (!target) {
    target = to.insertSheet(name);
    if (source.isSheetHidden()) target.hideSheet();
  }
  target.clearContents();
  const rows = source.getLastRow();
  const cols = source.getLastColumn();
  if (!rows || !cols) return;
  const range = source.getRange(1, 1, rows, cols);
  target.getRange(1, 1, rows, cols).setNumberFormats(range.getNumberFormats()).setValues(range.getValues());
}

export interface RestoreResult {
  code: string;
  at: string;
  /** Copie du classeur tel qu'il était juste avant la restauration. */
  beforeUrl: string;
  /** Étapes de mise à jour du modèle appliquées après coup (sauvegarde plus ancienne que l'appli). */
  upgraded: string[];
}

/**
 * Remet le contenu d'un projet tel qu'il était dans une sauvegarde : tâches,
 * tags, activité, versions, champs, réglages. Le classeur garde son ID, ses
 * partages et ses membres (l'onglet `Members` n'est pas touché). Son état
 * d'avant est d'abord copié dans le dossier des sauvegardes. Réservé aux
 * administrateurs de l'application.
 */
export function restoreProject(codeValue: unknown, setId: unknown): RestoreResult {
  const code = String(codeValue || '').trim().toUpperCase();
  const { centralId, registry } = adminRegistry();
  const entry = registry.find(r => r.code === code);
  if (!entry) throw new Error(`Projet « ${code} » inconnu.`);
  const root = backupFolder(centralId, false);
  let set: Folder | null = null;
  if (root) {
    try { set = DriveApp.getFolderById(String(setId || '')); } catch { set = null; }
  }
  const manifest = set ? readManifest(set) : null;
  if (!set || !manifest) throw new Error('Sauvegarde introuvable : recharge la liste des sauvegardes.');
  const saved = manifest.projects.find(p => p.code === code);
  if (!saved) throw new Error(`Le projet « ${code} » n'est pas dans la sauvegarde du ${stamp(new Date(manifest.at))}.`);
  if (saved.workbookId !== entry.workbookId) throw new Error(`Cette sauvegarde vient d'un autre classeur que celui du projet « ${code} » aujourd'hui.`);
  return withLock(entry.workbookId, () => {
    const live = SpreadsheetApp.openById(entry.workbookId);
    const copy = SpreadsheetApp.openById(saved.copyId);
    const file = DriveApp.getFileById(entry.workbookId);
    const before = file.makeCopy(`${file.getName()} (avant restauration ${stamp(new Date())})`, root as Folder);
    RESTORED_SHEETS.forEach(name => copySheetContent(copy, live, name));
    const upgraded = readSchemaVersion(live) < SCHEMA_VERSION ? upgradeWorkbook(live, entry) : [];
    // La description restaurée (onglet Settings) doit se retrouver dans l'onglet README.
    if (!upgraded.length) refreshReadme(live, entry);
    forgetProjectWorkbook(entry.workbookId);
    return { code, at: manifest.at, beforeUrl: before.getUrl(), upgraded };
  });
}
