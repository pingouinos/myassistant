/**
 * Compagnon runtime de scripts/sync-gmail-labels.mjs (ARCHITECTURE.md
 * §4.3.1) : CE fichier ne crée/renomme jamais de label — ça reste le rôle
 * du script Node, exécuté à la main après un changement dans PROJETS. Ici,
 * on se contente de savoir, à l'intérieur d'un job Apps Script, quels
 * labels chercher et à quel projet un message appartient — toujours par
 * `gmailLabelId`, jamais par nom (règle d'or #4).
 */

import { Referentiel, Project, isProjectAutomationEnabled } from '@myassistant/core';

export interface ProjectLabel {
  project: Project;
  labelId: string;
}

/** Une entrée par (projet, label Gmail associé) — un projet actif avec plusieurs labels produit plusieurs entrées, chacune interrogée séparément (voir mail/fetch.ts). */
export function listActiveProjectLabels(): ProjectLabel[] {
  return activeProjectLabels(Referentiel.projects());
}

/** Variante pure pour garder la règle multi-label testable hors Apps Script. */
export function activeProjectLabels(projects: Project[]): ProjectLabel[] {
  return projectLabels(projects.filter(p => isProjectAutomationEnabled(p.projectStatus)));
}

/** Tous les labels de routage connus, y compris ceux des projets inactifs. */
export function projectLabels(projects: Project[]): ProjectLabel[] {
  return projects
    .filter(p => p.gmailLabelIds.length)
    .flatMap(p => p.gmailLabelIds.map(labelId => ({ project: p, labelId })));
}

/**
 * Résout toutes les associations projet portées par le fil depuis les IDs
 * Gmail, indépendamment du statut courant du projet. Le statut gouverne la
 * lecture et la publication ; il ne doit jamais effacer une association.
 */
export function projectCodesForLabelIds(projects: Project[], labelIds: Iterable<string>): string[] {
  const applied = new Set(labelIds);
  return Array.from(new Set(projectLabels(projects)
    .filter(({ labelId }) => applied.has(labelId))
    .map(({ project }) => project.code)))
    .sort();
}

/** Résout le projet correspondant à un ensemble de labelIds Gmail portés par un message (il peut en avoir plusieurs). */
export function resolveProjetForLabelIds(labelIds: string[]): Project | null {
  for (const labelId of labelIds) {
    const project = Referentiel.projectByGmailLabelId(labelId);
    if (project) return project;
  }
  return null;
}

export interface GmailLabelInfo {
  id: string;
  name: string;
}

/**
 * Labels créés par l'utilisateur, triés par nom — exclut les labels
 * système Gmail (INBOX, SENT, CATEGORY_*...), sans intérêt pour une
 * association projet (issue #9, écran d'administration).
 */
export function listUserGmailLabels(): GmailLabelInfo[] {
  const list = Gmail.Users!.Labels!.list('me');
  return (list.labels || [])
    .filter(l => l.type === 'user')
    .map(l => ({ id: l.id!, name: l.name! }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Crée `{prefix}{code}` s'il n'existe pas déjà sous ce nom exact —
 * jamais de renommage ici, contrairement à `scripts/sync-gmail-labels.mjs`
 * (script Node, plus permissif car lancé explicitement par un humain qui
 * en accepte les conséquences ; cet appel-ci part d'un clic dans l'écran
 * d'administration, on reste prudent).
 */
export function createProjectGmailLabel(code: string, prefix: string): GmailLabelInfo {
  const desiredName = `${prefix}${code}`;
  const existing = listUserGmailLabels().find(l => l.name === desiredName);
  if (existing) return existing;

  const created = Gmail.Users!.Labels!.create({ name: desiredName, labelListVisibility: 'labelShow', messageListVisibility: 'show' }, 'me');
  return { id: created.id!, name: created.name! };
}

/** Code de vocabulaire à partir d'un nom de label Gmail (espaces/accents/hiérarchie "/" → underscore) — export pour être testable directement. */
export function sanitizeLabelCode(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // diacritiques isolés par la décomposition NFD (é → e + U+0301)
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export interface GmailLabelImportResult {
  imported: number;
  renamed: number;
  /** Lignes héritées sans `gmailLabelId` rattachées à leur label Gmail lors de cet import — non nul une seule fois, sur le premier import qui suit la migration. */
  adopted: number;
  /** Lignes retirées faute de label Gmail correspondant : ancien nom laissé par un renommage, label supprimé dans Gmail, ou doublon d'un import antérieur. */
  removed: number;
  /** Sources Drive curatées dont les `labelCodes` ont été réécrits pour suivre un renommage ou un retrait de code. */
  sourcesRewritten: number;
  skipped: number;
}

/**
 * Synchronise les labels Gmail créés par l'utilisateur vers le référentiel
 * `LABELS` (classification de contenu, voir core/labels). Gmail est la
 * source de vérité et `LABELS` en est le miroir : `rag` n'expose aucune
 * création/édition de label, donc une ligne sans label Gmail correspondant
 * n'a plus de raison d'être et est retirée. Un label déjà importé est
 * retrouvé par son ID Gmail (jamais par nom, qui peut changer) : un
 * renommage renomme la ligne existante au lieu d'en créer une seconde,
 * et l'ancien nom ne subsiste pas à côté du nouveau.
 *
 * Une ligne antérieure à la colonne `gmailLabelId` n'en porte aucun
 * (`scripts/migrate-unified-labels.mjs` ajoute la colonne sans backfill) :
 * elle est rattachée par `code` au premier import, sans quoi elle resterait
 * introuvable et chaque renommage laisserait l'ancien nom à côté du neuf.
 */
export function importGmailLabelsAsClassificationLabels(): GmailLabelImportResult {
  const gmailLabels = listUserGmailLabels();
  let skipped = 0;
  const entries = gmailLabels
    .map(gmailLabel => ({ gmailLabelId: gmailLabel.id, code: sanitizeLabelCode(gmailLabel.name), label: gmailLabel.name }))
    .filter(entry => {
      if (entry.code) return true;
      skipped++;
      return false;
    });

  const { imported, renamed, adopted, removed, sourcesRewritten } = Referentiel.syncLabelsFromGmail(entries);
  return { imported, renamed, adopted, removed, sourcesRewritten, skipped };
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
