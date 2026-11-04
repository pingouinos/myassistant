/**
 * « Exporter › Pour Zoho Projects » — cœur pur. Écrit les tâches d'un projet
 * dans un CSV que l'assistant d'import de Zoho Projects sait lire :
 *
 * - une ligne par tâche, les parents avant leurs enfants ; « Task ID » vaut
 *   T1, T2… et « Parent Task ID » renvoie au parent (Zoho accepte 6 niveaux
 *   de sous-tâches, l'arbre en a au plus 6) ;
 * - « Predecessor » au format de Zoho : « T3 FS + 2d, T5 SS » (les quatre
 *   types de lien, décalage en jours travaillés comme ici) ;
 * - tags entre guillemets séparés par des virgules ; un jalon (objet à part
 *   dans Zoho) devient une tâche d'un jour avec le tag « Milestone » ;
 * - « MyAssistant ID » garde l'identifiant de la tâche : importé dans un
 *   champ personnalisé Zoho, il permettra de retrouver les tâches plus tard ;
 * - une colonne par champ personnalisé du projet, à associer dans Zoho.
 *
 * Ni Activité, ni observateurs, ni récurrence : l'import de Zoho ne les lit pas.
 */

import { TaskPayload, isDone } from './task';
import { FieldDef, FieldValues } from './fields';
import { parseDeps } from './deps';

export const MILESTONE_TAG = 'Milestone';

/** Statuts par défaut d'un projet Zoho ; l'assistant d'import permet de les réassocier. */
export const ZOHO_STATUS: Record<string, string> = {
  'Not started': 'Open',
  'In progress': 'In Progress',
  Waiting: 'On Hold',
  Blocked: 'On Hold',
  Done: 'Closed'
};

/** Zoho n'a que High, Medium, Low et None. */
export const ZOHO_PRIORITY: Record<string, string> = { P0: 'High', P1: 'High', P2: 'Medium', P3: 'Low' };

const BASE_HEADERS = [
  'Task ID', 'Task Name', 'Parent Task ID', 'Description', 'Owner', 'Start Date', 'End Date',
  'Priority', 'Status', '% Completed', 'Tags', 'Predecessor', 'MyAssistant ID'
];

export interface ZohoExport {
  csv: string;
  rows: number;
}

/** Une cellule CSV : entre guillemets si elle contient une virgule, un guillemet ou un saut de ligne. */
export function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/** Tâches dans l'ordre de l'arbre : chaque parent juste avant ses enfants, frères par ordre puis titre. */
export function treeOrder(tasks: TaskPayload[]): Array<{ task: TaskPayload; depth: number }> {
  const byId = new Map(tasks.map(t => [t.id, t]));
  const kids = new Map<string, TaskPayload[]>();
  const roots: TaskPayload[] = [];
  tasks.forEach(t => {
    if (t.parentId && t.parentId !== t.id && byId.has(t.parentId)) {
      const list = kids.get(t.parentId) || [];
      list.push(t);
      kids.set(t.parentId, list);
    } else {
      roots.push(t);
    }
  });
  const sort = (list: TaskPayload[]) => list.slice().sort((a, b) => (a.order || 0) - (b.order || 0) || a.title.localeCompare(b.title));
  const out: Array<{ task: TaskPayload; depth: number }> = [];
  const seen = new Set<string>();
  const visit = (t: TaskPayload, depth: number) => {
    if (seen.has(t.id)) return;
    seen.add(t.id);
    out.push({ task: t, depth });
    sort(kids.get(t.id) || []).forEach(c => visit(c, depth + 1));
  };
  sort(roots).forEach(t => visit(t, 0));
  // Boucle de parents dans le Sheet : les tâches restantes partent à la racine plutôt que de disparaître.
  sort(tasks.filter(t => !seen.has(t.id))).forEach(t => visit(t, 0));
  return out;
}

function fieldText(def: FieldDef, values: FieldValues): string {
  const v = values[def.id];
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return String(v);
}

/** Description, puis les liens et l'origine que Zoho n'a pas où ranger. */
export function taskNotes(t: TaskPayload): string {
  const parts: string[] = [];
  if (t.description.trim()) parts.push(t.description.trim());
  const links = t.links.filter(l => l.url || l.title).map(l => '- ' + (l.title && l.url ? l.title + ' : ' + l.url : l.url || l.title));
  if (links.length) parts.push('Links:\n' + links.join('\n'));
  if (t.sourceUrl) parts.push('Source: ' + (t.source ? t.source + ' : ' : '') + t.sourceUrl);
  return parts.join('\n\n');
}

export function zohoDates(t: TaskPayload): { start: string; end: string } {
  if (t.milestone) {
    const day = t.start || t.end || t.due;
    return { start: day, end: day };
  }
  if (t.inPlanning && (t.start || t.end)) return { start: t.start || t.end, end: t.end || t.start };
  return { start: '', end: t.due || t.end };
}

/** Le CSV complet, BOM UTF-8 compris (accents lus correctement par Zoho comme par Excel). */
export function zohoCsv(tasks: TaskPayload[], fields: FieldDef[]): ZohoExport {
  const ordered = treeOrder(tasks);
  const code = new Map<string, string>();
  ordered.forEach(({ task }, i) => code.set(task.id, 'T' + (i + 1)));

  const headers = BASE_HEADERS.concat(fields.map(f => f.name));
  const lines = [headers.map(csvCell).join(',')];
  ordered.forEach(({ task: t }) => {
    const { start, end } = zohoDates(t);
    const tags = t.tags.slice();
    if (t.milestone && !tags.some(x => x.toLowerCase() === MILESTONE_TAG.toLowerCase())) tags.push(MILESTONE_TAG);
    const preds = parseDeps(t.dependencies, t.id)
      .filter(d => code.has(d.id))
      .map(d => code.get(d.id) + ' ' + d.type + (d.lag ? (d.lag > 0 ? ' + ' : ' - ') + Math.abs(d.lag) + 'd' : ''));
    const owners = t.owners.map(o => o.email || o.name).filter(Boolean).join(', ');
    const row = [
      code.get(t.id),
      t.title,
      t.parentId && code.has(t.parentId) ? code.get(t.parentId) : '',
      taskNotes(t),
      owners,
      start,
      end,
      ZOHO_PRIORITY[t.priority] || 'None',
      ZOHO_STATUS[t.state] || 'Open',
      isDone(t.state) ? 100 : Math.max(0, Math.min(100, Math.round(t.progress || 0))),
      tags.map(x => '"' + x.replace(/"/g, '') + '"').join(','),
      preds.join(', '),
      t.id
    ].concat(fields.map(f => fieldText(f, t.fields || {})));
    lines.push(row.map(csvCell).join(','));
  });
  return { csv: '﻿' + lines.join('\r\n') + '\r\n', rows: ordered.length };
}

/** Nom du fichier téléchargé : code du projet et date du jour. */
export function zohoFileName(projectCode: string, day: string): string {
  const safe = String(projectCode || 'projet').replace(/[^A-Za-z0-9_-]+/g, '_');
  return safe + '_zoho_' + day + '.csv';
}
