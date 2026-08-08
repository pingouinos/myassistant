/**
 * Erreurs typées communes aux trois modules (ARCHITECTURE.md §4.8).
 * Chaque sous-classe existe pour que Logger_ et les handlers de jobs
 * puissent distinguer la catégorie d'échec sans parser des messages.
 */

export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/** Propriété de script manquante ou invalide (voir core/config). */
export class ConfigError extends AppError {}

/** Colonne/onglet attendu introuvable dans une feuille (voir core/data, core/referentiel). */
export class SchemaError extends AppError {}

/** LockService.waitLock() a expiré (protection intra-projet, ARCHITECTURE.md §4.4). */
export class LockTimeoutError extends AppError {}

/** Échec d'extraction de contenu (Drive, PDF, Slides...). */
export class ExtractionError extends AppError {}

/** Le référentiel n'est pas configuré, ou une entrée attendue n'y existe pas. */
export class ReferentielError extends AppError {}

/** Échec d'appel à l'API Docs v1 (backlog, connecteur notes de réunion). */
export class DocsApiError extends AppError {}

/** Échec d'appel à l'API Gmail (rag, ingestion par fils). */
export class GmailApiError extends AppError {}

/** Entrée utilisateur invalide (widget "Sources curées" de rag, formulaires...) — distincte de ConfigError, qui concerne une ScriptProperty. */
export class ValidationError extends AppError {}
