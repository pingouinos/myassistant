/**
 * Page Administration : lecture et écriture des onglets `Users` et
 * `ProjectMembers` de MyAssistant_Data (règles dans admin-model.ts).
 * Les onglets sont créés à la première écriture ; absents, ils se lisent
 * comme vides. Chaque appel vérifie le rôle de l'utilisateur connecté côté
 * serveur : masquer un bouton n'est jamais une autorisation.
 */

import { getConfig } from '@myassistant/core';
import { loadGmailLabels } from './projects';
import {
  AppUser, ProjectMember, GlobalRole, ProjectRole, UserInput, MemberInput,
  USERS_SHEET, USERS_HEADERS, MEMBERS_SHEET, MEMBERS_HEADERS,
  parseUsers, parseMembers, userRow, memberRow, globalRoleOf, projectRoleOf,
  upsertUser, removeUser, upsertMember, removeMember
} from './admin-model';

export interface AdminProject {
  id: string;
  name: string;
  backgroundColor?: string;
  textColor?: string;
}

export interface AdminData {
  me: { email: string; globalRole: GlobalRole | 'none' };
  deployer: string;
  users: AppUser[];
  members: ProjectMember[];
  /** Projets dont l'utilisateur connecté peut gérer les membres. */
  projects: AdminProject[];
  /** Vide si les labels Gmail ont été lus ; sinon, quoi faire. */
  projectsError: string;
}

function deployer(): string {
  return String(Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
}

function me(): string {
  return String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
}

function spreadsheet(): GoogleAppsScript.Spreadsheet.Spreadsheet {
  const id = getConfig().dataSpreadsheetId;
  if (!id) throw new Error('MyAssistant_Data n\'est pas configuré : lance l\'installation dans les Réglages.');
  return SpreadsheetApp.openById(id);
}

function readRows(name: string, width: number): unknown[][] {
  const sheet = spreadsheet().getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(2, 1, sheet.getLastRow() - 1, width).getValues();
}

/** Réécrit tout l'onglet (quelques dizaines de lignes au plus) ; le crée avec ses en-têtes s'il manque. */
function writeRows(name: string, headers: string[], rows: unknown[][]): void {
  const ss = spreadsheet();
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  sheet.setFrozenRows(1);
  const last = sheet.getLastRow();
  if (last > 1) sheet.getRange(2, 1, last - 1, headers.length).clearContent();
  if (rows.length) sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
}

function readUsers(): AppUser[] {
  return parseUsers(readRows(USERS_SHEET, USERS_HEADERS.length));
}

function readMembers(): ProjectMember[] {
  return parseMembers(readRows(MEMBERS_SHEET, MEMBERS_HEADERS.length));
}

function withLock<T>(fn: () => T): T {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

function assertGlobalAdmin(users: AppUser[]): void {
  if (globalRoleOf(me(), deployer(), users) !== 'admin') throw new Error('Réservé aux administrateurs de l\'application.');
}

/** Membres des seuls projets que l'utilisateur connecté gère (tous pour un admin global). */
function visibleMembers(users: AppUser[], members: ProjectMember[]): ProjectMember[] {
  const email = me();
  const dep = deployer();
  if (globalRoleOf(email, dep, users) === 'admin') return members;
  return members.filter(m => projectRoleOf(email, dep, users, members, m.projectLabelId) === 'admin');
}

function assertCanManage(users: AppUser[], members: ProjectMember[], projectLabelId: string): void {
  if (projectRoleOf(me(), deployer(), users, members, projectLabelId) !== 'admin') {
    throw new Error('Réservé aux administrateurs de l\'application ou de ce projet.');
  }
}

/** Rôle de l'utilisateur connecté, pour afficher ou non le bouton Administration. */
export function adminAccess(): { email: string; globalRole: GlobalRole | 'none'; managesProjects: boolean } {
  const email = me();
  const users = readUsers();
  const globalRole = globalRoleOf(email, deployer(), users);
  const managesProjects = globalRole === 'admin' || (globalRole === 'member' && readMembers().some(m => m.email === email && m.role === 'admin'));
  return { email, globalRole, managesProjects };
}

export function getAdminData(): AdminData {
  const users = readUsers();
  const allMembers = readMembers();
  const email = me();
  const dep = deployer();
  const globalRole = globalRoleOf(email, dep, users);
  const canManage = (id: string): boolean => projectRoleOf(email, dep, users, allMembers, id) === 'admin';
  const managed = allMembers.filter(m => canManage(m.projectLabelId)).map(m => m.projectLabelId);
  if (globalRole !== 'admin' && !managed.length) throw new Error('Réservé aux administrateurs de l\'application ou d\'un projet.');
  const visible = globalRole === 'admin' ? allMembers : allMembers.filter(m => managed.indexOf(m.projectLabelId) >= 0);
  const read = loadGmailLabels();
  const labels = read.labels || [];
  const projects: AdminProject[] = labels.filter(l => globalRole === 'admin' || canManage(l.id))
    .map(l => ({ id: l.id, name: l.name, backgroundColor: l.backgroundColor, textColor: l.textColor }));
  // Un projet dont le label a disparu de Gmail reste visible par son dernier nom connu.
  visible.forEach(m => {
    if (!projects.some(p => p.id === m.projectLabelId)) projects.push({ id: m.projectLabelId, name: m.project || m.projectLabelId });
  });
  return {
    me: { email, globalRole },
    deployer: dep,
    // Un admin de projet voit les utilisateurs pour choisir les membres, sans pouvoir les modifier.
    users,
    members: visible.map(m => {
      const label = labels.find(l => l.id === m.projectLabelId);
      return label ? { ...m, project: label.name } : m;
    }),
    projects,
    projectsError: read.error
  };
}

export function saveUser(input: UserInput): AppUser[] {
  return withLock(() => {
    const users = readUsers();
    assertGlobalAdmin(users);
    const next = upsertUser(users, input, deployer(), new Date().toISOString(), me());
    writeRows(USERS_SHEET, USERS_HEADERS, next.map(userRow));
    return next;
  });
}

export function deleteUser(email: string): { users: AppUser[]; members: ProjectMember[] } {
  return withLock(() => {
    const users = readUsers();
    assertGlobalAdmin(users);
    const next = removeUser(users, readMembers(), email, deployer());
    writeRows(USERS_SHEET, USERS_HEADERS, next.users.map(userRow));
    writeRows(MEMBERS_SHEET, MEMBERS_HEADERS, next.members.map(memberRow));
    return next;
  });
}

export function saveProjectMember(input: MemberInput): ProjectMember[] {
  return withLock(() => {
    const users = readUsers();
    const members = readMembers();
    assertCanManage(users, members, String(input.projectLabelId || ''));
    const next = upsertMember(members, users, input, deployer(), new Date().toISOString(), me());
    writeRows(MEMBERS_SHEET, MEMBERS_HEADERS, next.map(memberRow));
    return visibleMembers(users, next);
  });
}

export function deleteProjectMember(projectLabelId: string, email: string): ProjectMember[] {
  return withLock(() => {
    const users = readUsers();
    const members = readMembers();
    assertCanManage(users, members, projectLabelId);
    const next = removeMember(members, projectLabelId, email);
    writeRows(MEMBERS_SHEET, MEMBERS_HEADERS, next.map(memberRow));
    return visibleMembers(users, next);
  });
}

export type { ProjectRole };
