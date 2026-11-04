/**
 * Synchro à sens unique vers Zoho Projects (DECISIONS.md D-038) — cœur pur.
 *
 * L'application reste maître : à chaque envoi, elle compare les tâches du
 * projet à ce qu'elle a déjà poussé (onglet `ZohoSync`, une ligne par tâche
 * envoyée) et en tire une liste d'opérations, appliquée dans l'ordre par
 * service/zoho.ts :
 *
 *   1. suppressions : tâches disparues, ou changées de parent (Zoho ne sait
 *      pas déplacer une tâche sous un autre parent par son API : on la
 *      supprime et on la recrée, avec sa branche) ;
 *   2. créations, parents d'abord ;
 *   3. mises à jour des tâches dont le contenu poussé a changé ;
 *   4. statuts ouverts (du haut vers le bas : Zoho refuse de rouvrir une
 *      sous-tâche sous un parent fermé) ;
 *   5. dépendances retirées puis ajoutées ;
 *   6. statuts fermés (du bas vers le haut : fermer un parent ferme ses
 *      sous-tâches).
 *
 * Ce qui est modifié dans Zoho est écrasé au prochain envoi des champs
 * concernés ; ce qui n'y est pas poussé (commentaires, pièces jointes,
 * temps passé) y reste tant que la tâche n'est pas recréée.
 */

import { TaskPayload, isDone } from './task';
import { parseDeps } from './deps';
import { ZOHO_PRIORITY, taskNotes, treeOrder, zohoDates } from './zoho-export';

/** Ce qui a été poussé pour une tâche (une ligne de l'onglet ZohoSync). */
export interface ZohoSyncRow {
  taskId: string;
  zohoId: string;
  /** Parent (id MyAssistant) au moment de l'envoi : s'il change, la tâche est recréée. */
  parentId: string;
  /** Empreinte des champs poussés. */
  signature: string;
  /** Statut Zoho poussé (id). */
  statusId: string;
  /** Liens poussés, « précédente|type|décalage » séparés par « ; ». */
  links: string;
}

export interface ZohoStatus {
  id: string;
  name: string;
  /** « open » ou « closed ». */
  type: string;
  isDefault: boolean;
}

export interface ZohoContext {
  /** E-mail (minuscules) → identifiant Zoho de la personne (ZUID), pour les membres du projet Zoho. */
  users: Record<string, string>;
  statuses: ZohoStatus[];
}

export type ZohoFields = Record<string, string>;

export type ZohoOp =
  | { kind: 'delete'; taskId: string; zohoId: string; title: string }
  | { kind: 'create'; taskId: string; parentTaskId: string; fields: ZohoFields; signature: string; title: string }
  | { kind: 'update'; taskId: string; fields: ZohoFields; signature: string; title: string }
  | { kind: 'status'; taskId: string; statusId: string; title: string }
  | { kind: 'unlink'; taskId: string; predTaskId: string; link: string; title: string }
  | { kind: 'link'; taskId: string; predTaskId: string; type: string; lag: number; link: string; title: string };

export interface ZohoPlan {
  ops: ZohoOp[];
  /** Responsables sans compte dans le projet Zoho (écrits dans la description). */
  unknownOwners: string[];
}

/** AAAA-MM-JJ → MM-JJ-AAAA, le format de l'API Zoho. */
export function zohoDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[2]}-${m[3]}-${m[1]}` : '';
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Empreinte courte et stable (FNV-1a 32 bits) d'un texte. */
export function fingerprint(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Statut Zoho voulu pour un état MyAssistant : par nom d'abord, sinon le statut ouvert par défaut ou le premier fermé. */
export function zohoStatusFor(state: string, statuses: ZohoStatus[]): string {
  const byName = (name: string) => statuses.find(s => s.name.trim().toLowerCase() === name.toLowerCase());
  const open = statuses.filter(s => s.type !== 'closed');
  const closed = statuses.filter(s => s.type === 'closed');
  const fallbackOpen = open.find(s => s.isDefault) || open[0];
  if (isDone(state)) {
    const hit = byName('Closed');
    return (hit && hit.type === 'closed' ? hit : closed[0] || hit || fallbackOpen || { id: '' }).id;
  }
  const wanted = state === 'In progress' ? ['In Progress'] : state === 'Waiting' || state === 'Blocked' ? ['On Hold', state] : ['Open'];
  for (const name of wanted) {
    const hit = byName(name);
    if (hit && hit.type !== 'closed') return hit.id;
  }
  return (fallbackOpen || { id: '' }).id;
}

/** Statut qu'une tâche reçoit à sa création dans Zoho. */
export function zohoDefaultStatus(statuses: ZohoStatus[]): string {
  const open = statuses.filter(s => s.type !== 'closed');
  return ((open.find(s => s.isDefault) || open[0]) || { id: '' }).id;
}

function isClosedStatus(id: string, statuses: ZohoStatus[]): boolean {
  const s = statuses.find(x => x.id === id);
  return !!s && s.type === 'closed';
}

/**
 * Champs envoyés pour une tâche. Les tags, et les responsables absents du
 * projet Zoho, passent en fin de description : l'API ne les rattache pas.
 */
export function zohoFields(t: TaskPayload, ctx: ZohoContext): { fields: ZohoFields; unknownOwners: string[] } {
  const zuids: string[] = [];
  const unknown: string[] = [];
  t.owners.forEach(o => {
    const id = o.email ? ctx.users[o.email.trim().toLowerCase()] : '';
    if (id) zuids.push(id);
    else unknown.push(o.email || o.name);
  });
  const notes: string[] = [];
  const base = taskNotes(t);
  if (base) notes.push(base);
  if (t.tags.length) notes.push('Tags: ' + t.tags.join(', '));
  if (t.milestone) notes.push('Milestone');
  if (unknown.length) notes.push('Owner: ' + unknown.join(', '));
  notes.push('MyAssistant ID: ' + t.id);
  const { start, end } = zohoDates(t);
  const fields: ZohoFields = {
    name: t.title.trim().slice(0, 250) || t.id,
    description: escapeHtml(notes.join('\n\n')).replace(/\r?\n/g, '<br>'),
    priority: ZOHO_PRIORITY[t.priority] || 'None',
    person_responsible: zuids.length ? zuids.join(',') : '0'
  };
  if (start && end) {
    fields.start_date = zohoDate(start);
    fields.end_date = zohoDate(end);
  }
  // Zoho n'accepte que des dizaines, de 10 à 100 ; une tâche terminée est fermée par son statut.
  const pct = Math.round((t.progress || 0) / 10) * 10;
  if (!isDone(t.state) && pct >= 10) fields.percent_complete = String(Math.min(100, pct));
  return { fields, unknownOwners: unknown };
}

export function signatureOf(fields: ZohoFields): string {
  return fingerprint(JSON.stringify(Object.keys(fields).sort().map(k => [k, fields[k]])));
}

function linkKey(pred: string, type: string, lag: number): string {
  return pred + '|' + type + '|' + lag;
}

function parseLinkKey(key: string): { pred: string; type: string; lag: number } | null {
  const [pred, type, lag] = key.split('|');
  return pred ? { pred, type: type || 'FS', lag: Number(lag) || 0 } : null;
}

export function splitLinks(links: string): string[] {
  return String(links || '').split(';').map(s => s.trim()).filter(Boolean);
}

/**
 * Opérations pour aligner Zoho sur les tâches données (sans modèles ni
 * corbeille). `rows` : ce qui a déjà été poussé.
 */
export function planZohoPush(tasks: TaskPayload[], rows: ZohoSyncRow[], ctx: ZohoContext): ZohoPlan {
  const ordered = treeOrder(tasks);
  const live = new Map(tasks.map(t => [t.id, t]));
  const parentOf = (t: TaskPayload) => (t.parentId && t.parentId !== t.id && live.has(t.parentId) ? t.parentId : '');
  const pushed = new Map(rows.filter(r => r.taskId && r.zohoId).map(r => [r.taskId, r]));
  const title = (id: string) => (live.get(id) || { title: id }).title;

  // Tâches à recréer : parent changé, ou parent lui-même recréé ou jamais poussé.
  const recreate = new Set<string>();
  ordered.forEach(({ task: t }) => {
    const row = pushed.get(t.id);
    if (!row) return;
    const parent = parentOf(t);
    if (row.parentId !== parent || (parent && (recreate.has(parent) || !pushed.has(parent)))) recreate.add(t.id);
  });

  const ops: ZohoOp[] = [];
  // 1. Suppressions : seulement le haut de chaque branche, Zoho supprime les sous-tâches avec leur parent.
  const gone = new Set<string>();
  pushed.forEach((_row, id) => { if (!live.has(id) || recreate.has(id)) gone.add(id); });
  gone.forEach(id => {
    const row = pushed.get(id) as ZohoSyncRow;
    if (row.parentId && gone.has(row.parentId)) return;
    ops.push({ kind: 'delete', taskId: id, zohoId: row.zohoId, title: title(id) });
  });

  // 2. et 3. Créations et mises à jour, dans l'ordre de l'arbre.
  const unknownOwners = new Set<string>();
  const known = (id: string) => pushed.has(id) && !gone.has(id);
  ordered.forEach(({ task: t }) => {
    const { fields, unknownOwners: unknown } = zohoFields(t, ctx);
    unknown.forEach(u => unknownOwners.add(u));
    const signature = signatureOf(fields);
    if (!known(t.id)) {
      const create = { ...fields };
      if (create.person_responsible === '0') delete create.person_responsible;
      ops.push({ kind: 'create', taskId: t.id, parentTaskId: parentOf(t), fields: create, signature, title: t.title });
    } else if ((pushed.get(t.id) as ZohoSyncRow).signature !== signature) {
      ops.push({ kind: 'update', taskId: t.id, fields, signature, title: t.title });
    }
  });

  // Statuts voulus ; une tâche créée part avec le statut par défaut.
  const defaultId = zohoDefaultStatus(ctx.statuses);
  const statusOps: Array<{ op: ZohoOp; closed: boolean; index: number }> = [];
  ordered.forEach(({ task: t }, index) => {
    const wanted = zohoStatusFor(t.state, ctx.statuses);
    if (!wanted) return;
    const current = known(t.id) ? (pushed.get(t.id) as ZohoSyncRow).statusId : defaultId;
    if (current === wanted) return;
    statusOps.push({ op: { kind: 'status', taskId: t.id, statusId: wanted, title: t.title }, closed: isClosedStatus(wanted, ctx.statuses), index });
  });
  statusOps.filter(s => !s.closed).forEach(s => ops.push(s.op));

  // 5. Dépendances : liens poussés absents ou changés retirés, liens voulus ajoutés.
  ordered.forEach(({ task: t }) => {
    const wanted = parseDeps(t.dependencies, t.id).filter(d => live.has(d.id)).map(d => linkKey(d.id, d.type, d.lag));
    const had = known(t.id) ? splitLinks((pushed.get(t.id) as ZohoSyncRow).links).filter(k => {
      const l = parseLinkKey(k);
      return !!l && known(l.pred);
    }) : [];
    had.filter(k => wanted.indexOf(k) === -1).forEach(k => {
      const l = parseLinkKey(k) as { pred: string };
      ops.push({ kind: 'unlink', taskId: t.id, predTaskId: l.pred, link: k, title: t.title });
    });
    wanted.filter(k => had.indexOf(k) === -1).forEach(k => {
      const l = parseLinkKey(k) as { pred: string; type: string; lag: number };
      ops.push({ kind: 'link', taskId: t.id, predTaskId: l.pred, type: l.type, lag: l.lag, link: k, title: t.title });
    });
  });

  // 6. Statuts fermés, des feuilles vers la racine.
  statusOps.filter(s => s.closed).sort((a, b) => b.index - a.index).forEach(s => ops.push(s.op));

  return { ops, unknownOwners: Array.from(unknownOwners) };
}

/**
 * Applique à l'état poussé le résultat d'une opération réussie. `zohoId` :
 * l'identifiant renvoyé par Zoho pour une création.
 */
export function applyOp(rows: Map<string, ZohoSyncRow>, op: ZohoOp, ctx: { defaultStatusId: string; zohoId?: string }): void {
  const row = rows.get(op.taskId);
  switch (op.kind) {
    case 'delete': {
      // La branche part avec son parent : ses lignes aussi.
      const dropped = new Set([op.taskId]);
      let grew = true;
      while (grew) {
        grew = false;
        rows.forEach((r, id) => { if (!dropped.has(id) && dropped.has(r.parentId)) { dropped.add(id); grew = true; } });
      }
      dropped.forEach(id => rows.delete(id));
      // Les liens vers une tâche supprimée disparaissent dans Zoho.
      rows.forEach(r => { r.links = splitLinks(r.links).filter(k => !dropped.has(k.split('|')[0])).join(';'); });
      return;
    }
    case 'create':
      rows.set(op.taskId, { taskId: op.taskId, zohoId: ctx.zohoId || '', parentId: op.parentTaskId, signature: op.signature, statusId: ctx.defaultStatusId, links: '' });
      return;
    case 'update':
      if (row) row.signature = op.signature;
      return;
    case 'status':
      if (row) row.statusId = op.statusId;
      return;
    case 'unlink':
      if (row) row.links = splitLinks(row.links).filter(k => k !== op.link).join(';');
      return;
    case 'link':
      if (row) row.links = splitLinks(row.links).concat([op.link]).join(';');
      return;
  }
}

export const ZOHO_SYNC_HEADERS = ['Task ID', 'Zoho ID', 'Parent ID', 'Signature', 'Status ID', 'Links'];

export function rowsFromSheet(values: unknown[][]): ZohoSyncRow[] {
  return values.map(v => ({
    taskId: String(v[0] || '').trim(),
    zohoId: String(v[1] || '').trim(),
    parentId: String(v[2] || '').trim(),
    signature: String(v[3] || ''),
    statusId: String(v[4] || '').trim(),
    links: String(v[5] || '')
  })).filter(r => r.taskId && r.zohoId);
}

/** Les identifiants Zoho dépassent la précision des nombres JavaScript : ils sont gardés en texte (« ' » devant). */
export function rowsToSheet(rows: Iterable<ZohoSyncRow>): unknown[][] {
  return Array.from(rows).map(r => [r.taskId, "'" + r.zohoId, r.parentId, "'" + r.signature, "'" + r.statusId, r.links]);
}

/** Libellé court d'une opération, pour les messages d'erreur. */
export function opLabel(op: ZohoOp): string {
  return op.kind + ' « ' + op.title + ' »';
}
