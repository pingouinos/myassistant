/**
 * Pré-classification par règles (ARCHITECTURE.md §5.1) : `REGLES_CLASSIFICATION`
 * (référentiel) associe un motif regex à une valeur de champ. L'humain
 * corrige ensuite dans DOCUMENTS/THREADS plutôt que de tout saisir à la
 * main — aucune règle ne doit être vue comme définitive.
 */

import { Referentiel } from '@plm-toolkit/core';

export interface ClassificationInput {
  title: string;
  text: string;
}

export interface ClassificationResult {
  projetCode: string;
  themes: string[];
  sousThemes: string[];
  logiciels: string[];
}

export function classifyDocument(input: ClassificationInput): ClassificationResult {
  const rules = Referentiel.reglesClassification();
  const haystack = `${input.title}\n${input.text}`;

  let projetCode = '';
  const themes = new Set<string>();
  const sousThemes = new Set<string>();
  const logiciels = new Set<string>();

  rules.forEach(rule => {
    let regex: RegExp;
    try {
      regex = new RegExp(rule.pattern, 'i');
    } catch {
      return; // motif invalide dans la feuille : ignoré plutôt que de faire planter tout le scan.
    }
    if (!regex.test(haystack)) return;

    if (rule.champ === 'projetCode' && !projetCode) projetCode = rule.valeur;
    if (rule.champ === 'themes') themes.add(rule.valeur);
    if (rule.champ === 'sousThemes') sousThemes.add(rule.valeur);
    if (rule.champ === 'logiciels') logiciels.add(rule.valeur);
  });

  return {
    projetCode,
    themes: Array.from(themes),
    sousThemes: Array.from(sousThemes),
    logiciels: Array.from(logiciels)
  };
}
