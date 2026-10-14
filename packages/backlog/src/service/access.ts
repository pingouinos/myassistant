/**
 * Accès à backlog (DECISIONS.md D-029). La webapp s'exécute au nom de son
 * propriétaire (celui qui l'a déployée) : lui seul modifie. Les adresses du
 * réglage « Lecteurs » consultent en lecture seule ; les autres sont refusés.
 * Chaque appel serveur vérifie le rôle : masquer les boutons ne suffit pas.
 */

import { getConfig } from '@myassistant/core';

export type BacklogRole = 'owner' | 'reader' | 'none';

export interface BacklogAccess {
  email: string;
  role: BacklogRole;
  canEdit: boolean;
}

/** Rôle d'une adresse ; une entrée « @domaine » autorise tout le domaine. */
export function resolveBacklogRole(activeEmail: string, ownerEmail: string, readers: string[]): BacklogRole {
  const email = String(activeEmail || '').trim().toLowerCase();
  if (!email) return 'none';
  if (email === String(ownerEmail || '').trim().toLowerCase()) return 'owner';
  const domain = email.slice(email.indexOf('@'));
  const allowed = readers.some(r => {
    const entry = String(r || '').trim().toLowerCase();
    return entry === email || (entry.charAt(0) === '@' && entry === domain);
  });
  return allowed ? 'reader' : 'none';
}

export function currentAccess(): BacklogAccess {
  const email = Session.getActiveUser().getEmail();
  const role = resolveBacklogRole(email, Session.getEffectiveUser().getEmail(), getConfig().backlogReaders);
  return { email, role, canEdit: role === 'owner' };
}

/** Consultation : propriétaire et lecteurs. */
export function assertCanRead(): void {
  if (currentAccess().role === 'none') throw new Error('Access denied: ask the backlog owner to add you as a reader.');
}

/** Modification et réglages : propriétaire seulement. */
export function assertIsOwner(): void {
  if (currentAccess().role !== 'owner') throw new Error('Read-only access: only the backlog owner can make changes.');
}
