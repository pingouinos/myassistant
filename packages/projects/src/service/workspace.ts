/**
 * Classeur central et classeurs projet (DECISIONS.md D-030).
 *
 * Tout s'exécute avec les droits Google de la personne connectée : un
 * classeur qu'elle ne peut pas ouvrir n'existe pas pour elle. Les règles
 * que Drive ne porte pas (admin de projet, utilisateur inactif) sont dans
 * model/access.ts et vérifiées ici, côté serveur, à chaque appel.
 */

import { Capacity, formatCapacity, mergeCapacity, parseCapacity } from '../model/capacity';
import { getConfig, openSpreadsheet, setConfigValue } from '@myassistant/core';
import {
  AppUser, Member, RegistryEntry, GlobalRole, ProjectRole, SharingChange, DriveRole, UserInput, MemberInput,
  parseUsers, parseMembers, parseRegistry, userRow, memberRow, registryRow,
  globalRoleOf, projectRoleOf, canEdit, canManage, bootstrapUsers, upsertUser, upsertMember, removeMember,
  sharingChanges, normalizeCode, nextProjectCode, normalizeEmail, driveRoleFor
} from '../model/access';
import {
  USERS_SHEET, USERS_HEADERS, REGISTRY_SHEET, REGISTRY_HEADERS, MEMBERS_SHEET, MEMBERS_HEADERS,
  PROJECT_SHEETS, PROJECT_WORKBOOK_PREFIX, CENTRAL_WORKBOOK_NAME, SETTINGS_SHEET, SETTINGS_HEADERS
} from '../model/schema';
import { WorkCalendar, formatWorkingDays, parseWorkingDays, workCalendar } from '../model/calendar';
import { CENTRAL_LOCK, ensureSheet, readRows, withLock, writeRows } from './sheets';
import { SCHEMA_VERSION, WorkbookCheck, checkWorkbook, readSchemaVersion, upgradeWorkbook } from './upgrades';
import { ProjectDescription, readDescription, refreshReadme } from './readme';
import { DESCRIPTION_KEY, README_LANG_KEY, README_SHEET, cleanDescription, readmeLang } from '../model/readme';
import { DATA_SCOPES, authorizationUrl, hasOpenedApp, isMailAuthError, mailAuthError, markAppOpened, requireMailAuthorization, sendInvitation, shareSilently } from './notify';
import { PROJECTS_FOLDER_KEY, openFolderLink, parentFolder, storedFolder } from './drive-folders';

type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

export interface ProjectSummary {
  code: string;
  name: string;
  color: string;
  role: ProjectRole;
}

export interface SessionInfo {
  email: string;
  globalRole: GlobalRole | 'none';
  /** Vide si l'app est prête ; sinon, ce qu'il manque. */
  setupError: string;
  /**
   * Ce que le bouton d'installation peut régler : `workbook`, aucun classeur
   * central n'est configuré (l'installation le crée ou en reprend un) ;
   * `users`, le classeur existe mais personne n'est encore administrateur.
   */
  setupStep: '' | 'workbook' | 'users';
  /** Avec `setupStep` : la personne connectée peut-elle installer (modifie le script, voir `canInstall`) ? */
  canInstall: boolean;
  projects: ProjectSummary[];
  /**
   * Projets du registre que Google refuse d'ouvrir pour ce compte, avec son message :
   * vide en temps normal. Sert à expliquer une liste vide (partage manquant, autre compte).
   */
  refused?: Array<{ code: string; error: string }>;
  /**
   * Lien de l'écran d'autorisation de Google quand ce compte n'a pas accordé
   * l'accès aux classeurs (case décochée au premier lancement) : rien ne peut s'ouvrir.
   */
  authUrl?: string;
}

export interface ProjectInfo extends ProjectSummary {
  workbookUrl: string;
  /** Jours travaillés, 1 = lundi … 7 = dimanche (D-032). */
  workingDays: number[];
  /** Classeur partagé en lecture à tout le domaine : n'importe qui l'ouvre en lecteur (D-036). */
  domainRead: boolean;
  /** Capacité en % des personnes qui ne sont pas à 100 % sur le projet (vue « Charge », model/capacity.ts). */
  capacity: Capacity;
  /** Liste des membres, seulement pour un admin du projet. */
  members: Member[];
}

export function me(): string {
  return String(Session.getActiveUser().getEmail() || '').trim().toLowerCase();
}

export const NO_CENTRAL_ACCESS = 'Tu n\'as pas accès au classeur central (liste des utilisateurs et des projets). '
  + 'Demande à un administrateur de l\'application de t\'ajouter comme utilisateur ; si c\'est déjà fait, '
  + 'qu\'il clique « Réparer les accès » dans Administration › Utilisateurs.';
export const MISSING_CONSENT = 'Ton compte n\'a pas autorisé MyAssistant à ouvrir les classeurs Google Sheets et Google Drive '
  + '(une case a sans doute été décochée sur l\'écran d\'autorisation de Google). Clique sur « Autoriser l\'accès », '
  + 'coche toutes les cases (« Tout sélectionner »), puis recharge la page.';
const NO_CENTRAL = 'Application pas encore installée : il lui faut un classeur central (utilisateurs et liste des projets).';

function central(): Spreadsheet {
  const id = getConfig().dataSpreadsheetId;
  if (!id) throw new Error(NO_CENTRAL);
  try {
    return openSpreadsheet(id);
  } catch (e) {
    throw new Error(centralAccessError(id, e));
  }
}

/**
 * Pourquoi le classeur central ne s'ouvre pas. Le message de Google et le compte
 * connecté sont donnés tels quels : « pas accès » couvrait aussi une autorisation
 * refusée ou un autre compte Google ouvert dans le navigateur, impossibles à
 * distinguer sans eux. Si Drive voit le fichier, ce n'est pas un partage manquant.
 */
function centralAccessError(id: string, e: unknown): string {
  const google = String((e as Error)?.message || e || '').trim();
  let sharedInDrive = false;
  try {
    DriveApp.getFileById(id).getName();
    sharedInDrive = true;
  } catch { /* pas partagé, ou Drive refusé aussi */ }
  const who = `Compte connecté : ${me() || 'inconnu'}.`;
  Logger.log(`Classeur central ${id} refusé à ${me()} (Drive le voit : ${sharedInDrive}) : ${google}`);
  if (sharedInDrive) {
    return 'Le classeur central t\'est bien partagé, mais Google refuse de l\'ouvrir. ' + who
      + ' Recharge la page et accepte toutes les autorisations demandées ; si rien ne change, transmets ce message à l\'administrateur. '
      + `(Google : ${google})`;
  }
  return NO_CENTRAL_ACCESS + ' ' + who + ' Si ce n\'est pas le compte qui a été invité, ouvre l\'application dans une fenêtre privée avec le bon compte. '
    + `(Google : ${google})`;
}

const readUsers = (ss: Spreadsheet): AppUser[] => parseUsers(readRows(ss, USERS_SHEET, USERS_HEADERS));
const readRegistry = (ss: Spreadsheet): RegistryEntry[] => parseRegistry(readRows(ss, REGISTRY_SHEET, REGISTRY_HEADERS));
const readMembers = (ss: Spreadsheet): Member[] => parseMembers(readRows(ss, MEMBERS_SHEET, MEMBERS_HEADERS));

// --- Cache des lectures de gouvernance -------------------------------------------
// Chaque appel relisait le classeur central (utilisateurs, registre) puis les
// membres et la version du classeur projet : une dizaine d'allers-retours avant
// le moindre travail. Ces onglets changent rarement : ils sont gardés dix
// minutes dans le cache du script, oubliés à chaque écriture depuis l'app, et
// relus pour de bon avant de refuser quoi que ce soit (projet inconnu, aucun
// rôle). Le partage Drive reste vérifié à chaque appel par l'ouverture du classeur.

// Seule une retouche à la main dans le classeur (un rôle baissé) attend la fin de ce délai.
const CACHE_SECONDS = 600;
const centralKey = (): string => 'projects:central:v1:' + getConfig().dataSpreadsheetId;
const workbookKey = (id: string): string => 'projects:wb:v1:' + id;

function cacheGet<T>(key: string): T | null {
  try {
    const hit = CacheService.getScriptCache().get(key);
    return hit ? (JSON.parse(hit) as T) : null;
  } catch {
    return null;
  }
}

function cachePut(key: string, value: unknown): void {
  try {
    CacheService.getScriptCache().put(key, JSON.stringify(value), CACHE_SECONDS);
  } catch {
    // Trop gros pour le cache (100 Ko) : on relira, c'est tout.
  }
}

function cacheRemove(key: string): void {
  try {
    CacheService.getScriptCache().remove(key);
  } catch {
    // Le cache expirera de lui-même.
  }
}

interface CentralData { users: AppUser[]; registry: RegistryEntry[] }

function centralData(fresh: boolean): CentralData {
  if (!fresh) {
    const hit = cacheGet<CentralData>(centralKey());
    if (hit) return hit;
  }
  const c = central();
  const data = { users: readUsers(c), registry: readRegistry(c) };
  cachePut(centralKey(), data);
  return data;
}

function forgetCentral(): void {
  cacheRemove(centralKey());
}

interface WorkbookData { members: Member[]; version: number; workingDays: number[]; domainRead?: boolean; capacity?: Capacity }

const WORKING_DAYS_KEY = 'workingDays';
const DOMAIN_READ_KEY = 'domainRead';
const CAPACITY_KEY = 'capacity';

function readSettings(ss: Spreadsheet): unknown[][] {
  return readRows(ss, SETTINGS_SHEET, SETTINGS_HEADERS).filter(r => String(r[0] || '').trim());
}

const setting = (rows: unknown[][], key: string): unknown[] | undefined => rows.find(r => String(r[0]).trim() === key);

function readWorkingDays(ss: Spreadsheet, rows = readSettings(ss)): number[] {
  const row = setting(rows, WORKING_DAYS_KEY);
  return parseWorkingDays(row ? row[1] : '');
}

function readDomainRead(ss: Spreadsheet, rows = readSettings(ss)): boolean {
  const row = setting(rows, DOMAIN_READ_KEY);
  return !!row && String(row[1]).trim() === '1';
}

function readCapacity(ss: Spreadsheet, rows = readSettings(ss)): Capacity {
  const row = setting(rows, CAPACITY_KEY);
  return parseCapacity(row ? row[1] : '');
}

function workbookData(ss: Spreadsheet, fresh: boolean): WorkbookData {
  const key = workbookKey(ss.getId());
  if (!fresh) {
    const hit = cacheGet<WorkbookData>(key);
    if (hit) return hit;
  }
  // Les réglages sont lus une fois pour les trois valeurs qu'on y prend.
  const settings = readSettings(ss);
  const data = { members: readMembers(ss), version: readSchemaVersion(ss), workingDays: readWorkingDays(ss, settings), domainRead: readDomainRead(ss, settings), capacity: readCapacity(ss, settings) };
  cachePut(key, data);
  return data;
}

function forgetWorkbook(id: string): void {
  cacheRemove(workbookKey(id));
}

function assertGlobalAdmin(users: AppUser[]): void {
  if (globalRoleOf(me(), users) !== 'admin') throw new Error('Réservé aux administrateurs de l\'application.');
}

const NOT_INSTALLER = 'Seul l\'administrateur qui a déployé l\'application peut l\'installer.';

/**
 * Avant qu'il y ait un administrateur global, seule une personne qui peut
 * modifier le projet Apps Script (celle qui l'a déployé) peut installer :
 * sinon le premier venu sur l'URL deviendrait administrateur. Échoue fermé :
 * un script que Drive ne laisse pas ouvrir, c'est non.
 */
export function canInstall(): boolean {
  try {
    // Comparé par nom : FILE_ORGANIZER (Drive partagé) manque aux types @types/google-apps-script.
    const access = String(DriveApp.getFileById(ScriptApp.getScriptId()).getAccess(me()));
    return ['OWNER', 'ORGANIZER', 'FILE_ORGANIZER', 'EDIT'].indexOf(access) >= 0;
  } catch {
    return false;
  }
}

/** ID Google d'un lien de classeur collé (…/d/<id>/edit…) ou d'un ID nu. */
export function spreadsheetIdFrom(value: unknown): string {
  const text = String(value || '').trim();
  const m = text.match(/\/d\/([\w-]{20,})/) || text.match(/^([\w-]{20,})$/);
  if (!m) throw new Error('Colle le lien d\'un Google Sheet (https://docs.google.com/spreadsheets/d/…).');
  return m[1];
}

/**
 * Le classeur central à installer : celui déjà configuré, sinon celui dont on
 * colle le lien (par ex. créé vide dans le Drive partagé, puisque les classeurs
 * projet seront créés dans le même dossier), sinon un nouveau dans « Mon Drive ».
 */
function centralForInstall(source: unknown): { ss: Spreadsheet; created: boolean } {
  if (getConfig(true).dataSpreadsheetId) return { ss: central(), created: false };
  if (!canInstall()) throw new Error(NOT_INSTALLER);
  if (String(source || '').trim()) {
    const id = spreadsheetIdFrom(source);
    try {
      return { ss: openSpreadsheet(id), created: false };
    } catch {
      throw new Error('Ce classeur ne s\'ouvre pas avec ton compte : vérifie le lien, ou qu\'il t\'est partagé en écriture.');
    }
  }
  return { ss: SpreadsheetApp.create(CENTRAL_WORKBOOK_NAME), created: true };
}

/**
 * Prépare le classeur central, en le créant s'il n'est pas encore configuré,
 * et retient son ID dans les propriétés du script : plus rien à saisir à la
 * main. La première personne qui l'installe devient administrateur global ;
 * ensuite, seul un administrateur global peut relancer.
 */
export function install(source?: unknown): SessionInfo {
  withLock(CENTRAL_LOCK, () => {
    const { ss, created } = centralForInstall(source);
    const users = readUsers(ss);
    if (users.length) assertGlobalAdmin(users);
    else if (!canInstall()) throw new Error(NOT_INSTALLER);
    ensureSheet(ss, USERS_SHEET, USERS_HEADERS);
    ensureSheet(ss, REGISTRY_SHEET, REGISTRY_HEADERS);
    if (created) ss.getSheets().filter(sh => sh.getName() !== USERS_SHEET && sh.getName() !== REGISTRY_SHEET).forEach(sh => ss.deleteSheet(sh));
    const next = bootstrapUsers(users, me(), new Date().toISOString());
    if (next !== users) writeRows(ss, USERS_SHEET, USERS_HEADERS, next.map(userRow));
    if (getConfig().dataSpreadsheetId !== ss.getId()) setConfigValue('DATA_SPREADSHEET_ID', ss.getId());
  });
  forgetCentral();
  forgetProjects();
  return session();
}

/** Qui est connecté et quels projets il peut ouvrir (mis en cache une demi-heure par utilisateur). */
export function session(): SessionInfo {
  const email = me();
  let users: AppUser[];
  let registry: RegistryEntry[];
  if (!getConfig().dataSpreadsheetId) return { email, globalRole: 'none', setupError: NO_CENTRAL, setupStep: 'workbook', canInstall: canInstall(), projects: [] };
  // Avant tout classeur : sans l'accès accordé, chacun serait refusé avec un message de Google
  // qui fait croire à un partage manquant.
  const authUrl = authorizationUrl(DATA_SCOPES);
  if (authUrl) return { email, globalRole: 'none', setupError: MISSING_CONSENT, setupStep: '', canInstall: false, projects: [], authUrl };
  try {
    let data = centralData(false);
    // Un compte absent du cache (ajouté il y a moins de dix minutes) est relu avant d'être refusé.
    if (globalRoleOf(email, data.users) === 'none') data = centralData(true);
    users = data.users;
    registry = data.registry;
  } catch (e) {
    return { email, globalRole: 'none', setupError: (e as Error).message, setupStep: '', canInstall: false, projects: [] };
  }
  if (!users.length) return { email, globalRole: 'none', setupError: 'Application pas encore installée.', setupStep: 'users', canInstall: canInstall(), projects: [] };
  const globalRole = globalRoleOf(email, users);
  const notUser = { email, globalRole, setupError: 'Ton compte n\'est pas (ou plus) un utilisateur actif de l\'application.', setupStep: '' as const, canInstall: false, projects: [] };
  if (globalRole === 'none' && users.some(u => u.email === email)) return notUser;
  // Une personne non inscrite ne voit que les projets lisibles par tout le domaine (D-036).
  const { projects, refused } = myProjects(users, registry);
  if (globalRole === 'none' && !projects.length) return notUser;
  // Les invitations suivantes de cette personne seront courtes.
  markAppOpened(email);
  const out: SessionInfo = { email, globalRole, setupError: '', setupStep: '', canInstall: false, projects };
  // Seulement pour expliquer une liste vide : le registre est déjà lisible par tout utilisateur.
  if (!projects.length && refused.length) out.refused = refused;
  return out;
}

const CACHE_KEY = 'projects:mine:v2';
/**
 * La liste « mes projets » est en cache par utilisateur, mais c'est un admin
 * qui la change (projet créé, membre ajouté) : chaque changement pose un
 * nouveau tampon dans le cache du script, et une liste d'un autre tampon est
 * recalculée. Sinon la personne qu'on vient d'ajouter ne voit rien pendant cinq minutes.
 */
const GENERATION_KEY = 'projects:generation:v1';

function generation(): string {
  try {
    return CacheService.getScriptCache().get(GENERATION_KEY) || '';
  } catch {
    return '';
  }
}

function forgetProjects(): void {
  try {
    CacheService.getScriptCache().put(GENERATION_KEY, String(Date.now()) + Math.random().toString(36).slice(2, 6), 21600);
  } catch {
    // Sans cache du script, on oublie au moins sa propre liste.
  }
  CacheService.getUserCache().remove(CACHE_KEY);
}

/** Ouvre chaque classeur du registre : ceux que Drive refuse, ou où l'on n'a aucun rôle, sont ignorés. */
function myProjects(users: AppUser[], registry: RegistryEntry[]): { projects: ProjectSummary[]; refused: Array<{ code: string; error: string }> } {
  const cache = CacheService.getUserCache();
  const gen = generation();
  const hit = cache.get(CACHE_KEY);
  if (hit) {
    const cached = JSON.parse(hit) as { gen: string; projects: ProjectSummary[] };
    if (cached && cached.gen === gen && Array.isArray(cached.projects) && cached.projects.length) return { projects: cached.projects, refused: [] };
  }
  const email = me();
  const out: ProjectSummary[] = [];
  const refused: Array<{ code: string; error: string }> = [];
  for (const entry of registry) {
    if (entry.status !== 'active') continue;
    let wb: WorkbookData;
    try {
      wb = workbookData(openSpreadsheet(entry.workbookId), false);
    } catch (e) {
      refused.push({ code: entry.code, error: String((e as Error)?.message || e || '') });
      continue;
    }
    const role = projectRoleOf(email, users, wb.members, !!wb.domainRead);
    if (role !== 'none') out.push({ code: entry.code, name: entry.name, color: entry.color, role });
  }
  out.sort((a, b) => a.name.localeCompare(b.name));
  // Une liste vide n'est pas gardée : un partage qui arrive juste après doit se voir au rechargement.
  // Une demi-heure : chaque changement fait depuis l'app (projet, membre) la périme aussitôt,
  // et la recalculer ouvre tous les classeurs du registre, l'ouverture la plus lente de l'appli.
  if (out.length) cache.put(CACHE_KEY, JSON.stringify({ gen, projects: out }), 1800);
  else if (refused.length) Logger.log(`Aucun projet pour ${email} ; refusés : ${refused.map(r => r.code + ' (' + r.error + ')').join(' ; ')}`);
  return { projects: out, refused };
}

export interface OpenedProject {
  entry: RegistryEntry;
  ss: Spreadsheet;
  users: AppUser[];
  members: Member[];
  role: ProjectRole;
  workingDays: number[];
  domainRead: boolean;
  capacity: Capacity;
}

/** Calendrier du projet, pour compter durées et décalages (model/calendar.ts). */
export const calendarOf = (p: OpenedProject): WorkCalendar => workCalendar(p.workingDays);

/** Ouvre un projet pour la personne connectée ; échoue fermé si elle n'y a aucun rôle. */
export function openProject(codeValue: unknown, fresh = false): OpenedProject {
  const code = normalizeCode(codeValue);
  let { users, registry } = centralData(fresh);
  let entry = registry.find(r => r.code === code);
  if (!entry && !fresh) {
    ({ users, registry } = centralData(true));
    entry = registry.find(r => r.code === code);
  }
  if (!entry) throw new Error(`Projet « ${code} » inconnu.`);
  let ss: Spreadsheet;
  try {
    ss = openSpreadsheet(entry.workbookId);
  } catch {
    throw new Error(`Tu n'as pas accès au projet « ${entry.name} ».`);
  }
  let wb = workbookData(ss, fresh);
  let role = projectRoleOf(me(), users, wb.members, !!wb.domainRead);
  if (role === 'none' && !fresh) {
    // Relu avant de refuser : le cache peut dater d'avant l'ajout de la personne.
    users = centralData(true).users;
    wb = workbookData(ss, true);
    role = projectRoleOf(me(), users, wb.members, !!wb.domainRead);
  }
  if (role === 'none') throw new Error(`Tu n'es pas membre du projet « ${entry.name} ».`);
  // Un lecteur ne peut pas écrire : son classeur sera mis à jour par le prochain éditeur ou depuis l'Administration.
  if (canEdit(role) && wb.version < SCHEMA_VERSION) {
    withLock(entry.workbookId, () => upgradeWorkbook(ss, entry));
    forgetWorkbook(entry.workbookId);
  }
  // `workingDays` absent d'un cache écrit avant D-032 : lundi-vendredi.
  return { entry, ss, users, members: wb.members, role, workingDays: parseWorkingDays(wb.workingDays), domainRead: !!wb.domainRead, capacity: parseCapacity(wb.capacity || {}) };
}

export function info(p: OpenedProject): ProjectInfo {
  return {
    code: p.entry.code,
    name: p.entry.name,
    color: p.entry.color,
    role: p.role,
    workbookUrl: p.ss.getUrl(),
    workingDays: p.workingDays,
    domainRead: p.domainRead,
    capacity: p.capacity,
    members: canManage(p.role) ? p.members : []
  };
}

export function getProject(code: unknown): ProjectInfo {
  return info(openProject(code));
}

export interface ProjectInput {
  /** Vide : numéro automatique PRJ-00001… */
  code?: unknown;
  name: unknown;
  color?: unknown;
  /** Lien d'un dossier Drive pour ce projet seulement ; vide : le dossier par défaut des projets. */
  folder?: unknown;
}

/**
 * Crée le classeur d'un projet dans le dossier donné pour lui, sinon dans le
 * dossier par défaut des projets (Paramètres), à défaut à côté du classeur central (même dossier, donc
 * même Drive partagé), l'inscrit au registre, et fait de son créateur
 * le premier admin du projet. Réservé aux administrateurs globaux.
 */
export function createProject(input: ProjectInput): ProjectInfo {
  // Code vide : PRJ-00001, PRJ-00002…, numéroté une fois le registre lu.
  const given = String(input.code || '').trim() ? normalizeCode(input.code) : '';
  const name = String(input.name || '').trim();
  if (!name) throw new Error('Donne un nom au projet.');
  // Dossier propre à ce projet : vérifié avant de créer quoi que ce soit.
  const ownFolder = String(input.folder || '').trim() ? openFolderLink(input.folder) : null;
  const result = withLock(CENTRAL_LOCK, () => {
    const c = central();
    const users = readUsers(c);
    assertGlobalAdmin(users);
    const registry = readRegistry(c);
    const code = given || nextProjectCode(registry.map(r => r.code));
    if (registry.some(r => r.code === code)) throw new Error(`Le code « ${code} » est déjà pris.`);

    const ss = SpreadsheetApp.create(PROJECT_WORKBOOK_PREFIX + code);
    const folder = ownFolder || projectsFolder(c.getId());
    if (folder) DriveApp.getFileById(ss.getId()).moveTo(folder);
    upgradeWorkbook(ss, { code, name });
    const blankFirst = ss.getSheets().find(s => s.getName() !== '_Meta' && s.getName() !== README_SHEET && PROJECT_SHEETS.every(([n]) => n !== s.getName()));
    if (blankFirst) ss.deleteSheet(blankFirst);

    const now = new Date().toISOString();
    const by = me();
    writeRows(ss, MEMBERS_SHEET, MEMBERS_HEADERS, [memberRow({ email: by, role: 'admin', updatedAt: now, updatedBy: by })]);
    const entry: RegistryEntry = {
      code, name, color: String(input.color || '').trim(), status: 'active',
      workbookId: ss.getId(), gmailLabelId: '', createdAt: now, createdBy: by
    };
    writeRows(c, REGISTRY_SHEET, REGISTRY_HEADERS, registry.concat([entry]).map(registryRow));
    forgetCentral();
    // Les autres admins globaux voient tous les projets : Drive doit le leur permettre.
    users.filter(u => u.active && u.role === 'admin' && u.email !== by).forEach(u => shareSilently(ss.getId(), u.email, 'writer'));
    return { entry, ss, users, members: readMembers(ss), role: 'admin' as ProjectRole, workingDays: parseWorkingDays(''), domainRead: false, capacity: {} };
  });
  forgetProjects();
  return info(result);
}

export interface ProjectIdentityInput { name?: unknown; color?: unknown }

/**
 * Renomme un projet ou change sa couleur, dans le registre du classeur central :
 * réservé aux administrateurs globaux, seuls à pouvoir l'écrire. Le code ne
 * change pas : il sert de clé dans les liens envoyés (`?projet=CODE`), le
 * préfixe « [CODE] » des Google Tasks et le nom du classeur, qui ne contient
 * donc pas le nom du projet et n'a pas à être renommé.
 */
export function saveProjectIdentity(codeValue: unknown, input: ProjectIdentityInput): ProjectInfo {
  const code = normalizeCode(codeValue);
  withLock(CENTRAL_LOCK, () => {
    const c = central();
    assertGlobalAdmin(readUsers(c));
    const registry = readRegistry(c);
    const entry = registry.find(r => r.code === code);
    if (!entry) throw new Error(`Projet « ${code} » inconnu.`);
    if (input.name !== undefined) {
      const name = String(input.name || '').trim();
      if (!name) throw new Error('Donne un nom au projet.');
      entry.name = name;
    }
    if (input.color !== undefined) entry.color = String(input.color || '').trim();
    writeRows(c, REGISTRY_SHEET, REGISTRY_HEADERS, registry.map(registryRow));
    forgetCentral();
  });
  forgetProjects();
  refreshReadmeOf(code);
  return getProject(code);
}

/**
 * Réécrit l'onglet README du projet après un changement qui y figure (nom,
 * tags, champs). Sans effet pour qui ne peut pas écrire dans le classeur ;
 * un échec ne fait pas échouer le changement lui-même, déjà enregistré.
 */
export function refreshReadmeOf(code: unknown): void {
  try {
    const p = openProject(code);
    if (!canEdit(p.role)) return;
    withLock(p.entry.workbookId, () => refreshReadme(p.ss, p.entry));
  } catch (e) {
    console.warn(`README du projet ${String(code)} non mis à jour : ${(e as Error).message}`);
  }
}

/** Description du projet (onglet Settings), lisible par tout membre : elle est aussi dans l'onglet README. */
export function getProjectDescription(code: unknown): ProjectDescription {
  return readDescription(openProject(code).ss);
}

/**
 * Pose ou retire les partages Drive, sans l'e-mail générique de Google (l'invitation
 * de l'app le remplace) ; en cas de refus de Google, rien n'est écrit dans `Members`.
 */
function applySharing(fileId: string, changes: SharingChange[]): void {
  if (!changes.length) return;
  const file = DriveApp.getFileById(fileId);
  for (const ch of changes) {
    if (ch.to === 'editor') {
      try { file.removeViewer(ch.email); } catch { /* n'était pas lecteur */ }
      shareSilently(fileId, ch.email, 'writer');
    } else {
      try { file.removeEditor(ch.email); } catch { /* n'était pas éditeur */ }
      if (ch.to === 'viewer') shareSilently(fileId, ch.email, 'reader');
      else {
        try { file.removeViewer(ch.email); } catch { /* n'était pas lecteur */ }
      }
    }
  }
}

export interface ProjectSettingsInput {
  workingDays?: number[];
  domainRead?: boolean;
  /** Description libre, reprise en tête de l'onglet README (model/readme.ts). */
  description?: string;
  /** Langue de l'onglet README : celle de l'appli de l'admin qui enregistre la description. */
  lang?: string;
  /** Capacités à changer, { clé de la personne: % } ; vide ou 100 = retour au défaut (model/capacity.ts). */
  capacity?: Record<string, unknown>;
}

const DOMAIN_READ_ADMIN = 'Ouvrir un projet à tout le domaine est réservé aux administrateurs de l\'application.';

/**
 * Accès général « Toute personne du domaine disposant du lien », en lecture, ou
 * retour à « Restreint ». Les partages nominatifs restent ; aucun e-mail n'est envoyé.
 */
function setDomainSharing(fileId: string, on: boolean, what: string): void {
  try {
    const file = DriveApp.getFileById(fileId);
    if (on) file.setSharing(DriveApp.Access.DOMAIN_WITH_LINK, DriveApp.Permission.VIEW);
    else file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  } catch (e) {
    throw new Error(`Google refuse de changer le partage ${what} : ${(e as Error).message} `
      + '(un compte hors domaine d\'entreprise, ou un Drive partagé qui interdit l\'accès aux non-membres ?).');
  }
}

/**
 * Le classeur central (utilisateurs, registre) doit être lisible par tout le domaine
 * tant qu'un projet l'est : une personne non inscrite y lit la liste des projets.
 */
function syncCentralDomainSharing(registry: RegistryEntry[], exceptCode: string, on: boolean): void {
  const needed = on || registry.some(r => {
    if (r.code === exceptCode || r.status !== 'active') return false;
    try {
      return !!workbookData(openSpreadsheet(r.workbookId), true).domainRead;
    } catch {
      return false;
    }
  });
  setDomainSharing(getConfig().dataSpreadsheetId, needed, 'du classeur central');
}

/** Réglages du projet (jours travaillés, lecture par le domaine), réservés à ses administrateurs. */
export function saveProjectSettings(code: unknown, input: ProjectSettingsInput): ProjectInfo {
  return withLock(openProject(code).entry.workbookId, () => {
    const p = openProject(code, true);
    if (!canManage(p.role)) throw new Error('Réservé aux administrateurs de ce projet.');
    const rows = readSettings(p.ss);
    if (input.workingDays !== undefined) {
      const days = (input.workingDays || []).map(Number).filter(d => d >= 1 && d <= 7);
      if (!days.length) throw new Error('Choisis au moins un jour travaillé.');
      const kept = rows.filter(r => String(r[0]).trim() !== WORKING_DAYS_KEY);
      writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, kept.concat([[WORKING_DAYS_KEY, formatWorkingDays(days)]]));
    }
    if (input.capacity && typeof input.capacity === 'object') {
      const next = formatCapacity(mergeCapacity(readCapacity(p.ss), input.capacity));
      const kept = readSettings(p.ss).filter(r => String(r[0]).trim() !== CAPACITY_KEY);
      writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, kept.concat(next ? [[CAPACITY_KEY, next]] : []));
    }
    if (input.domainRead !== undefined && !!input.domainRead !== p.domainRead) {
      if (globalRoleOf(me(), p.users) !== 'admin') throw new Error(DOMAIN_READ_ADMIN);
      const on = !!input.domainRead;
      // Partages d'abord : si Google refuse, le réglage n'est pas écrit.
      setDomainSharing(p.entry.workbookId, on, 'du classeur du projet');
      try {
        syncCentralDomainSharing(centralData(true).registry, p.entry.code, on);
      } catch (e) {
        // Le projet sans le classeur central ne servirait à rien : on revient en arrière.
        try { setDomainSharing(p.entry.workbookId, !on, 'du classeur du projet'); } catch { /* l'erreur d'origine prime */ }
        throw e;
      }
      const kept = readSettings(p.ss).filter(r => String(r[0]).trim() !== DOMAIN_READ_KEY);
      writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, kept.concat(on ? [[DOMAIN_READ_KEY, '1']] : []));
      forgetProjects();
    }
    if (input.description !== undefined) {
      const text = cleanDescription(input.description);
      const kept = readSettings(p.ss).filter(r => [DESCRIPTION_KEY, README_LANG_KEY].indexOf(String(r[0]).trim()) < 0);
      writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, kept.concat(text ? [[DESCRIPTION_KEY, text]] : [], [[README_LANG_KEY, readmeLang(input.lang)]]));
    }
    // Description, jours travaillés : tous figurent dans l'onglet README.
    refreshReadme(p.ss, p.entry);
    forgetWorkbook(p.entry.workbookId);
    return info(openProject(code, true));
  });
}

function changeMembers(code: unknown, change: (p: OpenedProject, now: string) => Member[]): Member[] {
  return withLock(openProject(code).entry.workbookId, () => {
    const p = openProject(code, true);
    if (!canManage(p.role)) throw new Error('Réservé aux administrateurs de ce projet.');
    const next = change(p, new Date().toISOString());
    applySharing(p.entry.workbookId, sharingChanges(p.members, next));
    writeRows(p.ss, MEMBERS_SHEET, MEMBERS_HEADERS, next.map(memberRow));
    forgetWorkbook(p.entry.workbookId);
    forgetProjects();
    return next;
  });
}

export interface MemberSaveInput extends MemberInput {
  /** Nouveau membre seulement : lui envoyer l'invitation de l'app (projet, rôle, lien). */
  notify?: boolean;
}

export const INVITATION_FAILED = 'Membre inscrit, mais l\'e-mail d\'invitation n\'est pas parti : ';

export function saveMember(code: unknown, input: MemberSaveInput): Member[] {
  let invite: { name: string; code: string; color: string; byName: string } | null = null;
  const next = changeMembers(code, (p, now) => {
    const email = normalizeEmail(input.email);
    if (input.notify && !p.members.some(m => m.email === email)) {
      // Sans l'accord d'envoyer des e-mails, rien n'est inscrit : la personne autorise puis recommence.
      requireMailAuthorization();
      const byUser = p.users.find(u => u.email === me());
      invite = { name: p.entry.name, code: p.entry.code, color: p.entry.color, byName: (byUser && byUser.name) || '' };
    }
    return upsertMember(p.members, p.users, input, now, me());
  });
  ensureCentralAccess(normalizeEmail(input.email));
  const project = invite as { name: string; code: string; color: string; byName: string } | null;
  if (project) {
    const added = next.find(m => m.email === normalizeEmail(input.email)) as Member;
    try {
      sendInvitation({
        to: added.email, projectCode: project.code, projectName: project.name, role: added.role, by: me(), byName: project.byName, projectColor: project.color, appUrl: appUrl(),
        returning: hasOpenedApp(added.email)
      });
    } catch (e) {
      throw new Error(INVITATION_FAILED + (isMailAuthError(e) ? mailAuthError(appUrl()) : (e as Error)).message);
    }
  }
  return next;
}

/** Adresse de l'appli (`…/exec`), vide hors webapp. */
export function appUrl(): string {
  try {
    return ScriptApp.getService().getUrl() || '';
  } catch {
    return '';
  }
}

export function deleteMember(code: unknown, email: unknown): Member[] {
  return changeMembers(code, p => removeMember(p.members, email));
}

/** Utilisateurs de l'application : pour un admin global, ou un admin de projet qui choisit des membres. */
export function listUsers(): AppUser[] {
  // Même cache que la session : l'écran Utilisateurs ne rouvre plus le classeur central.
  let users = centralData(false).users;
  if (globalRoleOf(me(), users) === 'none') users = centralData(true).users;
  if (globalRoleOf(me(), users) === 'none') throw new Error('Réservé aux utilisateurs de l\'application.');
  return users;
}

/**
 * Ajoute ou modifie un utilisateur. Le classeur central lui est partagé en
 * lecture (en écriture pour un admin global) : il doit pouvoir lire la liste
 * des utilisateurs et le registre des projets.
 */
export function saveUser(input: UserInput): AppUser[] {
  return withLock(CENTRAL_LOCK, () => {
    const c = central();
    const users = readUsers(c);
    assertGlobalAdmin(users);
    const next = upsertUser(users, input, new Date().toISOString(), me());
    const saved = next.find(u => u.email === normalizeEmail(input.email)) as AppUser;
    const file = DriveApp.getFileById(c.getId());
    if (saved.role === 'admin') {
      try { file.removeViewer(saved.email); } catch { /* n'était pas lecteur */ }
    } else {
      try { file.removeEditor(saved.email); } catch { /* n'était pas éditeur */ }
    }
    shareSilently(c.getId(), saved.email, centralAccessFor(saved));
    writeRows(c, USERS_SHEET, USERS_HEADERS, next.map(userRow));
    forgetCentral();
    const before = users.find(u => u.email === saved.email);
    const wasAdmin = !!(before && before.active && before.role === 'admin');
    const isAdmin = saved.active && saved.role === 'admin';
    if (wasAdmin !== isAdmin) syncAdminAccess(c, saved.email, isAdmin);
    forgetProjects();
    return next;
  });
}

const centralAccessFor = (u: AppUser): 'reader' | 'writer' => (u.role === 'admin' ? 'writer' : 'reader');

/** Le partage Drive de `email` sur `fileId` couvre-t-il déjà `access` ? */
function hasAccess(fileId: string, email: string, access: 'reader' | 'writer'): boolean {
  try {
    const p = String(DriveApp.getFileById(fileId).getAccess(email));
    if (p === 'OWNER' || p === 'ORGANIZER' || p === 'FILE_ORGANIZER' || p === 'EDIT') return true;
    return access === 'reader' && (p === 'VIEW' || p === 'COMMENT');
  } catch {
    return false;
  }
}

/**
 * Un membre qu'on ajoute à un projet doit aussi pouvoir lire le classeur central
 * (sinon l'app lui répond qu'il n'y a pas accès) : partage posé s'il manque, par
 * qui le peut (un admin de l'application). Un admin de projet qui ne le peut pas
 * n'est pas bloqué : « Réparer les accès » rattrapera.
 */
function ensureCentralAccess(email: string): void {
  try {
    const id = getConfig().dataSpreadsheetId;
    const user = centralData(false).users.find(u => u.email === email && u.active);
    if (!user || hasAccess(id, email, centralAccessFor(user))) return;
    shareSilently(id, email, centralAccessFor(user));
  } catch (e) {
    Logger.log(`Classeur central non partagé à ${email} : ${(e as Error).message}`);
  }
}

export interface AccessRepair {
  /** Partages ajoutés, « e-mail → classeur (rôle) ». */
  fixed: string[];
  /** Partages que Google a refusés. */
  errors: string[];
}

/**
 * Pose les partages Drive qui manquent : le classeur central pour chaque
 * utilisateur actif, chaque classeur projet pour ses membres (et les admins de
 * l'application). N'enlève jamais rien. Utile quand un utilisateur a été ajouté
 * à la main dans l'onglet Users, ou quand un partage a été retiré dans Drive.
 */
export function repairAccess(): AccessRepair {
  return withLock(CENTRAL_LOCK, () => {
    const c = central();
    const users = readUsers(c);
    assertGlobalAdmin(users);
    const out: AccessRepair = { fixed: [], errors: [] };
    const active = users.filter(u => u.active);
    const ensure = (fileId: string, label: string, email: string, access: 'reader' | 'writer'): void => {
      if (email === me() || hasAccess(fileId, email, access)) return;
      try {
        shareSilently(fileId, email, access);
        out.fixed.push(`${email} → ${label} (${access === 'writer' ? 'éditeur' : 'lecteur'})`);
      } catch (e) {
        out.errors.push(`${email} → ${label} : ${(e as Error).message}`);
      }
    };
    for (const u of active) ensure(c.getId(), c.getName(), u.email, centralAccessFor(u));
    for (const entry of readRegistry(c)) {
      if (entry.status !== 'active') continue;
      let members: Member[];
      try {
        members = readMembers(openSpreadsheet(entry.workbookId));
      } catch (e) {
        out.errors.push(`${entry.code} : ${(e as Error).message}`);
        continue;
      }
      for (const u of active) {
        const m = members.find(x => x.email === u.email);
        const role: DriveRole | null = u.role === 'admin' ? 'editor' : m ? driveRoleFor(m.role) : null;
        if (role) ensure(entry.workbookId, entry.code, u.email, role === 'editor' ? 'writer' : 'reader');
      }
    }
    forgetCentral();
    forgetProjects();
    return out;
  });
}

/**
 * Un admin global voit tous les projets : il devient éditeur de chaque
 * classeur. Celui qui ne l'est plus garde seulement l'accès que lui donne son
 * rôle de membre. Un classeur que l'on ne peut pas partager est laissé tel quel.
 */
function syncAdminAccess(c: Spreadsheet, email: string, isAdmin: boolean): void {
  for (const entry of readRegistry(c)) {
    try {
      const member = readMembers(openSpreadsheet(entry.workbookId)).find(m => m.email === email);
      const to: DriveRole | null = isAdmin ? 'editor' : member ? driveRoleFor(member.role) : null;
      applySharing(entry.workbookId, [{ email, to }]);
    } catch (e) {
      Logger.log(`Partage de ${entry.code} pour ${email} non modifié : ${(e as Error).message}`);
    }
  }
}

/**
 * Classeur central et registre, pour un administrateur de l'application
 * seulement : la sauvegarde et la restauration (service/backup.ts) passent par là.
 */
export function adminRegistry(): { centralId: string; centralName: string; registry: RegistryEntry[] } {
  const c = central();
  assertGlobalAdmin(readUsers(c));
  return { centralId: c.getId(), centralName: c.getName(), registry: readRegistry(c) };
}

/** Dossier des nouveaux classeurs projet : celui choisi s'il s'ouvre encore, sinon celui du classeur central. */
function projectsFolder(centralId: string): GoogleAppsScript.Drive.Folder | null {
  return storedFolder(PROJECTS_FOLDER_KEY) || parentFolder(centralId);
}

export interface ProjectsFolderInfo {
  /** Dossier où le prochain projet sera créé (vide si inconnu). */
  url: string;
  name: string;
  /** Un dossier a été choisi dans l'administration (sinon : celui du classeur central). */
  custom: boolean;
  /** Le dossier choisi ne s'ouvre plus avec ce compte : retour au dossier du classeur central. */
  lost: boolean;
}

/** Où les nouveaux projets sont créés ; réservé aux administrateurs de l'application. */
export function getProjectsFolder(): ProjectsFolderInfo {
  const { centralId } = adminRegistry();
  const chosen = storedFolder(PROJECTS_FOLDER_KEY);
  const lost = !chosen && !!PropertiesService.getScriptProperties().getProperty(PROJECTS_FOLDER_KEY);
  const folder = chosen || parentFolder(centralId);
  return { url: folder ? folder.getUrl() : '', name: folder ? folder.getName() : '', custom: !!chosen, lost };
}

/**
 * Crée les prochains classeurs projet dans un autre dossier (lien collé), ou,
 * lien vide, revient au dossier du classeur central. Les classeurs existants
 * ne bougent pas. Réservé aux administrateurs de l'application.
 */
export function setProjectsFolder(link: unknown): ProjectsFolderInfo {
  adminRegistry();
  const props = PropertiesService.getScriptProperties();
  if (!String(link || '').trim()) props.setProperty(PROJECTS_FOLDER_KEY, '');
  else props.setProperty(PROJECTS_FOLDER_KEY, openFolderLink(link).getId());
  return getProjectsFolder();
}

/** Oublie ce que le cache sait d'un classeur projet réécrit en dehors de l'app (restauration). */
export function forgetProjectWorkbook(workbookId: string): void {
  forgetWorkbook(workbookId);
  forgetProjects();
}

export interface ProjectCheck extends Partial<WorkbookCheck> {
  code: string;
  name: string;
  /** Vide si le classeur a pu être ouvert. */
  error: string;
  /** Étapes appliquées (mise à jour seulement). */
  applied?: string[];
}

/** État du modèle de chaque classeur projet ; avec `apply`, met à jour ceux qui sont en retard. Réservé aux admins globaux. */
export function checkWorkbooks(apply: boolean): { schemaVersion: number; projects: ProjectCheck[] } {
  const c = central();
  assertGlobalAdmin(readUsers(c));
  const projects = readRegistry(c).map(entry => {
    const base = { code: entry.code, name: entry.name };
    let ss: Spreadsheet;
    try {
      ss = openSpreadsheet(entry.workbookId);
    } catch {
      return { ...base, error: 'Classeur inaccessible avec ton compte.' };
    }
    try {
      const applied = apply ? withLock(ss.getId(), () => upgradeWorkbook(ss, entry)) : undefined;
      if (apply) forgetWorkbook(entry.workbookId);
      return { ...base, error: '', ...checkWorkbook(ss), applied };
    } catch (e) {
      return { ...base, error: (e as Error).message };
    }
  });
  return { schemaVersion: SCHEMA_VERSION, projects };
}

/** Nom affiché de chaque utilisateur inscrit (cache de dix minutes), pour la présence. */
export function userNames(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    centralData(false).users.forEach(u => { if (u.name) out[u.email] = u.name; });
  } catch {
    // Sans classeur central lisible : les e-mails servent de noms.
  }
  return out;
}
