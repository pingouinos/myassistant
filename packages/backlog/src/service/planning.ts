// Tâches des classeurs planning proposées pour relier une action (D-026).
// Lecture seule : backlog n'écrit jamais dans un planning.

import { getConfig, readPlanningTasks, PlanningTask } from '@myassistant/core';

export interface PlanningWorkbook {
  id: string;
  name: string;
  tasks: PlanningTask[];
  /** Classeur illisible (supprimé, accès retiré) : les autres restent proposés. */
  error?: string;
}

export function listPlanningTasks(): PlanningWorkbook[] {
  return getConfig().planningSpreadsheetIds.map(id => {
    try {
      const { workbookName, tasks } = readPlanningTasks(id);
      return { id, name: workbookName, tasks };
    } catch (e) {
      return { id, name: id, tasks: [], error: String((e as Error).message || e) };
    }
  });
}
