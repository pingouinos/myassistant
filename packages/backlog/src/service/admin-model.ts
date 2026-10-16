/**
 * Administration de backlog : utilisateurs de l'application et membres de
 * chaque projet — cœur pur, sans appel Apps Script, testable hors GAS.
 * La lecture et l'écriture des onglets `Users` et `ProjectMembers` de
 * MyAssistant_Data sont dans admin.ts.
 *
 * Règles :
 *   - le compte qui a déployé l'app est toujours administrateur global, même
 *     absent de `Users` : personne ne peut s'enfermer dehors ;
 *   - un utilisateur inactif garde ses lignes mais n'a plus aucun rôle ;
 *   - un membre de projet doit d'abord être un utilisateur de l'application ;
 *   - les membres d'un projet sont gérés par un administrateur global ou par
 *     un administrateur de ce projet.
 */

export const GLOBAL_ROLES = ['admin', 'member'] as const;
export type GlobalRole = (typeof GLOBAL_ROLES)[number];

export const PROJECT_ROLES = ['admin', 'editor', 'viewer'] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

export interface AppUser {
  email: string;
  name: string;
  role: GlobalRole;
  active: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface ProjectMember {
  /** ID du label Gmail du projet (D-024) : suit un renommage dans Gmail. */
  projectLabelId: string;
  /** Nom du label au moment de l'écriture, pour lire la feuille à la main. */
  project: string;
  email: string;
  role: ProjectRole;
  updatedAt: string;
  updatedBy: string;
}

export const USERS_SHEET = 'Users';
export const USERS_HEADERS = ['Email', 'Name', 'Role', 'Active', 'Updated At', 'Updated By'];
export const MEMBERS_SHEET = 'ProjectMembers';
export const MEMBERS_HEADERS = ['Project Label ID', 'Project', 'Email', 'Role', 'Updated At', 'Updated By'];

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
  return !/^(false|faux|non|no|0|inactif|inactive)$/i.test(String(value === undefined || value === null ? '' : value).trim());
}

/** Lignes de `Users` (sans l'en-tête) ; lignes vides ignorées, doublons refusés. */
export function parseUsers(rows: unknown[][]): AppUser[] {
  const seen: Record<string, boolean> = {};
  const users: AppUser[] = [];
  rows.forEach((row, i) => {
    if (!row.some(v => String(v === undefined || v === null ? '' : v).trim() !== '')) return;
    let email: string;
    try { email = normalizeEmail(row[0]); } catch { throw new Error(`Users, ligne ${i + 2} : adresse invalide.`); }
    if (seen[email]) throw new Error(`Users : « ${email} » apparaît deux fois.`);
    seen[email] = true;
    users.push({
      email,
      name: String(row[1] || '').trim(),
      role: oneOf(row[2] || 'member', GLOBAL_ROLES, 'Rôle'),
      active: isActive(row[3] === '' || row[3] === undefined ? true : row[3]),
      updatedAt: String(row[4] || ''),
      updatedBy: String(row[5] || '').trim().toLowerCase()
    });
  });
  return users;
}

/** Lignes de `ProjectMembers` (sans l'en-tête) ; un même membre deux fois dans un projet est refusé. */
export function parseMembers(rows: unknown[][]): ProjectMember[] {
  const seen: Record<string, boolean> = {};
  const members: ProjectMember[] = [];
  rows.forEach((row, i) => {
    if (!row.some(v => String(v === undefined || v === null ? '' : v).trim() !== '')) return;
    const projectLabelId = String(row[0] || '').trim();
    if (!projectLabelId) throw new Error(`ProjectMembers, ligne ${i + 2} : projet manquant.`);
    let email: string;
    try { email = normalizeEmail(row[2]); } catch { throw new Error(`ProjectMembers, ligne ${i + 2} : adresse invalide.`); }
    const key = projectLabelId + '|' + email;
    if (seen[key]) throw new Error(`ProjectMembers : « ${email} » apparaît deux fois dans le même projet.`);
    seen[key] = true;
    members.push({
      projectLabelId,
      project: String(row[1] || '').trim(),
      email,
      role: oneOf(row[3], PROJECT_ROLES, 'Rôle projet'),
      updatedAt: String(row[4] || ''),
      updatedBy: String(row[5] || '').trim().toLowerCase()
    });
  });
  return members;
}

export function userRow(u: AppUser): unknown[] {
  return [u.email, u.name, u.role, u.active, u.updatedAt, u.updatedBy];
}

export function memberRow(m: ProjectMember): unknown[] {
  return [m.projectLabelId, m.project, m.email, m.role, m.updatedAt, m.updatedBy];
}

/** Rôle global effectif : le déployeur est toujours admin ; un inconnu ou un inactif n'a aucun rôle. */
export function globalRoleOf(email: string, deployer: string, users: AppUser[]): GlobalRole | 'none' {
  const e = String(email || '').trim().toLowerCase();
  if (!e) return 'none';
  if (e === String(deployer || '').trim().toLowerCase()) return 'admin';
  const user = users.find(u => u.email === e);
  return user && user.active ? user.role : 'none';
}

/** Rôle sur un projet : un admin global administre tout ; sinon sa ligne de membre, s'il est actif. */
export function projectRoleOf(email: string, deployer: string, users: AppUser[], members: ProjectMember[], projectLabelId: string): ProjectRole | 'none' {
  const global = globalRoleOf(email, deployer, users);
  if (global === 'admin') return 'admin';
  if (global === 'none') return 'none';
  const e = String(email || '').trim().toLowerCase();
  const member = members.find(m => m.projectLabelId === projectLabelId && m.email === e);
  return member ? member.role : 'none';
}

export interface UserInput { email: unknown; name?: unknown; role: unknown; active?: unknown }

/** Ajout ou modification d'un utilisateur. Le déployeur ne peut être ni rétrogradé ni désactivé. */
export function upsertUser(users: AppUser[], input: UserInput, deployer: string, now: string, by: string): AppUser[] {
  const email = normalizeEmail(input.email);
  const role = oneOf(input.role, GLOBAL_ROLES, 'Rôle');
  const active = input.active === undefined ? true : isActive(input.active);
  if (email === String(deployer || '').trim().toLowerCase() && (role !== 'admin' || !active)) {
    throw new Error('Le compte qui a déployé l\'application reste administrateur actif.');
  }
  const value: AppUser = { email, name: String(input.name || '').trim(), role, active, updatedAt: now, updatedBy: String(by || '').trim().toLowerCase() };
  const next = users.map(u => ({ ...u }));
  const i = next.findIndex(u => u.email === email);
  if (i >= 0) next[i] = { ...value, name: value.name || next[i].name };
  else next.push(value);
  return next;
}

/** Retire un utilisateur et toutes ses appartenances aux projets. */
export function removeUser(users: AppUser[], members: ProjectMember[], emailValue: unknown, deployer: string): { users: AppUser[]; members: ProjectMember[] } {
  const email = normalizeEmail(emailValue);
  if (email === String(deployer || '').trim().toLowerCase()) throw new Error('Le compte qui a déployé l\'application ne peut pas être retiré.');
  if (!users.some(u => u.email === email)) throw new Error(`Utilisateur « ${email} » introuvable.`);
  return { users: users.filter(u => u.email !== email), members: members.filter(m => m.email !== email) };
}

export interface MemberInput { projectLabelId: unknown; project?: unknown; email: unknown; role: unknown }

/** Ajout ou changement de rôle d'un membre ; il doit être un utilisateur de l'application (ou le déployeur). */
export function upsertMember(members: ProjectMember[], users: AppUser[], input: MemberInput, deployer: string, now: string, by: string): ProjectMember[] {
  const projectLabelId = String(input.projectLabelId || '').trim();
  if (!projectLabelId) throw new Error('Projet manquant.');
  const email = normalizeEmail(input.email);
  if (email !== String(deployer || '').trim().toLowerCase() && !users.some(u => u.email === email)) {
    throw new Error(`« ${email} » n'est pas encore un utilisateur : ajoute-le d'abord dans Utilisateurs.`);
  }
  const value: ProjectMember = {
    projectLabelId, project: String(input.project || '').trim(), email,
    role: oneOf(input.role, PROJECT_ROLES, 'Rôle projet'), updatedAt: now, updatedBy: String(by || '').trim().toLowerCase()
  };
  const next = members.map(m => ({ ...m }));
  const i = next.findIndex(m => m.projectLabelId === projectLabelId && m.email === email);
  if (i >= 0) next[i] = value;
  else next.push(value);
  return next;
}

export function removeMember(members: ProjectMember[], projectLabelId: unknown, emailValue: unknown): ProjectMember[] {
  const id = String(projectLabelId || '').trim();
  const email = normalizeEmail(emailValue);
  if (!members.some(m => m.projectLabelId === id && m.email === email)) throw new Error(`« ${email} » n'est pas membre de ce projet.`);
  return members.filter(m => !(m.projectLabelId === id && m.email === email));
}
