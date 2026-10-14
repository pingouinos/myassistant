/**
 * Tags des tâches = labels Gmail du compte qui a déployé planner
 * (DECISIONS.md D-028), comme les projets et labels des actions de backlog
 * (D-024). Gmail est maître : on choisit un tag parmi les labels, avec la
 * couleur choisie dans Gmail ; plus d'onglet « Tags » ni d'écran
 * d'administration pour les créer. Une tâche garde le NOM du label en
 * texte (colonne Tags) ; un tag qui n'est pas (ou plus) un label reste
 * affiché, en gris.
 */

import { loadGmailLabels } from '@myassistant/core';
import { CACHE_KEYS, cacheGet, cacheSet } from './cache';

export interface TagDef {
  name: string;
  /** Fond et texte choisis dans Gmail ; vides pour un label sans couleur. */
  color: string;
  textColor: string;
}

export interface TagsRead {
  tags: TagDef[];
  /** Vide si la lecture a réussi ; sinon, quoi faire. */
  error: string;
}

export function readTags(forceRefresh = false): TagsRead {
  if (!forceRefresh) {
    const cached = cacheGet<TagDef[]>(CACHE_KEYS.TAGS);
    if (cached) return { tags: cached, error: '' };
  }
  const read = loadGmailLabels();
  if (!read.labels) return { tags: [], error: read.error };
  const tags = read.labels.map(l => ({ name: l.name, color: l.backgroundColor || '', textColor: l.textColor || '' }));
  cacheSet(CACHE_KEYS.TAGS, tags);
  return { tags, error: '' };
}

export function getTagsList(forceRefresh = false): TagDef[] {
  return readTags(forceRefresh).tags;
}
