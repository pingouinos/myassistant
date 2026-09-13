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
