/**
 * Projets proposés dans backlog = labels Gmail de l'utilisateur
 * (DECISIONS.md D-024). Le projet d'une action ou d'une décision est le nom
 * complet du label (ex. `PLM/Migration`), lisible tel quel dans la feuille
 * et par Gemini.
 *
 * Lecture seule, via le service avancé Gmail et le seul scope
 * `gmail.labels` : aucun mail n'est lu. Si l'API est indisponible (service
 * bloqué par l'administrateur, par exemple), on retombe sur l'onglet
 * PROJECTS pour que l'écran reste utilisable.
 */

import { Referentiel, Logger_ } from '@myassistant/core';

export interface ProjectOption {
  code: string;
  label: string;
}

/** Cœur pur : labels créés par l'utilisateur seulement (pas INBOX, STARRED...), triés, sans doublon. */
export function projectOptionsFromLabels(labels: Array<{ name?: string; type?: string }>): ProjectOption[] {
  const names = labels
    .filter(l => l.type === 'user' && !!l.name && !!l.name.trim())
    .map(l => (l.name as string).trim());
  return Array.from(new Set(names))
    .sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }))
    .map(name => ({ code: name, label: name }));
}

export function listProjectOptions(): ProjectOption[] {
  try {
    const response = Gmail.Users!.Labels!.list('me');
    return projectOptionsFromLabels(response.labels || []);
  } catch (e) {
    Logger_.warn('backlog.projects', 'Labels Gmail illisibles, repli sur PROJECTS', e instanceof Error ? e.message : String(e));
    return Referentiel.projects().map(p => ({ code: p.code, label: p.label }));
  }
}
