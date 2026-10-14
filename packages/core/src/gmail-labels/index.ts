/**
 * Labels Gmail de l'utilisateur, lus via le service avancé Gmail et le seul
 * scope `gmail.labels` (aucun mail n'est lu). Partagé par backlog (projets
 * et labels des actions, D-024) et planner (tags des tâches, D-028).
 */

import { Logger_ } from '../log';

export interface GmailLabel {
  id: string;
  name: string;
  /** Couleurs choisies dans Gmail ; absentes pour un label sans couleur. */
  backgroundColor?: string;
  textColor?: string;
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
    Logger_.warn('gmail-labels', 'Labels Gmail illisibles', message);
    return { labels: null, error: gmailErrorHint(message) };
  }
}

/** Labels Gmail de l'utilisateur, ou `null` si Gmail est inaccessible. */
export function readGmailLabels(): GmailLabel[] | null {
  return loadGmailLabels().labels;
}

