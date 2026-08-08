/**
 * Compagnon runtime de scripts/sync-gmail-labels.mjs (ARCHITECTURE.md
 * §4.3.1) : CE fichier ne crée/renomme jamais de label — ça reste le rôle
 * du script Node, exécuté à la main après un changement dans PROJETS. Ici,
 * on se contente de savoir, à l'intérieur d'un job Apps Script, quels
 * labels chercher et à quel projet un message appartient — toujours par
 * `gmailLabelId`, jamais par nom (règle d'or #4).
 */

import { Referentiel, Project } from '@myassistant/core';

export interface ProjectLabel {
  project: Project;
  labelId: string;
}

const INACTIVE_STATUSES = new Set(['inactive', 'done', 'completed', 'cancelled', 'abandoned']);

/** Projets ayant un label Gmail configuré et un statut actif — voir PROJECTS.projectStatus. */
export function listActiveProjectLabels(): ProjectLabel[] {
  return Referentiel.projects()
    .filter(p => p.gmailLabelId && !INACTIVE_STATUSES.has((p.projectStatus || '').trim().toLowerCase()))
    .map(p => ({ project: p, labelId: p.gmailLabelId }));
}

/** Résout le projet correspondant à un ensemble de labelIds Gmail portés par un message (il peut en avoir plusieurs). */
export function resolveProjetForLabelIds(labelIds: string[]): Project | null {
  for (const labelId of labelIds) {
    const project = Referentiel.projectByGmailLabelId(labelId);
    if (project) return project;
  }
  return null;
}

let permanentLabelIdCache: string | null | undefined;

/** ID Gmail du label "permanent" (ex. PLM/Permanent) — résolu par nom une fois par exécution, puis mis en cache en mémoire (pas CacheService : la durée de vie d'une exécution suffit). */
export function resolvePermanentLabelId(permanentLabelName: string): string | null {
  if (permanentLabelIdCache !== undefined) return permanentLabelIdCache;
  const list = Gmail.Users!.Labels!.list('me');
  const match = (list.labels || []).find(l => l.name === permanentLabelName);
  permanentLabelIdCache = match?.id || null;
  return permanentLabelIdCache;
}
