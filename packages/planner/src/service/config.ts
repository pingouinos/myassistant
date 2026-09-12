/**
 * Gère la Google Sheet "active" (source de données courante) et les accès
 * par profil du projet actif.
 *
 * Corrige l'écart D-009 (DECISIONS.md) : `planner` lit/écrit désormais son
 * ID de classeur actif via `core/config` (`plannerSpreadsheetId`,
 * ScriptProperty `PLANNER_SPREADSHEET_ID`) au lieu d'une propriété locale
 * dupliquée — même mécanisme que `rag`/`backlog`. Ce qui RESTE local à ce
 * fichier (liste de membres, bascule d'une Sheet à l'autre à l'exécution)
 * n'a pas d'équivalent dans `core` : ce sont des concepts propres à
 * `planner` (onglet "Users", multi-projets), pas des `ScriptProperties`
 * partagées avec les deux autres modules.
 */

import { getConfig, setConfigValue, setConfigValues, invalidateConfigCache, CONFIG_FIELDS, getConfigValues, DriveIndex } from '@myassistant/core';
import type { ConfigFieldDescriptor } from '@myassistant/core';
import { CACHE_KEYS, cacheGet, cacheSet, clearAllCaches } from './cache';
import {
  assertHasAdministrator,
  deleteProjectMemberFromList,
  normalizeMemberEmail,
  parseProjectMemberRows,
  resolveProjectRole,
  roleCanAdminister,
  roleCanEdit,
  upsertProjectMemberList,
  type ProjectAccessMode,
  type ProjectMember,
  type ProjectMemberInput,
  type ProjectRole
} from './access';

const USERS_SHEET_NAME = 'Users';
const LEGACY_ADMINS_SHEET_NAME = 'Admins';
const USERS_HEADERS = ['Email', 'Role', 'Updated At', 'Updated By'];

interface ProjectAccessSnapshot {
  mode: ProjectAccessMode;
  source: 'none' | 'legacy' | 'users';
  members: ProjectMember[];
}

export interface ProjectAccessInfo {
  accessMode: ProjectAccessMode;
  members: ProjectMember[];
  currentUserEmail: string;
  currentUserRole: ProjectRole;
  canEdit: boolean;
  isAdmin: boolean;
}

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
  canEdit: boolean;
  currentUserRole: ProjectRole;
  currentUserEmail: string;
}

export function setActiveSpreadsheet(urlOrId: string): ActiveSheetInfo {
  const currentId = getActiveSpreadsheetId();
  if (currentId) {
    // Conserve la possibilité de réparer une ScriptProperty pointant vers
    // un classeur supprimé ou dont l'accès Drive a été retiré. Une ACL
    // accessible mais invalide, elle, continue d'échouer fermée.
    let currentWorkbookIsAccessible = false;
    try {
      SpreadsheetApp.openById(currentId);
      currentWorkbookIsAccessible = true;
    } catch { /* ID mort ou accès Drive retiré : la réparation reste permise. */ }
    if (currentWorkbookIsAccessible) assertIsAdmin();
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

  const role = getCurrentProjectRole(true);
  return {
    id,
    name: ss.getName(),
    url: ss.getUrl(),
    isAdmin: roleCanAdminister(role),
    canEdit: roleCanEdit(role),
    currentUserRole: role,
    currentUserEmail: getCurrentUserEmail()
  };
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
  canEdit: boolean;
  currentUserRole: ProjectRole;
  currentUserEmail: string;
}

export function getActiveProjectInfo(): ActiveProjectInfo {
  const id = getActiveSpreadsheetId();
  if (!id) {
    return {
      configured: false,
      id: null,
      name: null,
      url: null,
      isAdmin: true,
      canEdit: true,
      currentUserRole: 'admin',
      currentUserEmail: getCurrentUserEmail()
    };
  }

  let ss: GoogleAppsScript.Spreadsheet.Spreadsheet;
  try {
    ss = SpreadsheetApp.openById(id);
  } catch {
    return {
      configured: false,
      id: null,
      name: null,
      url: null,
      isAdmin: true,
      canEdit: true,
      currentUserRole: 'admin',
      currentUserEmail: getCurrentUserEmail()
    };
  }

  // La lecture des droits reste hors du catch d'ouverture : une feuille
  // Users invalide doit bloquer explicitement, jamais être confondue avec
  // un classeur absent puis retomber sur le mode ouvert.
  const role = getCurrentProjectRole(false);
  return {
    configured: true,
    id,
    name: ss.getName(),
    url: ss.getUrl(),
    isAdmin: roleCanAdminister(role),
    canEdit: roleCanEdit(role),
    currentUserRole: role,
    currentUserEmail: getCurrentUserEmail()
  };
}

function getProjectAccessSnapshot(forceRefresh = false): ProjectAccessSnapshot {
  if (!forceRefresh) {
    const cached = cacheGet<ProjectAccessSnapshot>(CACHE_KEYS.MEMBERS);
    if (cached) return cached;
  }

  const id = getActiveSpreadsheetId();
  if (!id) return { mode: 'open', source: 'none', members: [] };

  const ss = SpreadsheetApp.openById(id);
  const usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
  const legacySheet = ss.getSheetByName(LEGACY_ADMINS_SHEET_NAME);
  if (usersSheet && legacySheet) {
    throw new Error('Both Users and legacy Admins sheets exist. Resolve this ambiguous access configuration before continuing.');
  }

  let snapshot: ProjectAccessSnapshot;
  if (usersSheet) {
    const lastRow = usersSheet.getLastRow();
    if (lastRow < 1) throw new Error('The Users sheet has no header row. Access is blocked until it is repaired.');
    const values = usersSheet.getRange(1, 1, lastRow, USERS_HEADERS.length).getValues();
    const headers = values[0].map(value => String(value || '').trim().toLowerCase());
    const expected = USERS_HEADERS.map(value => value.toLowerCase());
    if (expected.some((header, index) => headers[index] !== header)) {
      throw new Error(`Invalid Users sheet headers. Expected: ${USERS_HEADERS.join(', ')}.`);
    }
    const members = parseProjectMemberRows(values.slice(1), false);
    assertHasAdministrator(members);
    snapshot = { mode: 'managed', source: 'users', members };
  } else if (legacySheet) {
    const lastRow = legacySheet.getLastRow();
    const rows = lastRow >= 2 ? legacySheet.getRange(2, 1, lastRow - 1, 1).getValues() : [];
    const members = parseProjectMemberRows(rows, true);
    snapshot = members.length
      ? { mode: 'managed', source: 'legacy', members }
      : { mode: 'open', source: 'legacy', members: [] };
  } else {
    snapshot = { mode: 'open', source: 'none', members: [] };
  }

  cacheSet(CACHE_KEYS.MEMBERS, snapshot, 300);
  return snapshot;
}

export function getCurrentProjectRole(forceRefresh = false): ProjectRole {
  const snapshot = getProjectAccessSnapshot(forceRefresh);
  return resolveProjectRole(snapshot.mode, snapshot.members, getCurrentUserEmail());
}

function accessInfo(snapshot: ProjectAccessSnapshot): ProjectAccessInfo {
  const currentUserEmail = getCurrentUserEmail();
  const currentUserRole = resolveProjectRole(snapshot.mode, snapshot.members, currentUserEmail);
  return {
    accessMode: snapshot.mode,
    members: snapshot.members,
    currentUserEmail,
    currentUserRole,
    canEdit: roleCanEdit(currentUserRole),
    isAdmin: roleCanAdminister(currentUserRole)
  };
}

/** Liste structurée réservée aux administrateurs de l'ACL courante. */
export function getProjectMembers(): ProjectAccessInfo {
  assertIsAdmin();
  return accessInfo(getProjectAccessSnapshot(false));
}

/** Compatibilité interne avec l'ancien modèle : dérive les seuls admins. */
export function getProjectAdmins(forceRefresh = false): string[] {
  return getProjectAccessSnapshot(forceRefresh).members
    .filter(member => member.role === 'admin')
    .map(member => member.email);
}

export function isCurrentUserAdmin(): boolean {
  return roleCanAdminister(getCurrentProjectRole(false));
}

export function canCurrentUserEdit(): boolean {
  return roleCanEdit(getCurrentProjectRole(false));
}

export function assertIsAdmin(): void {
  if (!isCurrentUserAdmin()) {
    throw new Error('Administrator access is required for this operation.');
  }
}

export function assertCanEdit(): void {
  if (!canCurrentUserEdit()) {
    throw new Error('Editor or administrator access is required for this operation.');
  }
}

function assertAdminForSnapshot(snapshot: ProjectAccessSnapshot, email: string): void {
  if (!roleCanAdminister(resolveProjectRole(snapshot.mode, snapshot.members, email))) {
    throw new Error('Administrator access is required for this operation.');
  }
}

function writeUsersHeader(sheet: GoogleAppsScript.Spreadsheet.Sheet): void {
  sheet.getRange(1, 1, 1, USERS_HEADERS.length)
    .setValues([USERS_HEADERS])
    .setFontWeight('bold')
    .setBackground('#f1f3f4');
  sheet.setFrozenRows(1);
}

/**
 * Transforme l'ancien onglet Admins en Users au premier changement. Sans
 * aucune ACL existante, initialise explicitement l'appelant comme premier
 * administrateur afin de ne jamais créer une feuille Users vide et bloquée.
 */
function ensureCanonicalUsersSheet(
  ss: GoogleAppsScript.Spreadsheet.Spreadsheet,
  snapshot: ProjectAccessSnapshot,
  actorEmail: string,
  timestamp: string
): { sheet: GoogleAppsScript.Spreadsheet.Sheet; members: ProjectMember[] } {
  let usersSheet = ss.getSheetByName(USERS_SHEET_NAME);
  const legacySheet = ss.getSheetByName(LEGACY_ADMINS_SHEET_NAME);
  if (usersSheet && legacySheet) {
    throw new Error('Both Users and legacy Admins sheets exist. Resolve this ambiguous access configuration before continuing.');
  }
  if (usersSheet) return { sheet: usersSheet, members: snapshot.members };

  if (!actorEmail) {
    throw new Error('Your Google account email is unavailable. Access control cannot be initialized safely.');
  }

  usersSheet = legacySheet || ss.insertSheet(USERS_SHEET_NAME);
  if (legacySheet) usersSheet.setName(USERS_SHEET_NAME);

  let members = snapshot.members.map(member => ({
    ...member,
    updatedAt: member.updatedAt || timestamp,
    updatedBy: member.updatedBy || actorEmail
  }));
  if (!members.length) {
    members = [{ email: actorEmail, role: 'admin', updatedAt: timestamp, updatedBy: actorEmail }];
  }
  assertHasAdministrator(members);

  usersSheet.clearContents();
  writeUsersHeader(usersSheet);
  usersSheet.getRange(2, 1, members.length, USERS_HEADERS.length)
    .setValues(members.map(member => [member.email, member.role, member.updatedAt, member.updatedBy]));
  usersSheet.autoResizeColumns(1, USERS_HEADERS.length);
  return { sheet: usersSheet, members };
}

function findMemberRow(sheet: GoogleAppsScript.Spreadsheet.Sheet, email: string): number | null {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return null;
  const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const index = values.findIndex(row => String(row[0] || '').trim().toLowerCase() === email);
  return index >= 0 ? index + 2 : null;
}

function cacheManagedMembers(members: ProjectMember[]): ProjectAccessSnapshot {
  const snapshot: ProjectAccessSnapshot = { mode: 'managed', source: 'users', members };
  cacheSet(CACHE_KEYS.MEMBERS, snapshot, 300);
  return snapshot;
}

/** Ajoute un membre ou modifie atomiquement son profil. */
export function upsertProjectMember(input: ProjectMemberInput): ProjectAccessInfo {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No active project configured.');

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const actorEmail = getCurrentUserEmail();
    const before = getProjectAccessSnapshot(true);
    assertAdminForSnapshot(before, actorEmail);
    const timestamp = new Date().toISOString();
    const ss = SpreadsheetApp.openById(id);
    const canonical = ensureCanonicalUsersSheet(ss, before, actorEmail, timestamp);
    const members = upsertProjectMemberList(canonical.members, input, timestamp, actorEmail);
    const email = normalizeMemberEmail(input.email);
    const member = members.find(candidate => candidate.email === email)!;
    const row = findMemberRow(canonical.sheet, email) || canonical.sheet.getLastRow() + 1;
    canonical.sheet.getRange(row, 1, 1, USERS_HEADERS.length)
      .setValues([[member.email, member.role, member.updatedAt, member.updatedBy]]);
    return accessInfo(cacheManagedMembers(members));
  } finally {
    lock.releaseLock();
  }
}

/** Supprime atomiquement un membre, sans jamais supprimer le dernier admin. */
export function deleteProjectMember(emailValue: unknown): ProjectAccessInfo {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No active project configured.');

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const actorEmail = getCurrentUserEmail();
    const before = getProjectAccessSnapshot(true);
    assertAdminForSnapshot(before, actorEmail);
    const timestamp = new Date().toISOString();
    const ss = SpreadsheetApp.openById(id);
    const canonical = ensureCanonicalUsersSheet(ss, before, actorEmail, timestamp);
    const email = normalizeMemberEmail(emailValue);
    const members = deleteProjectMemberFromList(canonical.members, email);
    const row = findMemberRow(canonical.sheet, email);
    if (row === null) throw new Error(`Project member "${email}" was not found.`);
    canonical.sheet.deleteRow(row);
    return accessInfo(cacheManagedMembers(members));
  } finally {
    lock.releaseLock();
  }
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
