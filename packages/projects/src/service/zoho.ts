/**
 * Synchro à sens unique vers Zoho Projects (DECISIONS.md D-038).
 *
 * - Connexion : chacun déclare un « Self Client » dans la console d'API de
 *   Zoho et colle ici son Client ID, son secret et un code d'autorisation ;
 *   le jeton de rafraîchissement obtenu reste dans SES propriétés
 *   utilisateur Apps Script, jamais dans un classeur.
 * - Lien : un admin du projet choisit le portail et le projet Zoho (onglet
 *   Settings du classeur projet).
 * - Envoi : un éditeur du projet connecté à Zoho pousse les tâches ; le plan
 *   est calculé par model/zoho-sync.ts, l'état poussé tenu dans l'onglet
 *   ZohoSync (écrit au fil de l'envoi : une exécution coupée reprend où elle
 *   en était au lieu de dupliquer).
 * - Option nocturne : un déclencheur propre à la personne pousse chaque nuit
 *   les projets qu'elle a cochés.
 *
 * API Zoho Projects « restapi » (formulaires, dates MM-JJ-AAAA), limitée à
 * 200 appels par 2 minutes : les appels sont espacés, et l'envoi s'arrête
 * avant la limite des 6 minutes d'Apps Script en disant ce qui reste.
 */

import { canEdit, canManage } from '../model/access';
import { SETTINGS_HEADERS, SETTINGS_SHEET, ZOHO_SYNC_SHEET } from '../model/schema';
import { toPayload } from '../model/task';
import {
  ZOHO_SYNC_HEADERS, ZohoContext, ZohoOp, ZohoStatus, ZohoSyncRow, applyOp, opLabel, planZohoPush, rowsFromSheet, rowsToSheet, zohoDefaultStatus
} from '../model/zoho-sync';
import { OpenedProject, me, openProject } from './workspace';
import { readRows, withLock, writeRows } from './sheets';
import { tasksRepo } from './tasks';

const AUTH_KEY = 'ZOHO_AUTH';
const NIGHTLY_KEY = 'ZOHO_NIGHTLY';
const TOKEN_CACHE_KEY = 'ZOHO_ACCESS_TOKEN';
export const ZOHO_TRIGGER_HANDLER = 'onZohoTimer';
const ZOHO_HOUR = 3;

const PORTAL_KEY = 'zohoPortal';
const PROJECT_KEY = 'zohoProject';
const PROJECT_NAME_KEY = 'zohoProjectName';
const LAST_KEY = 'zohoLast';

/** Centres de données de Zoho : le domaine des comptes et de l'API en dépend. */
export const ZOHO_DCS = ['eu', 'com', 'in', 'com.au', 'jp', 'ca', 'uk', 'sa', 'com.cn'];
/** Portée à saisir dans la console de Zoho pour générer le code. */
export const ZOHO_SCOPES = 'ZohoProjects.portals.READ,ZohoProjects.projects.READ,ZohoProjects.tasks.ALL,ZohoProjects.users.READ';

/** Écart entre deux appels : 200 par 2 minutes au plus. */
const CALL_GAP_MS = 650;
/** Temps d'un envoi, sous les 6 minutes d'une exécution Apps Script. */
const PUSH_BUDGET_MS = 270000;
/** L'état poussé est écrit toutes les N opérations, en plus de la fin. */
const SAVE_EVERY = 15;

interface ZohoAuth {
  dc: string;
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}

export interface ZohoConnectInput {
  dc: string;
  clientId: string;
  clientSecret: string;
  code: string;
}

export interface ZohoLink {
  portalId: string;
  projectId: string;
  name: string;
}

export interface ZohoPushResult {
  at: string;
  by: string;
  created: number;
  updated: number;
  deleted: number;
  statuses: number;
  links: number;
  /** Opérations restantes quand l'envoi s'est arrêté faute de temps (0 : tout est passé). */
  remaining: number;
  errors: string[];
  unknownOwners: string[];
}

export interface ZohoInfo {
  connected: boolean;
  dc: string;
  dcs: string[];
  scopes: string;
  link: ZohoLink | null;
  canLink: boolean;
  canPush: boolean;
  nightly: boolean;
  last: ZohoPushResult | null;
}

export interface ZohoTarget {
  portalId: string;
  portalName: string;
  projectId: string;
  name: string;
}

// --- Connexion ---------------------------------------------------------------------

const props = () => PropertiesService.getUserProperties();

function readAuth(): ZohoAuth | null {
  try {
    const a = JSON.parse(props().getProperty(AUTH_KEY) || 'null');
    return a && a.refreshToken ? a : null;
  } catch {
    return null;
  }
}

function needAuth(): ZohoAuth {
  const a = readAuth();
  if (!a) throw new Error('Connecte d\'abord ton compte Zoho (menu du projet › Zoho Projects).');
  return a;
}

function tokenRequest(dc: string, payload: Record<string, string>): { access_token?: string; refresh_token?: string; expires_in?: number; error?: string } {
  const res = UrlFetchApp.fetch(`https://accounts.zoho.${dc}/oauth/v2/token`, { method: 'post', payload, muteHttpExceptions: true });
  let body: { access_token?: string; refresh_token?: string; expires_in?: number; error?: string } = {};
  try {
    body = JSON.parse(res.getContentText() || '{}');
  } catch {
    body = { error: 'HTTP ' + res.getResponseCode() };
  }
  if (res.getResponseCode() >= 400 && !body.error) body.error = 'HTTP ' + res.getResponseCode();
  return body;
}

export function connectZoho(input: ZohoConnectInput): ZohoInfo {
  const dc = ZOHO_DCS.indexOf(String(input.dc || '').trim()) >= 0 ? String(input.dc).trim() : '';
  const clientId = String(input.clientId || '').trim();
  const clientSecret = String(input.clientSecret || '').trim();
  const code = String(input.code || '').trim();
  if (!dc || !clientId || !clientSecret || !code) throw new Error('Renseigne le centre de données, le Client ID, le Client Secret et le code.');
  const body = tokenRequest(dc, { code, client_id: clientId, client_secret: clientSecret, grant_type: 'authorization_code' });
  if (!body.refresh_token) {
    const why = body.error === 'invalid_code' ? 'code expiré ou déjà utilisé : génères-en un nouveau' : body.error === 'invalid_client' ? 'Client ID ou secret incorrect, ou mauvais centre de données' : body.error || 'réponse inattendue';
    throw new Error('Zoho a refusé la connexion (' + why + ').');
  }
  props().setProperty(AUTH_KEY, JSON.stringify({ dc, clientId, clientSecret, refreshToken: body.refresh_token }));
  if (body.access_token) CacheService.getUserCache().put(TOKEN_CACHE_KEY, body.access_token, Math.max(60, Math.min(3300, (body.expires_in || 3600) - 300)));
  return { ...emptyInfo(), connected: true, dc };
}

export function disconnectZoho(): void {
  props().deleteProperty(AUTH_KEY);
  CacheService.getUserCache().remove(TOKEN_CACHE_KEY);
}

function accessToken(auth: ZohoAuth, fresh = false): string {
  const cache = CacheService.getUserCache();
  const cached = fresh ? null : cache.get(TOKEN_CACHE_KEY);
  if (cached) return cached;
  const body = tokenRequest(auth.dc, { refresh_token: auth.refreshToken, client_id: auth.clientId, client_secret: auth.clientSecret, grant_type: 'refresh_token' });
  if (!body.access_token) throw new Error('Connexion à Zoho expirée ou révoquée (' + (body.error || 'pas de jeton') + ') : reconnecte ton compte Zoho.');
  cache.put(TOKEN_CACHE_KEY, body.access_token, Math.max(60, Math.min(3300, (body.expires_in || 3600) - 300)));
  return body.access_token;
}

// --- Appels à l'API -------------------------------------------------------------------

let lastCall = 0;

class ZohoStop extends Error {}

type Json = Record<string, unknown>;

function query(params: Record<string, string>): string {
  const q = Object.keys(params).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k])).join('&');
  return q ? '?' + q : '';
}

function errorText(code: number, text: string): string {
  try {
    const body = JSON.parse(text);
    const e = body.error || body;
    if (e && (e.message || e.title)) return String(e.message || e.title) + (e.code ? ' [' + e.code + ']' : '');
  } catch {
    // corps non JSON
  }
  return 'HTTP ' + code + (text ? ' : ' + text.slice(0, 200) : '');
}

function call(auth: ZohoAuth, method: 'get' | 'post' | 'delete', path: string, params: Record<string, string> = {}): Json {
  const wait = lastCall + CALL_GAP_MS - Date.now();
  if (wait > 0) Utilities.sleep(wait);
  const url = `https://projectsapi.zoho.${auth.dc}/restapi${path}` + (method === 'post' ? '' : query(params));
  const send = (token: string) => {
    lastCall = Date.now();
    return UrlFetchApp.fetch(url, {
      method,
      headers: { Authorization: 'Zoho-oauthtoken ' + token },
      payload: method === 'post' ? params : undefined,
      muteHttpExceptions: true
    });
  };
  let res = send(accessToken(auth));
  if (res.getResponseCode() === 401) res = send(accessToken(auth, true));
  const code = res.getResponseCode();
  const text = res.getContentText() || '';
  if (code === 429) throw new ZohoStop('Zoho limite le nombre d\'appels : relance l\'envoi dans quelques minutes, il reprendra où il en est.');
  if (code === 401) throw new ZohoStop('Zoho refuse l\'accès : reconnecte ton compte Zoho.');
  if (code === 204 || !text.trim()) {
    if (code >= 400) throw new Error('HTTP ' + code);
    return {};
  }
  if (code >= 400) {
    const err = new Error(errorText(code, text)) as Error & { status?: number };
    err.status = code;
    throw err;
  }
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

/** Les identifiants Zoho dépassent la précision des nombres JavaScript : on lit `id_string`. */
function idOf(o: unknown): string {
  const x = (o || {}) as Json;
  return String(x.id_string || x.id || '').trim();
}

function list(body: Json, key: string): Json[] {
  const v = body[key];
  return Array.isArray(v) ? (v as Json[]) : [];
}

// --- Projet lié --------------------------------------------------------------------

function settings(p: OpenedProject): Map<string, string> {
  const m = new Map<string, string>();
  readRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS).forEach(r => { if (String(r[0] || '').trim()) m.set(String(r[0]).trim(), String(r[1] ?? '')); });
  return m;
}

function writeSettings(p: OpenedProject, values: Record<string, string>): void {
  const rows = readRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS).filter(r => String(r[0] || '').trim() && !(String(r[0]).trim() in values));
  Object.keys(values).forEach(k => { if (values[k]) rows.push([k, "'" + values[k]]); });
  writeRows(p.ss, SETTINGS_SHEET, SETTINGS_HEADERS, rows);
}

function linkOf(s: Map<string, string>): ZohoLink | null {
  const portalId = (s.get(PORTAL_KEY) || '').trim();
  const projectId = (s.get(PROJECT_KEY) || '').trim();
  return portalId && projectId ? { portalId, projectId, name: s.get(PROJECT_NAME_KEY) || projectId } : null;
}

function lastOf(s: Map<string, string>): ZohoPushResult | null {
  try {
    return JSON.parse(s.get(LAST_KEY) || 'null');
  } catch {
    return null;
  }
}

function nightlyCodes(): string[] {
  try {
    const v = JSON.parse(props().getProperty(NIGHTLY_KEY) || '[]');
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

function emptyInfo(): ZohoInfo {
  return { connected: false, dc: 'eu', dcs: ZOHO_DCS, scopes: ZOHO_SCOPES, link: null, canLink: false, canPush: false, nightly: false, last: null };
}

export function getZohoInfo(code: unknown): ZohoInfo {
  const p = openProject(code);
  const auth = readAuth();
  const s = settings(p);
  return {
    ...emptyInfo(),
    connected: !!auth,
    dc: auth ? auth.dc : 'eu',
    link: linkOf(s),
    canLink: canManage(p.role),
    canPush: canEdit(p.role),
    nightly: nightlyCodes().indexOf(p.entry.code) >= 0,
    last: lastOf(s)
  };
}

/** Portails et projets Zoho actifs visibles du compte connecté. */
export function listZohoProjects(): ZohoTarget[] {
  const auth = needAuth();
  const out: ZohoTarget[] = [];
  list(call(auth, 'get', '/portals/'), 'portals').forEach(portal => {
    const portalId = idOf(portal);
    if (!portalId) return;
    list(call(auth, 'get', `/portal/${portalId}/projects/`, { status: 'active', range: '200' }), 'projects').forEach(pr => {
      const projectId = idOf(pr);
      if (projectId) out.push({ portalId, portalName: String(portal.name || ''), projectId, name: String(pr.name || projectId) });
    });
  });
  return out;
}

/**
 * Lie le projet à un projet Zoho (vide : délie). Changer de projet Zoho
 * oublie ce qui a été poussé : le prochain envoi recrée tout dans le nouveau.
 */
export function linkZohoProject(code: unknown, link: ZohoLink | null): ZohoInfo {
  withLock(openProject(code).entry.workbookId, () => {
    const p = openProject(code, true);
    if (!canManage(p.role)) throw new Error('Réservé aux administrateurs de ce projet.');
    const before = linkOf(settings(p));
    const portalId = link ? String(link.portalId || '').trim() : '';
    const projectId = link ? String(link.projectId || '').trim() : '';
    if (link && (!/^\d+$/.test(portalId) || !/^\d+$/.test(projectId))) throw new Error('Projet Zoho invalide.');
    const same = !!before && before.portalId === portalId && before.projectId === projectId;
    writeSettings(p, { [PORTAL_KEY]: portalId, [PROJECT_KEY]: projectId, [PROJECT_NAME_KEY]: link ? String(link.name || '').trim().slice(0, 200) : '', [LAST_KEY]: same ? (settings(p).get(LAST_KEY) || '') : '' });
    if (!same) writeRows(p.ss, ZOHO_SYNC_SHEET, ZOHO_SYNC_HEADERS, []);
  });
  return getZohoInfo(code);
}

// --- Envoi -------------------------------------------------------------------------

function zohoContext(auth: ZohoAuth, link: ZohoLink): ZohoContext {
  const base = `/portal/${link.portalId}/projects/${link.projectId}`;
  const users: Record<string, string> = {};
  list(call(auth, 'get', base + '/users/'), 'users').forEach(u => {
    const email = String(u.email || '').trim().toLowerCase();
    const id = idOf(u);
    if (email && id) users[email] = id;
  });
  const layout = call(auth, 'get', base + '/tasklayouts');
  const statuses: ZohoStatus[] = list(layout, 'status_details').map(s => ({
    id: idOf(s), name: String(s.name || ''), type: String(s.type || 'open').toLowerCase(), isDefault: !!s.is_default
  })).filter(s => s.id);
  return { users, statuses };
}

function createdId(body: Json): string {
  const t = list(body, 'tasks')[0] || (body.task as Json) || body;
  return idOf(t);
}

function runOp(auth: ZohoAuth, link: ZohoLink, rows: Map<string, ZohoSyncRow>, op: ZohoOp): string {
  const base = `/portal/${link.portalId}/projects/${link.projectId}`;
  const zid = (taskId: string) => {
    const r = rows.get(taskId);
    if (!r) throw new Error('tâche pas encore envoyée');
    return r.zohoId;
  };
  switch (op.kind) {
    case 'delete':
      try {
        call(auth, 'delete', `${base}/tasks/${op.zohoId}/`);
      } catch (e) {
        // Déjà supprimée dans Zoho : rien à faire.
        if ((e as { status?: number }).status !== 404) throw e;
      }
      return '';
    case 'create': {
      const path = op.parentTaskId ? `${base}/tasks/${zid(op.parentTaskId)}/subtasks/` : `${base}/tasks/`;
      const id = createdId(call(auth, 'post', path, op.fields));
      if (!id) throw new Error('Zoho n\'a pas renvoyé l\'identifiant de la tâche créée');
      return id;
    }
    case 'update':
      call(auth, 'post', `${base}/tasks/${zid(op.taskId)}/`, op.fields);
      return '';
    case 'status':
      call(auth, 'post', `${base}/tasks/${zid(op.taskId)}/`, { custom_status: op.statusId });
      return '';
    case 'unlink':
      call(auth, 'post', `${base}/taskdependency/`, { toupdate: 'removedependency', taskid: zid(op.taskId), projId: link.projectId, predids: zid(op.predTaskId) });
      return '';
    case 'link': {
      const params: Record<string, string> = { toupdate: 'dependencyset', taskid: zid(op.taskId), projId: link.projectId, predids: zid(op.predTaskId), dependencytype: op.type };
      if (op.lag) {
        params.gapvalue = String(op.lag);
        params.gaptype = 'days';
      }
      call(auth, 'post', `${base}/taskdependency/`, params);
      return '';
    }
  }
}

/**
 * Pousse le projet vers Zoho. `deadline` : heure (ms) à ne pas dépasser,
 * pour partager une exécution entre plusieurs projets (déclencheur nocturne).
 */
export function pushToZoho(code: unknown, deadline?: number): ZohoPushResult {
  const started = Date.now();
  const stopAt = Math.min(deadline || Infinity, started + PUSH_BUDGET_MS);
  const auth = needAuth();
  const opened = openProject(code);
  if (!canEdit(opened.role)) throw new Error('Envoyer vers Zoho est réservé aux éditeurs de ce projet.');
  // Un envoi à la fois par projet ; le classeur reste libre pour les autres pendant ce temps.
  return withLock('zoho:' + opened.entry.workbookId, () => {
    const p = openProject(code, true);
    const link = linkOf(settings(p));
    if (!link) throw new Error('Aucun projet Zoho n\'est lié à ce projet : un admin du projet doit le choisir.');
    const tasks = tasksRepo(p.entry.workbookId).findAllBackfilled().map(toPayload);
    const rows = new Map(rowsFromSheet(readRows(p.ss, ZOHO_SYNC_SHEET, ZOHO_SYNC_HEADERS)).map(r => [r.taskId, r]));
    const ctx = zohoContext(auth, link);
    const plan = planZohoPush(tasks, Array.from(rows.values()), ctx);
    const defaultStatusId = zohoDefaultStatus(ctx.statuses);
    const result: ZohoPushResult = {
      at: new Date().toISOString(), by: me(), created: 0, updated: 0, deleted: 0, statuses: 0, links: 0, remaining: 0, errors: [], unknownOwners: plan.unknownOwners
    };
    const save = () => writeRows(p.ss, ZOHO_SYNC_SHEET, ZOHO_SYNC_HEADERS, rowsToSheet(rows.values()));
    let done = 0;
    let dirty = false;
    for (const op of plan.ops) {
      if (Date.now() > stopAt - 5000) break;
      try {
        const zohoId = runOp(auth, link, rows, op);
        applyOp(rows, op, { defaultStatusId, zohoId });
        dirty = true;
        if (op.kind === 'create') result.created++;
        else if (op.kind === 'update') result.updated++;
        else if (op.kind === 'delete') result.deleted++;
        else if (op.kind === 'status') result.statuses++;
        else result.links++;
      } catch (e) {
        if (e instanceof ZohoStop) {
          result.errors.push(e.message);
          break;
        }
        result.errors.push(opLabel(op) + ' : ' + (e as Error).message);
      }
      done++;
      if (dirty && done % SAVE_EVERY === 0) {
        save();
        dirty = false;
      }
    }
    if (dirty) save();
    result.remaining = plan.ops.length - done;
    result.errors = result.errors.slice(0, 20);
    withLock(p.entry.workbookId, () => writeSettings(p, { [LAST_KEY]: JSON.stringify(result) }));
    return result;
  });
}

// --- Envoi nocturne ----------------------------------------------------------------

function ownTriggers(): GoogleAppsScript.Script.Trigger[] {
  // getProjectTriggers ne renvoie que les déclencheurs de l'utilisateur courant.
  return ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === ZOHO_TRIGGER_HANDLER);
}

/** Coche ou décoche l'envoi nocturne de ce projet avec son propre compte Zoho. */
export function setZohoNightly(code: unknown, on: boolean): ZohoInfo {
  const p = openProject(code);
  if (on) {
    if (!canEdit(p.role)) throw new Error('Envoyer vers Zoho est réservé aux éditeurs de ce projet.');
    needAuth();
  }
  const codes = nightlyCodes().filter(c => c !== p.entry.code).concat(on ? [p.entry.code] : []);
  props().setProperty(NIGHTLY_KEY, JSON.stringify(codes));
  if (codes.length && !ownTriggers().length) ScriptApp.newTrigger(ZOHO_TRIGGER_HANDLER).timeBased().everyDays(1).atHour(ZOHO_HOUR).create();
  if (!codes.length) ownTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  return getZohoInfo(code);
}

/** Point d'entrée du déclencheur : chaque projet coché, tant que le temps de l'exécution le permet. */
export function zohoTrigger(): void {
  const deadline = Date.now() + 330000;
  const problems: string[] = [];
  if (!readAuth()) {
    ownTriggers().forEach(t => ScriptApp.deleteTrigger(t));
    console.warn('Envoi Zoho nocturne coupé : compte Zoho déconnecté.');
    return;
  }
  for (const code of nightlyCodes()) {
    if (Date.now() > deadline - 30000) {
      problems.push(code + ' : pas le temps cette nuit');
      continue;
    }
    try {
      const r = pushToZoho(code, deadline);
      if (r.errors.length || r.remaining) problems.push(code + ' : ' + r.errors.length + ' erreur(s), ' + r.remaining + ' opération(s) restante(s)');
    } catch (e) {
      problems.push(code + ' : ' + (e as Error).message);
    }
  }
  if (problems.length) console.warn('Envoi Zoho nocturne : ' + problems.join(' ; '));
}
