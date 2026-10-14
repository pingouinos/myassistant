/**
 * Actions de backlog reliées aux tâches du planning actif (DECISIONS.md
 * D-026) : planner lit l'onglet ACTIONS de MyAssistant_Data, en lecture
 * seule, et regroupe par tâche celles dont `planningTaskRef` désigne ce
 * classeur (`<ID classeur>:<ID tâche>`). backlog reste le seul écrivain.
 */

import { getConfig } from '@myassistant/core';
import { getActiveSpreadsheetId } from './config';

export interface TaskAction {
  id: string;
  description: string;
  owner: string;
  /** AAAA-MM-JJ ou vide. */
  dueDate: string;
  status: string;
  priority: string;
  done: boolean;
  blocked: boolean;
  /** Pas terminée et échéance dépassée. */
  late: boolean;
}

export interface TaskActionsResult {
  /** false : MyAssistant_Data non renseigné dans les réglages de planner. */
  configured: boolean;
  /** Classeur ou onglet illisible (accès retiré...) : le planning s'affiche quand même. */
  error?: string;
  byTask: Record<string, TaskAction[]>;
}

const DONE = /^(done|termin|clos|closed|fait)/i;
const BLOCKED = /^(blocked|bloqu)/i;

/**
 * Lignes d'ACTIONS (en-têtes compris, dates déjà en AAAA-MM-JJ) → actions
 * par ID de tâche du classeur `workbookId`. Les lignes supprimées
 * (`status` = deleted) sont ignorées ; à l'intérieur d'une tâche, les
 * actions ouvertes d'abord, par échéance.
 */
export function groupActionsByTask(values: unknown[][], workbookId: string, today: string): Record<string, TaskAction[]> {
  const out: Record<string, TaskAction[]> = {};
  if (!values.length || !workbookId) return out;
  const col: Record<string, number> = {};
  values[0].forEach((h, i) => { col[String(h || '').trim()] = i; });
  if (col.planningTaskRef === undefined) return out;
  const cell = (row: unknown[], name: string) => (col[name] === undefined ? '' : String(row[col[name]] ?? '').trim());
  const prefix = workbookId + ':';
  values.slice(1).forEach(row => {
    const ref = cell(row, 'planningTaskRef');
    if (ref.indexOf(prefix) !== 0 || cell(row, 'status') === 'deleted') return;
    const taskId = ref.slice(prefix.length);
    const status = cell(row, 'statusCode');
    const dueDate = /^\d{4}-\d{2}-\d{2}/.test(cell(row, 'dueDate')) ? cell(row, 'dueDate').slice(0, 10) : '';
    const done = DONE.test(status);
    (out[taskId] = out[taskId] || []).push({
      id: cell(row, 'id'),
      description: cell(row, 'description'),
      owner: cell(row, 'owner'),
      dueDate,
      status,
      priority: cell(row, 'priority'),
      done,
      blocked: !done && BLOCKED.test(status),
      late: !done && !!dueDate && dueDate < today
    });
  });
  Object.keys(out).forEach(id => {
    out[id].sort((a, b) => Number(a.done) - Number(b.done) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  });
  return out;
}

export function getTaskActions(): TaskActionsResult {
  const dataId = getConfig().dataSpreadsheetId;
  const workbookId = getActiveSpreadsheetId();
  if (!dataId || !workbookId) return { configured: false, byTask: {} };
  try {
    const sheet = SpreadsheetApp.openById(dataId).getSheetByName('ACTIONS');
    if (!sheet || sheet.getLastRow() < 2) return { configured: true, byTask: {} };
    const tz = Session.getScriptTimeZone();
    const values = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues()
      .map(row => row.map(v => (v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : v)));
    const today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
    return { configured: true, byTask: groupActionsByTask(values, workbookId, today) };
  } catch (e) {
    return { configured: true, error: String((e as Error).message || e), byTask: {} };
  }
}
