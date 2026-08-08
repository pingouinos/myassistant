/**
 * Pré-classification par règles (ARCHITECTURE.md §5.1) : `CLASSIFICATION_RULES`
 * (référentiel) associe un motif regex à une valeur de champ. L'humain
 * corrige ensuite dans DOCUMENTS/THREADS plutôt que de tout saisir à la
 * main — aucune règle ne doit être vue comme définitive.
 */

import { Referentiel } from '@myassistant/core';

export interface ClassificationInput {
  title: string;
  text: string;
}

export interface ClassificationResult {
  projectCode: string;
  themes: string[];
  subThemes: string[];
  software: string[];
}

export function classifyDocument(input: ClassificationInput): ClassificationResult {
  const rules = Referentiel.classificationRules();
  const haystack = `${input.title}\n${input.text}`;

  let projectCode = '';
  const themes = new Set<string>();
  const subThemes = new Set<string>();
  const software = new Set<string>();

  rules.forEach(rule => {
    let regex: RegExp;
    try {
      regex = new RegExp(rule.pattern, 'i');
    } catch {
      return; // motif invalide dans la feuille : ignoré plutôt que de faire planter tout le scan.
    }
    if (!regex.test(haystack)) return;

    if (rule.field === 'projectCode' && !projectCode) projectCode = rule.value;
    if (rule.field === 'themes') themes.add(rule.value);
    if (rule.field === 'subThemes') subThemes.add(rule.value);
    if (rule.field === 'software') software.add(rule.value);
  });

  return {
    projectCode,
    themes: Array.from(themes),
    subThemes: Array.from(subThemes),
    software: Array.from(software)
  };
}
