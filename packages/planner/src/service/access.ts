/**
 * Modèle pur des accès Planner. La persistance Google Sheets reste dans
 * service/config.ts ; garder ici validation et transitions permet de tester
 * les garde-fous sans émuler SpreadsheetApp.
 */

export const PROJECT_ROLES = ['admin', 'editor', 'viewer'] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];
export type ProjectAccessMode = 'open' | 'managed';

export interface ProjectMember {
  email: string;
  role: ProjectRole;
  updatedAt: string;
  updatedBy: string;
}

export interface ProjectMemberInput {
  email: unknown;
  role: unknown;
}

/** Normalise et valide une adresse utilisée comme identité applicative. */
export function normalizeMemberEmail(value: unknown): string {
  const email = String(value || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
    throw new Error('Enter a valid email address.');
  }
  return email;
}

/** Valide un profil reçu du navigateur ou lu dans la feuille Users. */
export function normalizeProjectRole(value: unknown): ProjectRole {
  const role = String(value || '').trim().toLowerCase();
  if ((PROJECT_ROLES as readonly string[]).indexOf(role) === -1) {
    throw new Error(`Invalid project role "${role || String(value || '')}". Expected admin, editor or viewer.`);
  }
  return role as ProjectRole;
}

/**
 * Convertit les lignes d'une feuille Users. Une ligne partiellement remplie,
 * un doublon ou un rôle inconnu invalide toute l'ACL : jamais de tolérance
 * qui pourrait élargir silencieusement les droits.
 */
export function parseProjectMemberRows(rows: unknown[][], legacyAdmins = false): ProjectMember[] {
  const members: ProjectMember[] = [];
  const seen: Record<string, boolean> = {};

  rows.forEach((row, index) => {
    const rawEmail = row[0];
    const rawRole = row[1];
    const hasAnyValue = row.some(value => String(value || '').trim() !== '');
    if (!hasAnyValue) return;

    let email: string;
    try {
      email = normalizeMemberEmail(rawEmail);
    } catch {
      throw new Error(`Invalid email in project access row ${index + 2}.`);
    }
    if (seen[email]) throw new Error(`Duplicate project member "${email}".`);
    seen[email] = true;

    members.push({
      email,
      role: legacyAdmins ? 'admin' : normalizeProjectRole(rawRole),
      updatedAt: String(row[2] || '').trim(),
      updatedBy: String(row[3] || '').trim().toLowerCase()
    });
  });

  return members;
}

/** Résout le profil effectif ; hors liste, un projet géré est en lecture seule. */
export function resolveProjectRole(mode: ProjectAccessMode, members: ProjectMember[], email: unknown): ProjectRole {
  if (mode === 'open') return 'admin';
  const normalized = String(email || '').trim().toLowerCase();
  const member = members.find(candidate => candidate.email === normalized);
  return member ? member.role : 'viewer';
}

export function roleCanEdit(role: ProjectRole): boolean {
  return role === 'admin' || role === 'editor';
}

export function roleCanAdminister(role: ProjectRole): boolean {
  return role === 'admin';
}

/** Une ACL gérée doit toujours conserver au moins un administrateur. */
export function assertHasAdministrator(members: ProjectMember[]): void {
  if (!members.some(member => member.role === 'admin')) {
    throw new Error('The project must keep at least one administrator.');
  }
}

/** Transition pure d'ajout ou de modification d'un membre. */
export function upsertProjectMemberList(
  members: ProjectMember[],
  input: ProjectMemberInput,
  updatedAt: string,
  updatedBy: string
): ProjectMember[] {
  const email = normalizeMemberEmail(input.email);
  const role = normalizeProjectRole(input.role);
  const next = members.map(member => ({ ...member }));
  const index = next.findIndex(member => member.email === email);
  const value = { email, role, updatedAt, updatedBy: String(updatedBy || '').trim().toLowerCase() };
  if (index >= 0) next[index] = value;
  else next.push(value);
  assertHasAdministrator(next);
  return next;
}

/** Transition pure de suppression, avec garde sur le dernier administrateur. */
export function deleteProjectMemberFromList(members: ProjectMember[], emailValue: unknown): ProjectMember[] {
  const email = normalizeMemberEmail(emailValue);
  if (!members.some(member => member.email === email)) {
    throw new Error(`Project member "${email}" was not found.`);
  }
  const next = members.filter(member => member.email !== email).map(member => ({ ...member }));
  assertHasAdministrator(next);
  return next;
}
