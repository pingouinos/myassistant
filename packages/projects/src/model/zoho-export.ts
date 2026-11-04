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
 * Options (`ZohoExportOptions`) : tout le projet, ou seulement les jalons et
 * les tâches portant un tag (avec leurs ancêtres, pour garder la structure) ;
 * profondeur maximale, les tâches plus profondes remontant sous leur ancêtre
 * du dernier niveau gardé (le portail Zoho peut limiter les niveaux).
 * `zohoDateChanges` liste, pour le même choix de tâches, les dates qui ont
 * bougé depuis une version figée : ce qui est à reporter à la main dans Zoho.
 *
 * Ni Activité, ni observateurs, ni récurrence : l'import de Zoho ne les lit pas.
 */

import { TaskPayload, isDone } from './task';
import { FieldDef, FieldValues } from './fields';
import { parseDeps } from './deps';
import { BaselineTask } from './versions';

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
const PRIORITY: Record<string, string> = { P0: 'High', P1: 'High', P2: 'Medium', P3: 'Low' };

const BASE_HEADERS = [
  'Task ID', 'Task Name', 'Parent Task ID', 'Description', 'Owner', 'Start Date', 'End Date',
  'Priority', 'Status', '% Completed', 'Tags', 'Predecessor', 'MyAssistant ID'
];

export interface ZohoExportOptions {
  /** `all` : tout le projet ; `key` : jalons et tâches portant `tag`, avec leurs ancêtres. */
  scope: 'all' | 'key';
  tag: string;
  /** Niveaux gardés, 1 à 6 ; au-delà, une tâche remonte sous son ancêtre du dernier niveau. */
  maxDepth: number;
}

export const DEFAULT_EXPORT_OPTIONS: ZohoExportOptions = { scope: 'all', tag: '', maxDepth: 6 };

export function normalizeExportOptions(input: Partial<ZohoExportOptions> | null | undefined): ZohoExportOptions {
  const o = input || {};
  const depth = Math.round(Number(o.maxDepth));
  return {
    scope: o.scope === 'key' ? 'key' : 'all',
    tag: String(o.tag || '').trim(),
    maxDepth: depth >= 1 && depth <= 6 ? depth : DEFAULT_EXPORT_OPTIONS.maxDepth
  };
}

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

/** Est retenue par le choix `key` : un jalon, ou une tâche portant le tag (sans tenir compte de la casse). */
function isKey(t: TaskPayload, tag: string): boolean {
  const wanted = tag.toLowerCase();
  return t.milestone || (!!wanted && t.tags.some(x => x.toLowerCase() === wanted));
}

/**
 * Tâches exportées, dans l'ordre de l'arbre, avec leur parent dans l'export :
 * choix `key` (tâches retenues et leurs ancêtres), puis plafond de profondeur.
 */
export function selectForExport(tasks: TaskPayload[], options: ZohoExportOptions): TaskPayload[] {
  const ordered = treeOrder(tasks);
  const byId = new Map(tasks.map(t => [t.id, t]));
  const parentOf = new Map<string, string>();
  const stack: string[] = [];
  ordered.forEach(({ task, depth }) => {
    stack.length = depth;
    parentOf.set(task.id, depth ? stack[depth - 1] : '');
    stack.push(task.id);
  });
  let kept = new Set(ordered.map(o => o.task.id));
  if (options.scope === 'key') {
    kept = new Set();
    ordered.forEach(({ task }) => {
      if (!isKey(task, options.tag)) return;
      for (let id = task.id; id && !kept.has(id); id = parentOf.get(id) || '') kept.add(id);
    });
  }
  const chainOf = (id: string): string[] => {
    const chain: string[] = [];
    for (let p = parentOf.get(id) || ''; p; p = parentOf.get(p) || '') chain.unshift(p);
    return chain;
  };
  return ordered.filter(o => kept.has(o.task.id)).map(({ task }) => {
    const chain = chainOf(task.id);
    const parent = chain.length >= options.maxDepth ? chain[options.maxDepth - 2] || '' : chain[chain.length - 1] || '';
    return parent === task.parentId ? task : { ...(byId.get(task.id) as TaskPayload), parentId: parent };
  });
}

function fieldText(def: FieldDef, values: FieldValues): string {
  const v = values[def.id];
  if (v === undefined || v === null || v === '') return '';
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  return String(v);
}

/** Description, puis les liens et l'origine que Zoho n'a pas où ranger. */
function description(t: TaskPayload): string {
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
export function zohoCsv(all: TaskPayload[], fields: FieldDef[], options: ZohoExportOptions = DEFAULT_EXPORT_OPTIONS): ZohoExport {
  const ordered = treeOrder(selectForExport(all, options));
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
      description(t),
      owners,
      start,
      end,
      PRIORITY[t.priority] || 'None',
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

function dayNumber(iso: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000 : null;
}

const CHANGE_HEADERS = ['MyAssistant ID', 'Task Name', 'Milestone', 'Change', 'Old Start', 'New Start', 'Old End', 'New End', 'End Slip (days)', 'Status'];

/**
 * Dates à reporter dans Zoho : pour les tâches du même choix que l'export,
 * celles dont le début ou la fin diffère de la version figée `baseline`, et
 * celles apparues depuis (« New »). Tri par glissement de fin décroissant.
 */
export function zohoDateChanges(all: TaskPayload[], baseline: BaselineTask[], options: ZohoExportOptions): ZohoExport {
  const before = new Map(baseline.map(b => [b.id, b]));
  const rows: Array<{ slip: number; cells: unknown[] }> = [];
  selectForExport(all, options).forEach(t => {
    const { start, end } = zohoDates(t);
    const b = before.get(t.id);
    const oldStart = b ? (b.milestone ? b.start || b.end : b.start) : '';
    const oldEnd = b ? (b.milestone ? b.end || b.start : b.end) : '';
    if (b && oldStart === start && oldEnd === end) return;
    if (!b && !start && !end) return;
    const a = dayNumber(oldEnd);
    const z = dayNumber(end);
    const slip = a !== null && z !== null ? z - a : 0;
    rows.push({
      slip,
      cells: [t.id, t.title, t.milestone ? 'Yes' : '', b ? 'Moved' : 'New', oldStart, start, oldEnd, end, b && a !== null && z !== null ? slip : '', ZOHO_STATUS[t.state] || 'Open']
    });
  });
  rows.sort((x, y) => y.slip - x.slip);
  const lines = [CHANGE_HEADERS.map(csvCell).join(',')].concat(rows.map(r => r.cells.map(csvCell).join(',')));
  return { csv: '\uFEFF' + lines.join('\r\n') + '\r\n', rows: rows.length };
}

/** Nom du fichier téléchargé : code du projet, nature et date du jour. */
export function zohoFileName(projectCode: string, day: string, kind = 'zoho'): string {
  const safe = String(projectCode || 'projet').replace(/[^A-Za-z0-9_-]+/g, '_');
  return safe + '_' + kind + '_' + day + '.csv';
}
