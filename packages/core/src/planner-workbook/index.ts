/**
 * Structure du classeur Tasks/Resources de `planner` (ARCHITECTURE.md §5.4)
 * — vit dans `core`, pas dans `planner`, parce que deux consommateurs en
 * ont besoin : `planner` lui-même (`install/`, `service/setup.ts`) et le
 * futur écran d'administration de projet (issue #9, MyAssistant-Admin) qui
 * doit pouvoir créer un classeur planning vide pour un projet sans
 * dupliquer cette liste de colonnes une troisième fois.
 *
 * Volontairement sans données d'exemple ici — seulement la structure (en-
 * têtes). Le jeu de démonstration reste spécifique à l'écran de connexion
 * de `planner` (voir `setupSampleSheet`), pas quelque chose qu'un vrai
 * classeur de projet doit recevoir.
 */

import { ensureWorkbook } from '../data';

export const PLANNER_TASKS_HEADERS = ['ID', 'Task', 'Parent', 'Start Date', 'End Date', 'Progress', 'Dependencies', 'Resource', 'Tags', 'Color', 'Notes', 'Locked'];
export const PLANNER_RESOURCES_HEADERS = ['Name'];
export const PLANNER_TAGS_HEADERS = ['Name', 'Color'];

/** Crée (ou complète) un classeur Tasks + Resources + Tags vide pour un projet. */
export function ensurePlannerWorkbook(spreadsheetId: string, title: string, parentFolderId?: string): string {
  return ensureWorkbook(
    spreadsheetId,
    title,
    [
      ['Tasks', PLANNER_TASKS_HEADERS],
      ['Resources', PLANNER_RESOURCES_HEADERS],
      ['Tags', PLANNER_TAGS_HEADERS]
    ],
    parentFolderId
  );
}

/**
 * En-têtes reconnus pour chaque champ de la feuille Tasks (français,
 * anglais, variantes) — une seule liste, lue par `planner` (détection du
 * schéma) et par `backlog` (choix de la tâche planning d'une action).
 */
export const PLANNER_FIELD_SYNONYMS: Record<string, string[]> = {
  id: ['id', 'identifiant', 'code'],
  name: ['tache', 'nom', 'name', 'task', 'titre', 'libelle'],
  start: ['datedebut', 'debut', 'startdate', 'start', 'ddebut'],
  end: ['datefin', 'fin', 'enddate', 'end', 'dfin'],
  progress: ['avancement', 'progress', 'pourcentage', 'percent', 'avancementpourcent'],
  dependencies: ['dependances', 'dependencies', 'deps', 'predecesseurs', 'predecessors'],
  resource: ['ressource', 'resource', 'assigne', 'responsable', 'owner', 'assignee'],
  color: ['couleur', 'color', 'couleurhex', 'hexcolor'],
  parent: ['parent', 'tacheparent', 'tacheparente', 'parenttask', 'soustachede', 'phaseparente'],
  locked: ['locked', 'verrouille', 'verrouillee', 'verrou', 'lock', 'fige', 'figee'],
  tags: ['tags', 'tag', 'etiquette', 'etiquettes', 'label', 'labels']
};

/** « Date de début » → `datedebut` : sans accents, casse ni ponctuation. */
export function plannerHeaderKey(header: unknown): string {
  return String(header || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/** Champ Tasks reconnu pour un en-tête, ou null. */
export function plannerFieldOf(header: unknown): string | null {
  const key = plannerHeaderKey(header);
  for (const field in PLANNER_FIELD_SYNONYMS) {
    if (PLANNER_FIELD_SYNONYMS[field].indexOf(key) !== -1) return field;
  }
  return null;
}

export interface PlanningTask {
  /** `<ID du classeur>:<ID de la tâche>` : reste valable si la tâche est renommée. */
  ref: string;
  id: string;
  name: string;
  /** Chemin depuis la racine (« Lot 1 › Conception › Spec »), pour distinguer deux tâches de même nom. */
  path: string;
}

export function planningTaskRef(workbookId: string, taskId: string): string {
  return `${workbookId}:${taskId}`;
}

/** Lignes de la feuille Tasks (en-têtes compris) → tâches avec leur chemin, dans l'ordre de la feuille. */
export function parsePlanningTasks(workbookId: string, values: unknown[][]): PlanningTask[] {
  if (!values.length) return [];
  const col: Record<string, number> = {};
  values[0].forEach((header, index) => {
    const field = plannerFieldOf(header);
    if (field && col[field] === undefined) col[field] = index;
  });
  if (col.id === undefined || col.name === undefined) return [];
  const rows = values.slice(1)
    .map(row => ({
      id: String(row[col.id] ?? '').trim(),
      name: String(row[col.name] ?? '').trim(),
      parent: col.parent === undefined ? '' : String(row[col.parent] ?? '').trim()
    }))
    .filter(r => r.id && r.name);
  const byId: Record<string, { name: string; parent: string }> = {};
  rows.forEach(r => { byId[r.id] = r; });
  // Remonte les parents ; une boucle (tâche parente d'elle-même, cycle) s'arrête au premier retour.
  const pathOf = (id: string): string => {
    const names: string[] = [];
    const seen: Record<string, boolean> = {};
    for (let cur: string = id; byId[cur] && !seen[cur]; cur = byId[cur].parent) {
      seen[cur] = true;
      names.unshift(byId[cur].name);
    }
    return names.join(' › ');
  };
  return rows.map(r => ({ ref: planningTaskRef(workbookId, r.id), id: r.id, name: r.name, path: pathOf(r.id) }));
}

/** Tâches d'un classeur planning (feuille Tasks), et son nom. */
export function readPlanningTasks(workbookId: string): { workbookName: string; tasks: PlanningTask[] } {
  const ss = SpreadsheetApp.openById(workbookId);
  const sheet = ss.getSheetByName('Tasks');
  if (!sheet || sheet.getLastRow() < 1) return { workbookName: ss.getName(), tasks: [] };
  const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
  return { workbookName: ss.getName(), tasks: parsePlanningTasks(workbookId, values) };
}
