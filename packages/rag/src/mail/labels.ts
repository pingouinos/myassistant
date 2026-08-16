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
  return projects
    .filter(p => p.gmailLabelIds.length && isProjectAutomationEnabled(p.projectStatus))
    .flatMap(p => p.gmailLabelIds.map(labelId => ({ project: p, labelId })));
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
  skipped: number;
}

/**
 * Importe les labels Gmail créés par l'utilisateur dans le référentiel
 * `LABELS` (classification de contenu, voir core/labels) — additif
 * uniquement, jamais de suppression d'un label déjà présent. Gmail sert de
 * référentiel : un label renommé dans Gmail après un premier import produit
 * une nouvelle ligne au prochain import plutôt qu'un renommage en place —
 * un suivi par ID Gmail (vraie synchronisation bidirectionnelle) est un
 * chantier séparé, volontairement pas fait ici.
 */
export function importGmailLabelsAsClassificationLabels(): GmailLabelImportResult {
  const gmailLabels = listUserGmailLabels();
  let imported = 0;
  let skipped = 0;
  gmailLabels.forEach(gmailLabel => {
    const code = sanitizeLabelCode(gmailLabel.name);
    if (!code) {
      skipped++;
      return;
    }
    Referentiel.upsertLabel({ code, label: gmailLabel.name });
    imported++;
  });
  return { imported, skipped };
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
