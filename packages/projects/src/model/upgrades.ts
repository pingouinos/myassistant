/**
 * Évolutions du modèle des classeurs projet (DECISIONS.md D-030).
 *
 * Chaque classeur projet porte le numéro de version de son modèle (onglet
 * caché `_Meta`). À l'ouverture par un éditeur ou un admin, et depuis
 * l'Administration pour tous les projets d'un coup, les étapes en retard
 * s'appliquent dans l'ordre.
 *
 * Pour faire évoluer le modèle :
 *   - ajouter un champ : l'ajouter au schéma (model/task.ts…) avec
 *     `autoCreate`. La colonne est créée à la première écriture ; une étape
 *     `ensureColumns` la pose tout de suite dans tous les classeurs ;
 *   - renommer un champ : changer `column`, mettre l'ancien nom dans
 *     `aliases` (lu tant que le classeur n'est pas à jour), et ajouter une
 *     étape `renameColumn` ;
 *   - ne jamais supprimer une colonne : on arrête de la lire, ses données
 *     restent dans le Sheet ;
 *   - incrémenter SCHEMA_VERSION et mettre à jour les modèles .xlsx
 *     (scripts/lib/sheet-schemas.mjs, `npm run templates`).
 */

import { FIELDS_HEADERS, FIELDS_SHEET, PROJECT_SHEETS, SETTINGS_HEADERS, SETTINGS_SHEET, TASKS_SHEET, VERSIONS_HEADERS, VERSIONS_SHEET } from './schema';

export interface WorkbookOps {
  /** En-têtes de la ligne 1, ou null si l'onglet n'existe pas. */
  headers(sheet: string): string[] | null;
  /** Crée l'onglet s'il manque, puis ajoute à droite les en-têtes absents. */
  ensureColumns(sheet: string, headers: string[]): void;
  /** Renomme un en-tête s'il existe et que le nouveau nom n'existe pas déjà. */
  renameColumn(sheet: string, from: string, to: string): void;
}

export interface Upgrade {
  version: number;
  summary: string;
  apply(ops: WorkbookOps): void;
}

export const UPGRADES: Upgrade[] = [
  {
    version: 1,
    summary: 'Modèle initial : Tasks, Members, Tags, Activity.',
    apply: ops => PROJECT_SHEETS.forEach(([sheet, headers]) => ops.ensureColumns(sheet, headers))
  },
  {
    version: 2,
    summary: 'Tasks : colonne « locked » (verrou du Gantt).',
    apply: ops => ops.ensureColumns(TASKS_SHEET, ['locked'])
  },
  {
    version: 3,
    summary: 'Onglet « Versions » (versions figées du planning).',
    apply: ops => ops.ensureColumns(VERSIONS_SHEET, VERSIONS_HEADERS)
  },
  {
    version: 4,
    summary: 'Onglet « Settings » (réglages du projet : jours travaillés).',
    apply: ops => ops.ensureColumns(SETTINGS_SHEET, SETTINGS_HEADERS)
  },
  {
    version: 5,
    summary: 'Tasks : colonne « recurrence » (séries de tâches récurrentes).',
    apply: ops => ops.ensureColumns(TASKS_SHEET, ['recurrence'])
  },
  {
    version: 6,
    summary: 'Champs personnalisés : onglet « Fields » et colonne Tasks « customFields ».',
    apply: ops => {
      ops.ensureColumns(FIELDS_SHEET, FIELDS_HEADERS);
      ops.ensureColumns(TASKS_SHEET, ['customFields']);
    }
  },
  {
    version: 7,
    summary: 'Tasks : colonne « template » (tâches modèles).',
    apply: ops => ops.ensureColumns(TASKS_SHEET, ['template'])
  },
  {
    version: 8,
    summary: 'Tasks : colonne « activeFields » (champs affichés sur la carte, repris des modèles).',
    apply: ops => ops.ensureColumns(TASKS_SHEET, ['activeFields'])
  },
  {
    version: 9,
    summary: 'Versions : colonnes « dependencies » et « order » (liens et ordre du Gantt figés).',
    apply: ops => ops.ensureColumns(VERSIONS_SHEET, ['dependencies', 'order'])
  },
  {
    version: 10,
    // Aucune colonne : l'onglet est écrit par le service à la fin de chaque mise à niveau (service/readme.ts).
    summary: 'Onglet « README » (description du projet et dictionnaire des onglets, pour la lecture par l\'IA).',
    apply: () => undefined
  },
  {
    version: 11,
    summary: 'Tasks : colonne « watchers » (observateurs prévenus à la clôture).',
    apply: ops => ops.ensureColumns(TASKS_SHEET, ['watchers'])
  },
  {
    version: 12,
    summary: 'Tasks : colonne « effort » (charge estimée en jours, vue « Charge »).',
    apply: ops => ops.ensureColumns(TASKS_SHEET, ['effort'])
  },
  {
    version: 13,
    summary: 'Tasks : colonne « assignments » (% d\'affectation de chaque porteur, à la MS Project).',
    apply: ops => ops.ensureColumns(TASKS_SHEET, ['assignments'])
  }
];

export const SCHEMA_VERSION = UPGRADES[UPGRADES.length - 1].version;

export function pendingUpgrades(current: number): Upgrade[] {
  return UPGRADES.filter(u => u.version > (Number(current) || 0));
}

/** Colonnes attendues absentes d'un classeur, par onglet. */
export function missingColumns(ops: WorkbookOps): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  PROJECT_SHEETS.forEach(([sheet, expected]) => {
    const have = ops.headers(sheet);
    const missing = have ? expected.filter(h => have.indexOf(h) === -1) : expected.slice();
    if (missing.length) out[sheet] = missing;
  });
  return out;
}
