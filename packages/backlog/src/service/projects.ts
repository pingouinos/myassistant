/**
 * Projets de backlog = labels Gmail de l'utilisateur (DECISIONS.md D-024).
 * Gmail est maître : on ne choisit un projet que parmi ses labels, et un
 * label renommé dans Gmail renomme le projet des actions et décisions qui
 * le portent.
 *
 * Chaque ligne garde le NOM du label (lisible dans la feuille et par
 * Gemini) et son ID (`projectLabelId` / `projetLabelId`), qui seul permet
 * de suivre un renommage.
 *
 * Lecture seule, via le service avancé Gmail et le seul scope
 * `gmail.labels` : aucun mail n'est lu. Si l'API est indisponible, la liste
 * est vide et l'écran affiche pourquoi : jamais de repli silencieux sur un
 * autre référentiel, qui proposerait des projets qui ne sont pas des labels.
 */

import { Logger_ } from '@myassistant/core';

export interface GmailLabel {
  id: string;
  name: string;
  /** Couleurs choisies dans Gmail ; absentes pour un label sans couleur. */
  backgroundColor?: string;
  textColor?: string;
}

export interface ProjectOption {
  code: string;
  label: string;
  labelId: string;
  backgroundColor: string;
  textColor: string;
}

type RawLabel = { id?: string; name?: string; type?: string; color?: { backgroundColor?: string; textColor?: string } };

/** Cœur pur : labels créés par l'utilisateur seulement (pas INBOX, STARRED...), triés, sans doublon, avec leur couleur Gmail. */
export function userLabels(labels: RawLabel[]): GmailLabel[] {
  const byName: Record<string, GmailLabel> = {};
  labels.forEach(l => {
    const name = (l.name || '').trim();
    if (l.type !== 'user' || !name || !l.id || byName[name]) return;
    const label: GmailLabel = { id: l.id, name };
    if (l.color && l.color.backgroundColor) {
      label.backgroundColor = l.color.backgroundColor;
      label.textColor = l.color.textColor || '';
    }
    byName[name] = label;
  });
  return Object.keys(byName)
    .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }))
    .map(name => byName[name]);
}

/** Cœur pur : une erreur de l'API traduite en ce que l'utilisateur doit faire. */
export function gmailErrorHint(message: string): string {
  if (/Gmail is not defined|Gmail n'est pas défini/i.test(message)) {
    return "Le service Gmail n'est pas activé dans ce projet Apps Script : recopie appsscript.json depuis le dépôt, enregistre, puis rouvre l'application et accepte l'autorisation « labels Gmail ».";
  }
  if (/permission|insufficient|scope|autoris/i.test(message)) {
    return "L'autorisation de lire tes labels Gmail manque : recopie appsscript.json, puis rouvre l'application et accepte la nouvelle autorisation.";
  }
  if (/has not been used|is disabled|not enabled|admin/i.test(message)) {
    return "L'API Gmail est désactivée pour ce compte ou par l'administrateur de ton domaine : " + message;
  }
  return 'Labels Gmail illisibles : ' + message;
}

export interface GmailLabelsRead {
  labels: GmailLabel[] | null;
  /** Vide si la lecture a réussi ; sinon, quoi faire. */
  error: string;
}

export function loadGmailLabels(): GmailLabelsRead {
  try {
    return { labels: userLabels(Gmail.Users!.Labels!.list('me').labels || []), error: '' };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    Logger_.warn('backlog.projects', 'Labels Gmail illisibles', message);
    return { labels: null, error: gmailErrorHint(message) };
  }
}

/** Labels Gmail de l'utilisateur, ou `null` si Gmail est inaccessible. */
export function readGmailLabels(): GmailLabel[] | null {
  return loadGmailLabels().labels;
}

export function listProjectOptions(labels: GmailLabel[]): ProjectOption[] {
  return labels.map(l => ({
    code: l.name,
    label: l.name,
    labelId: l.id,
    backgroundColor: l.backgroundColor || '',
    textColor: l.textColor || ''
  }));
}

export interface ProjectRef {
  name: string;
  labelId: string;
}

function indexLabels(labels: GmailLabel[]): { byId: Record<string, GmailLabel>; byName: Record<string, GmailLabel> } {
  const byId: Record<string, GmailLabel> = {};
  const byName: Record<string, GmailLabel> = {};
  labels.forEach(l => {
    byId[l.id] = l;
    byName[l.name] = l;
  });
  return { byId, byName };
}

/**
 * Cœur pur du « Gmail maître » à la lecture, pour une référence : la
 * version à jour, ou `null` si rien ne change.
 *   - un ID connu dont le label a changé de nom → nouveau nom ;
 *   - pas encore d'ID mais un nom qui est exactement celui d'un label
 *     (ligne importée, saisie dans la feuille) → on mémorise l'ID.
 * Un label supprimé dans Gmail laisse la référence telle quelle.
 */
function refreshRef(ref: ProjectRef, index: ReturnType<typeof indexLabels>): ProjectRef | null {
  const name = (ref.name || '').trim();
  if (ref.labelId) {
    const label = index.byId[ref.labelId];
    return label && label.name !== name ? { name: label.name, labelId: label.id } : null;
  }
  return name && index.byName[name] ? { name, labelId: index.byName[name].id } : null;
}

/** Projet de chaque ligne : le correctif à appliquer, ou rien. */
export function planProjectRefresh<T extends ProjectRef & { id: string }>(rows: T[], labels: GmailLabel[]): Array<{ id: string } & ProjectRef> {
  const index = indexLabels(labels);
  const patches: Array<{ id: string } & ProjectRef> = [];
  rows.forEach(row => {
    const fresh = refreshRef(row, index);
    if (fresh) patches.push({ id: row.id, ...fresh });
  });
  return patches;
}

/** Labels complémentaires d'une action : noms et IDs, alignés par position. */
export interface LabelRefs {
  names: string[];
  ids: string[];
}

/** Labels complémentaires de chaque ligne : la liste à jour, ou rien. */
export function planLabelsRefresh(rows: Array<{ id: string } & LabelRefs>, labels: GmailLabel[]): Array<{ id: string } & LabelRefs> {
  const index = indexLabels(labels);
  const patches: Array<{ id: string } & LabelRefs> = [];
  rows.forEach(row => {
    let changed = false;
    const refs = row.names.map((name, i) => {
      const ref = { name, labelId: row.ids[i] || '' };
      const fresh = refreshRef(ref, index);
      if (fresh) changed = true;
      return fresh || ref;
    });
    if (changed) patches.push({ id: row.id, names: refs.map(r => r.name), ids: refs.map(r => r.labelId) });
  });
  return patches;
}

function notALabel(name: string): Error {
  return new Error(`« ${name} » n'est pas un de tes labels Gmail. Choisis un label existant, ou crée-le d'abord dans Gmail.`);
}

/**
 * Cœur pur du « Gmail maître » à l'écriture : la valeur saisie doit être un
 * label Gmail (ou vide). Seule exception, une valeur historique hors Gmail
 * qu'on ne touche pas : enregistrer le formulaire sans changer le projet
 * ne doit pas échouer sur une action importée.
 */
export function resolveProjectRef(value: string, current: ProjectRef | null, labels: GmailLabel[]): ProjectRef {
  const name = (value || '').trim();
  if (!name) return { name: '', labelId: '' };
  const label = labels.find(l => l.name === name);
  if (label) return { name: label.name, labelId: label.id };
  if (current && current.name === name) return current;
  throw notALabel(name);
}

/** Même règle pour les labels complémentaires, sans doublon. */
export function resolveLabelRefs(values: string[], current: LabelRefs | null, labels: GmailLabel[]): LabelRefs {
  const result: LabelRefs = { names: [], ids: [] };
  (values || []).forEach(value => {
    const name = (value || '').trim();
    if (!name || result.names.indexOf(name) !== -1) return;
    const i = current ? current.names.indexOf(name) : -1;
    const ref = resolveProjectRef(name, i === -1 ? null : { name, labelId: current!.ids[i] || '' }, labels);
    result.names.push(ref.name);
    result.ids.push(ref.labelId);
  });
  return result;
}
