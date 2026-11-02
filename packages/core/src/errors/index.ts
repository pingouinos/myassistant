/** Erreurs typées : la catégorie d'échec se lit sans parser les messages. */

export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/** Colonne ou onglet attendu introuvable dans une feuille (voir core/data). */
export class SchemaError extends AppError {}
