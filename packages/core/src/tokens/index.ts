/**
 * Estimation de volume en tokens (ARCHITECTURE.md §6.4).
 *
 * Vit dans `core` et non dans `rag/renderer` parce que deux étapes très
 * éloignées en ont besoin : le chunker, qui mesure chaque chunk au moment
 * où son texte est en main, et le renderer, qui mesure les fichiers
 * assemblés. Le renderer importe déjà le chunker — l'inverse serait
 * circulaire.
 *
 * Approximation volontaire : un ratio caractères/token, pas un vrai
 * tokenizer. Aucun tokenizer n'est disponible en Apps Script, et un
 * embarquer coûterait plus cher que la précision gagnée — la jauge sert à
 * décider « faut-il alléger », pas à facturer.
 */

/** Ratio observé sur du français technique : ~3,5 caractères par token. */
export const CHARS_PER_TOKEN = 3.5;

export function estimateTokens(content: string): number {
  return Math.ceil((content || '').length / CHARS_PER_TOKEN);
}

/**
 * Budget total du GEM. Constante et non configuration : c'est une limite du
 * produit Gemini, pas un arbitrage d'exploitant (celui-ci se pose par
 * source, via `gemTokenBudgetPerSource`).
 */
export const GEM_TOKEN_BUDGET = 1_000_000;

/** Part du budget consommée, en pourcentage à deux décimales. */
export function budgetUsedPercent(tokens: number): number {
  return Math.round((tokens / GEM_TOKEN_BUDGET) * 10000) / 100;
}
