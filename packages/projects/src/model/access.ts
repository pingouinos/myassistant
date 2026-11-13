/**
 * Droits de `projects` (DECISIONS.md D-030) — cœur pur, testé hors Apps Script.
 *
 * L'app s'exécute en tant qu'utilisateur : ce que Google refuse (ouvrir ou
 * modifier un classeur), l'app ne peut pas le faire. Ces règles ajoutent ce
 * que Drive ne sait pas dire : qui est admin d'un projet, qui est inactif, et
 * quel partage Drive correspond à chaque rôle.
 *
 *   - Un utilisateur doit être actif dans `Users` du classeur central.
 *   - Un admin global est admin de tout projet qu'il peut ouvrir.
 *   - Sinon, son rôle est celui de l'onglet `Members` du projet.
 *   - `viewer` = lecteur Drive ; `editor` et `admin` = éditeurs Drive.
 *   - Un projet garde toujours au moins un admin.
 */

export const GLOBAL_ROLES = ['admin', 'member'] as const;
export type GlobalRole = (typeof GLOBAL_ROLES)[number];
export const PROJECT_ROLES = ['admin', 'editor', 'viewer'] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];
export type DriveRole = 'viewer' | 'editor';

export interface AppUser {
  email: string;
  name: string;
  role: GlobalRole;
  active: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface Member {
  email: string;
  role: ProjectRole;
  updatedAt: string;
  updatedBy: string;
}

export interface RegistryEntry {
  code: string;
  name: string;
  color: string;
  status: 'active' | 'archived';
  workbookId: string;
  gmailLabelId: string;
  createdAt: string;
  createdBy: string;
}

const blank = (v: unknown): boolean => String(v === undefined || v === null ? '' : v).trim() === '';
const isEmptyRow = (row: unknown[]): boolean => row.every(blank);

export function normalizeEmail(value: unknown): string {
  const email = String(value || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Adresse email invalide.');
  return email;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], what: string): T {
  const v = String(value || '').trim().toLowerCase();
  if ((allowed as readonly string[]).indexOf(v) === -1) throw new Error(`${what} inconnu : « ${String(value || '')} ».`);
  return v as T;
}

function isActive(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (blank(value)) return true;
  return !/^(false|faux|non|no|0|inactif|inactive)$/i.test(String(value).trim());
}

/** Code de projet utilisable dans une URL (`?projet=<code>`). */
export function normalizeCode(value: unknown): string {
  const code = String(value || '').trim().toUpperCase();
  if (!/^[A-Z0-9][A-Z0-9_-]{0,31}$/.test(code)) {
    throw new Error('Code projet invalide : lettres, chiffres, - ou _, 32 caractères au plus.');
  }
  return code;
}

/**
 * Code d'un nouveau projet laissé vide : PRJ-00001, PRJ-00002… le numéro suit
 * le plus grand PRJ-n du registre (un numéro libéré n'est pas réutilisé).
 */
export function nextProjectCode(taken: string[]): string {
  const max = taken.reduce((m, c) => {
    const n = /^PRJ-(\d+)$/i.exec(String(c).trim());
    return n ? Math.max(m, Number(n[1])) : m;
  }, 0);
  return 'PRJ-' + String(max + 1).padStart(5, '0');
}

/** Onglet `Users` du classeur central (sans l'en-tête). Doublons refusés : jamais de droits élargis en silence. */
export function parseUsers(rows: unknown[][]): AppUser[] {
  const seen: Record<string, boolean> = {};
  return rows.filter(r => !isEmptyRow(r)).map((row, i) => {
    let email: string;
    try { email = normalizeEmail(row[0]); } catch { throw new Error(`Users, ligne ${i + 2} : adresse invalide.`); }
    if (seen[email]) throw new Error(`Users : « ${email} » apparaît deux fois.`);
    seen[email] = true;
    return {
      email,
      name: String(row[1] || '').trim(),
      role: oneOf(row[2] || 'member', GLOBAL_ROLES, 'Rôle'),
      active: isActive(row[3]),
      updatedAt: String(row[4] || ''),
      updatedBy: String(row[5] || '').trim().toLowerCase()
    };
  });
}

/** Onglet `Members` d'un classeur projet (sans l'en-tête). */
export function parseMembers(rows: unknown[][]): Member[] {
  const seen: Record<string, boolean> = {};
  return rows.filter(r => !isEmptyRow(r)).map((row, i) => {
    let email: string;
    try { email = normalizeEmail(row[0]); } catch { throw new Error(`Members, ligne ${i + 2} : adresse invalide.`); }
    if (seen[email]) throw new Error(`Members : « ${email} » apparaît deux fois.`);
    seen[email] = true;
    return {
      email,
      role: oneOf(row[1], PROJECT_ROLES, 'Rôle projet'),
      updatedAt: String(row[2] || ''),
      updatedBy: String(row[3] || '').trim().toLowerCase()
    };
  });
}

/** Onglet `ProjectRegistry` du classeur central (sans l'en-tête). */
export function parseRegistry(rows: unknown[][]): RegistryEntry[] {
  const seen: Record<string, boolean> = {};
  return rows.filter(r => !isEmptyRow(r)).map((row, i) => {
    let code: string;
    try { code = normalizeCode(row[0]); } catch { throw new Error(`ProjectRegistry, ligne ${i + 2} : code invalide.`); }
    if (seen[code]) throw new Error(`ProjectRegistry : le code « ${code} » apparaît deux fois.`);
    seen[code] = true;
    const workbookId = String(row[4] || '').trim();
    if (!workbookId) throw new Error(`ProjectRegistry, ligne ${i + 2} : classeur du projet manquant.`);
    return {
      code,
      name: String(row[1] || '').trim() || code,
      color: String(row[2] || '').trim(),
      status: String(row[3] || '').trim().toLowerCase() === 'archived' ? 'archived' : 'active',
      workbookId,
      gmailLabelId: String(row[5] || '').trim(),
      createdAt: String(row[6] || ''),
      createdBy: String(row[7] || '').trim().toLowerCase()
    };
  });
}

export const userRow = (u: AppUser): unknown[] => [u.email, u.name, u.role, u.active, u.updatedAt, u.updatedBy];
export const memberRow = (m: Member): unknown[] => [m.email, m.role, m.updatedAt, m.updatedBy];
export const registryRow = (r: RegistryEntry): unknown[] =>
  [r.code, r.name, r.color, r.status, r.workbookId, r.gmailLabelId, r.createdAt, r.createdBy];

/** Rôle global effectif ; un inconnu ou un inactif n'a aucun rôle. */
export function globalRoleOf(email: string, users: AppUser[]): GlobalRole | 'none' {
  const e = String(email || '').trim().toLowerCase();
  const user = users.find(u => u.email === e);
  return user && user.active ? user.role : 'none';
}

/**
 * Rôle sur un projet que l'utilisateur a pu ouvrir. Un projet « lisible par
 * tout le domaine » (classeur partagé au domaine, D-036) fait de quiconque
 * l'ouvre un lecteur, inscrit ou non, sauf un utilisateur désactivé.
 */
export function projectRoleOf(email: string, users: AppUser[], members: Member[], domainRead = false): ProjectRole | 'none' {
  const e = String(email || '').trim().toLowerCase();
  const global = globalRoleOf(e, users);
  if (global === 'admin') return 'admin';
  const reader: ProjectRole | 'none' = domainRead && e ? 'viewer' : 'none';
  if (global === 'none') return users.some(u => u.email === e) ? 'none' : reader;
  const m = members.find(x => x.email === e);
  return m ? m.role : reader;
}

export const canEdit = (role: ProjectRole | 'none'): boolean => role === 'admin' || role === 'editor';
export const canManage = (role: ProjectRole | 'none'): boolean => role === 'admin';
export const driveRoleFor = (role: ProjectRole): DriveRole => (role === 'viewer' ? 'viewer' : 'editor');

/**
 * Premier lancement : `Users` est vide, la personne qui installe devient
 * admin global. Ensuite, seul un admin global ajoute des utilisateurs.
 */
export function bootstrapUsers(users: AppUser[], email: string, now: string): AppUser[] {
  if (users.length) return users;
  const e = normalizeEmail(email);
  return [{ email: e, name: '', role: 'admin', active: true, updatedAt: now, updatedBy: e }];
}

export interface UserInput { email: unknown; name?: unknown; role: unknown; active?: unknown }

/** Ajout ou modification d'un utilisateur ; l'app garde toujours un admin global actif. */
export function upsertUser(users: AppUser[], input: UserInput, now: string, by: string): AppUser[] {
  const email = normalizeEmail(input.email);
  const value: AppUser = {
    email,
    name: String(input.name || '').trim(),
    role: oneOf(input.role, GLOBAL_ROLES, 'Rôle'),
    active: input.active === undefined ? true : isActive(input.active),
    updatedAt: now,
    updatedBy: String(by || '').trim().toLowerCase()
  };
  const next = users.map(u => ({ ...u }));
  const i = next.findIndex(u => u.email === email);
  if (i >= 0) next[i] = { ...value, name: value.name || next[i].name };
  else next.push(value);
  if (!next.some(u => u.role === 'admin' && u.active)) throw new Error('L\'application doit garder au moins un administrateur actif.');
  return next;
}

export interface MemberInput { email: unknown; role: unknown }

/**
 * Ajout ou changement de rôle d'un membre. Il doit être un utilisateur actif
 * de l'application ; le projet garde au moins un admin.
 */
export function upsertMember(members: Member[], users: AppUser[], input: MemberInput, now: string, by: string): Member[] {
  const email = normalizeEmail(input.email);
  if (globalRoleOf(email, users) === 'none') {
    throw new Error(`« ${email} » n'est pas un utilisateur actif : un administrateur de l'application doit d'abord l'ajouter.`);
  }
  const value: Member = { email, role: oneOf(input.role, PROJECT_ROLES, 'Rôle projet'), updatedAt: now, updatedBy: String(by || '').trim().toLowerCase() };
  const next = members.map(m => ({ ...m }));
  const i = next.findIndex(m => m.email === email);
  if (i >= 0) next[i] = value;
  else next.push(value);
  assertHasAdmin(next);
  return next;
}

export function removeMember(members: Member[], emailValue: unknown): Member[] {
  const email = normalizeEmail(emailValue);
  if (!members.some(m => m.email === email)) throw new Error(`« ${email} » n'est pas membre de ce projet.`);
  const next = members.filter(m => m.email !== email);
  assertHasAdmin(next);
  return next;
}

function assertHasAdmin(members: Member[]): void {
  if (!members.some(m => m.role === 'admin')) throw new Error('Le projet doit garder au moins un administrateur.');
}

export interface SharingChange {
  email: string;
  /** Partage à poser, ou `null` pour le retirer. */
  to: DriveRole | null;
}

/**
 * Partages Drive à changer pour passer d'une liste de membres à l'autre.
 * Seuls les membres listés sont touchés : un partage posé hors de l'app
 * (Drive partagé, admin global) n'est jamais retiré.
 */
export function sharingChanges(before: Member[], after: Member[]): SharingChange[] {
  const changes: SharingChange[] = [];
  for (const m of after) {
    const prev = before.find(b => b.email === m.email);
    if (!prev || driveRoleFor(prev.role) !== driveRoleFor(m.role)) changes.push({ email: m.email, to: driveRoleFor(m.role) });
  }
  for (const b of before) {
    if (!after.some(m => m.email === b.email)) changes.push({ email: b.email, to: null });
  }
  return changes;
}
