/**
 * Une tâche de projet (DECISIONS.md D-030) : action du backlog et tâche du
 * planning à la fois. Le Kanban la montre toujours ; le Gantt seulement si
 * « Au planning » est cochée. Cœur pur : schéma de la feuille, conversion vers
 * le client, normalisation d'une saisie, changements à tracer dans l'Activité.
 */

import { Entity, Schema } from '@myassistant/core';
import { CardLink, formatLinks, parseLinks } from '../shared/links';
import { normalizeChoice, DEFAULT_PRIORITY } from '../shared/choices';
import { normalizeDueDate } from '../shared/dates';
import { OwnerPerson, cleanOwners, ownerText, ownersFromText } from '../shared/owners';
import { TaskNode } from './tree';
import { normalizeDeps } from './deps';
import { OccurrenceMark, Recurrence, SeriesRule, isOccurrenceMark, isSeriesRule } from './recurrence';
import { FieldValues, readValues } from './fields';

export const TASK_STATES = ['Not started', 'In progress', 'Waiting', 'Blocked', 'Done'] as const;
export type TaskState = (typeof TASK_STATES)[number];
export const DONE: TaskState = 'Done';

export interface TaskEntity extends Entity {
  parentId: string;
  title: string;
  description: string;
  state: string;
  priority: string;
  owner: string;
  ownerPeople: OwnerPerson[] | null;
  /** Noms des tags (onglet Tags du projet), comparés sans tenir compte de la casse. */
  tags: string[];
  inPlanning: boolean;
  start: string;
  end: string;
  due: string;
  progress: number | null;
  /** Rang dans sa colonne de Kanban, puis parmi ses frères dans le Gantt. */
  order: number | null;
  /** IDs des tâches à terminer avant celle-ci (fin → début), dans le même projet. */
  dependencies: string[];
  milestone: boolean;
  /**
   * Verrou du Gantt : « yes », « no », ou vide = valeur par défaut (verrouillé
   * pour un jalon, libre sinon). Une tâche verrouillée ne se glisse plus.
   */
  locked: string;
  /** Nature : ce qu'il y a à faire (Email, Meeting…), plusieurs valeurs. */
  type: string;
  /** Rythme d'une série (Daily, Weekly, Monthly), recopié de `recurrence` ; vide sinon. */
  frequency: string;
  /** Série : son rythme et sa plage ; occurrence : sa série et son rang (model/recurrence.ts). */
  recurrence: Recurrence | null;
  /** Provenance (« Google Tasks »), vide pour une tâche saisie ici. */
  source: string;
  sourceId: string;
  sourceUrl: string;
  /** Compte Google de la tâche Google Tasks liée : seule sa session la modifie. */
  tasksAccount: string;
  /** Liens de la carte, un par ligne (« Titre | URL »). */
  links: string;
  /** Valeurs des champs personnalisés du projet, { id du champ: valeur } (model/fields.ts). */
  customFields: FieldValues | null;
  /** Ligne d'un modèle (model/templates.ts) : cachée de toutes les vues. */
  template: boolean;
  /** Champs personnalisés affichés sur la carte (ids) ; vide = tous. Repris d'un modèle. */
  activeFields: string[];
  /** Observateurs : personnes prévenues par e-mail quand la carte passe à Done (JSON, comme ownerPeople). */
  watchers: OwnerPerson[] | null;
  /** Charge estimée en jours-personne, répartie sur les jours travaillés de la tâche (vue « Charge ») ; vide = non estimée. */
  effort: number | null;
  /**
   * Affectations à la MS Project : { clé du porteur (e-mail ou nom, en minuscules): % } (model/capacity.ts › personKey).
   * Un porteur absent prend le défaut : 100 % au planning, 0 % hors planning. Remplace `effort`, gardée pour les anciennes cartes.
   */
  assignments: Record<string, number> | null;
  createdBy: string;
  updatedBy: string;
}

const s = (column: string) => ({ column, type: 'string' as const, autoCreate: true });

export const TASKS_SCHEMA: Schema<TaskEntity> = {
  id: s('id'),
  parentId: s('parentId'),
  title: s('title'),
  description: s('description'),
  state: s('state'),
  priority: s('priority'),
  owner: s('owner'),
  ownerPeople: { column: 'ownerPeople', type: 'json', autoCreate: true },
  tags: { column: 'tags', type: 'stringArray', autoCreate: true },
  inPlanning: { column: 'inPlanning', type: 'boolean', autoCreate: true },
  start: s('start'),
  end: s('end'),
  due: s('due'),
  progress: { column: 'progress', type: 'number', autoCreate: true },
  order: { column: 'order', type: 'number', autoCreate: true },
  dependencies: { column: 'dependencies', type: 'stringArray', autoCreate: true },
  milestone: { column: 'milestone', type: 'boolean', autoCreate: true },
  locked: s('locked'),
  type: s('type'),
  frequency: s('frequency'),
  recurrence: { column: 'recurrence', type: 'json', autoCreate: true },
  source: s('source'),
  sourceId: s('sourceId'),
  sourceUrl: s('sourceUrl'),
  tasksAccount: s('tasksAccount'),
  links: s('links'),
  customFields: { column: 'customFields', type: 'json', autoCreate: true },
  template: { column: 'template', type: 'boolean', autoCreate: true },
  activeFields: { column: 'activeFields', type: 'stringArray', autoCreate: true },
  watchers: { column: 'watchers', type: 'json', autoCreate: true },
  effort: { column: 'effort', type: 'number', autoCreate: true },
  assignments: { column: 'assignments', type: 'json', autoCreate: true },
  createdBy: s('createdBy'),
  updatedBy: s('updatedBy'),
  createdAt: { column: 'createdAt', type: 'date', autoCreate: true },
  updatedAt: { column: 'updatedAt', type: 'date', autoCreate: true },
  status: s('status')
};

/** Ce que voit le client. */
export interface TaskPayload {
  id: string;
  parentId: string;
  title: string;
  description: string;
  state: string;
  priority: string;
  owners: OwnerPerson[];
  /** Observateurs, prévenus à la clôture de la carte. */
  watchers: OwnerPerson[];
  /** Ancienne charge estimée en jours-personne (avant les affectations) ; null = non estimée. */
  effort: number | null;
  /** % d'affectation saisis par porteur ; un porteur absent prend le défaut. */
  assignments: Record<string, number>;
  tags: string[];
  inPlanning: boolean;
  start: string;
  end: string;
  due: string;
  progress: number;
  order: number;
  dependencies: string[];
  milestone: boolean;
  locked: boolean;
  type: string;
  frequency: string;
  /** Rythme de la série si c'en est une. */
  series: SeriesRule | null;
  /** Série et rang si c'est une occurrence. */
  occurrence: OccurrenceMark | null;
  source: string;
  sourceUrl: string;
  googleTaskLinked: boolean;
  tasksAccount: string;
  links: CardLink[];
  /** Champs personnalisés renseignés, { id du champ: valeur }. */
  fields: FieldValues;
  /** Champs personnalisés affichés sur la carte ; vide = tous. */
  activeFields: string[];
  createdAt: string;
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
}

/** Ce que le client envoie ; un champ absent reste inchangé à la mise à jour. */
export type TaskInput = Partial<Omit<TaskPayload, 'id' | 'fields' | 'series' | 'occurrence' | 'googleTaskLinked' | 'tasksAccount' | 'source' | 'sourceUrl' | 'createdAt' | 'createdBy' | 'updatedAt' | 'updatedBy'>> & {
  /** Durée saisie sans début (jours calendaires) : le service date la tâche, voir placeByDuration. Pas une colonne. */
  duration?: number;
  /** Rythme de la série (null : plus de récurrence) ; absent : inchangé. Traité par le service. */
  recurrence?: Partial<SeriesRule> | null;
  /** Champs personnalisés saisis, { id du champ: valeur } ; vide efface. Vérifiés par le service (model/fields.ts). */
  fields?: Record<string, unknown>;
};

export function isDone(state: string): boolean {
  return String(state || '').trim().toLowerCase() === 'done';
}

export function normalizeState(value: unknown): TaskState {
  const v = String(value || '').trim().toLowerCase();
  const hit = TASK_STATES.find(st => st.toLowerCase() === v);
  return hit || 'Not started';
}

export function ownersOf(e: TaskEntity): OwnerPerson[] {
  const people = cleanOwners(e.ownerPeople || []);
  return people.length ? people : ownersFromText(e.owner);
}

/**
 * Verrou effectif : le choix explicite. Un jalon n'est plus verrouillé par
 * défaut : comme dans MS Project, il suit ses liens (D-031).
 */
export function isLocked(e: Pick<TaskEntity, 'locked' | 'milestone'>): boolean {
  return String(e.locked || '').trim().toLowerCase() === 'yes';
}

/** Charge lue ou saisie : nombre de jours ≥ 0 (au dixième) ; vide → null. */
export function effortOf(v: unknown): number | null {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  const n = Number(String(v).trim().replace(',', '.'));
  return isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : null;
}

export const MAX_ASSIGNMENT = 200;

/** Affectations lues ou saisies : clés en minuscules, % entre 0 et 200 au dixième ; le reste est écarté. */
export function cleanAssignments(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!v || typeof v !== 'object' || Array.isArray(v)) return out;
  Object.keys(v as Record<string, unknown>).forEach(k => {
    const key = String(k).trim().toLowerCase();
    const raw = (v as Record<string, unknown>)[k];
    if (!key || raw === null || raw === undefined || String(raw).trim() === '') return;
    const n = Number(String(raw).trim().replace(',', '.'));
    if (isFinite(n) && n >= 0 && n <= MAX_ASSIGNMENT) out[key] = Math.round(n * 10) / 10;
  });
  return out;
}

const num = (v: unknown, fallback = 0): number => (v === null || v === undefined || String(v) === '' || isNaN(Number(v)) ? fallback : Number(v));

export function toPayload(e: TaskEntity): TaskPayload {
  return {
    id: e.id,
    parentId: e.parentId || '',
    title: e.title || '',
    description: e.description || '',
    state: normalizeState(e.state),
    priority: e.priority || DEFAULT_PRIORITY,
    owners: ownersOf(e),
    watchers: cleanOwners(e.watchers || []),
    effort: effortOf(e.effort),
    assignments: cleanAssignments(e.assignments),
    tags: e.tags || [],
    inPlanning: !!e.inPlanning,
    start: normalizeDueDate(e.start),
    end: normalizeDueDate(e.end),
    due: normalizeDueDate(e.due),
    progress: num(e.progress),
    order: num(e.order),
    dependencies: e.dependencies || [],
    milestone: !!e.milestone,
    locked: isLocked(e),
    type: e.type || '',
    frequency: e.frequency || '',
    series: isSeriesRule(e.recurrence) ? e.recurrence : null,
    occurrence: isOccurrenceMark(e.recurrence) ? e.recurrence : null,
    source: e.source || '',
    sourceUrl: e.sourceUrl || '',
    googleTaskLinked: /^GTASK:/.test(e.sourceId || ''),
    tasksAccount: /^GTASK:/.test(e.sourceId || '') ? e.tasksAccount || '' : '',
    links: parseLinks(e.links),
    fields: readValues(e.customFields),
    activeFields: (e.activeFields || []).slice(),
    createdAt: e.createdAt || '',
    createdBy: e.createdBy || '',
    updatedAt: e.updatedAt || '',
    updatedBy: e.updatedBy || ''
  };
}

export function toNode(p: TaskPayload): TaskNode {
  return {
    id: p.id, parentId: p.parentId, title: p.title, done: isDone(p.state), inPlanning: p.inPlanning,
    start: p.start, end: p.end, progress: p.progress
  };
}

function isoOrEmpty(value: unknown): string {
  const d = normalizeDueDate(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
}

/**
 * Saisie du client → colonnes à écrire. Seuls les champs présents sont
 * renvoyés. L'arbre (parent, « Au planning ») est géré à part par le service,
 * qui applique les règles de model/tree.ts.
 */
export function inputToPatch(input: TaskInput): Partial<TaskEntity> {
  const patch: Partial<TaskEntity> = {};
  const has = (k: keyof TaskInput) => Object.prototype.hasOwnProperty.call(input, k);
  if (has('title')) {
    const title = String(input.title || '').trim();
    if (!title) throw new Error('Le titre est obligatoire.');
    patch.title = title;
  }
  if (has('description')) patch.description = String(input.description || '');
  if (has('state')) patch.state = normalizeState(input.state);
  if (has('priority')) patch.priority = normalizeChoice('priority', String(input.priority || '')) || DEFAULT_PRIORITY;
  if (has('owners')) {
    const people = cleanOwners(input.owners || []);
    patch.ownerPeople = people;
    patch.owner = ownerText(people);
  }
  // Un observateur sans adresse ne pourrait pas être prévenu : il n'est pas gardé.
  if (has('watchers')) patch.watchers = cleanOwners(input.watchers || []).filter(p => !!p.email);
  if (has('effort')) {
    const raw = input.effort as unknown;
    const effort = effortOf(raw);
    if (effort === null && raw !== null && raw !== undefined && String(raw).trim() !== '') throw new Error('La charge doit être un nombre de jours positif.');
    patch.effort = effort;
  }
  if (has('assignments')) {
    const raw = (input.assignments || {}) as Record<string, unknown>;
    const clean = cleanAssignments(raw);
    if (Object.keys(raw).some(k => String(raw[k] === null || raw[k] === undefined ? '' : raw[k]).trim() !== '' && clean[String(k).trim().toLowerCase()] === undefined)) {
      throw new Error(`L'affectation est un pourcentage entre 0 et ${MAX_ASSIGNMENT}.`);
    }
    patch.assignments = Object.keys(clean).length ? clean : null;
  }
  if (has('tags')) patch.tags = (input.tags || []).map(t => String(t).trim()).filter(Boolean);
  if (has('start')) patch.start = isoOrEmpty(input.start);
  if (has('end')) patch.end = isoOrEmpty(input.end);
  if (has('due')) patch.due = isoOrEmpty(input.due);
  if (has('progress')) patch.progress = Math.min(100, Math.max(0, Math.round(num(input.progress))));
  if (has('order')) patch.order = num(input.order);
  if (has('dependencies')) patch.dependencies = normalizeDeps(input.dependencies || []);
  if (has('milestone')) patch.milestone = !!input.milestone;
  if (has('locked')) patch.locked = input.locked ? 'yes' : 'no';
  if (has('type')) patch.type = normalizeChoice('type', String(input.type || ''));
  if (has('links')) patch.links = formatLinks(input.links || []);
  if (has('activeFields')) patch.activeFields = Array.from(new Set((input.activeFields || []).map(f => String(f).trim()).filter(Boolean)));
  if (patch.start && patch.end && patch.end < patch.start) throw new Error('La fin ne peut pas précéder le début.');
  return patch;
}

/**
 * Une tâche au planning n'a qu'une date butoir : sa fin. L'échéance (`due`),
 * que lisent le Kanban, les retards, la récurrence et Google Tasks, la suit.
 */
export function withPlannedDeadline(patch: Partial<TaskEntity>, planned: boolean): Partial<TaskEntity> {
  return planned && patch.end ? { ...patch, due: patch.end } : patch;
}

/** Champs dont un changement s'inscrit dans l'Activité de la carte. */
export const TRACKED_FIELDS: Array<keyof TaskEntity> = ['title', 'state', 'priority', 'owner', 'due', 'start', 'end', 'parentId', 'inPlanning', 'milestone', 'locked'];

export interface FieldChange {
  field: string;
  before: string;
  after: string;
}

const show = (v: unknown): string => (v === undefined || v === null ? '' : typeof v === 'boolean' ? (v ? 'oui' : 'non') : String(v));

/** Changements à tracer entre l'état avant et le patch appliqué. */
export function trackedChanges(before: Partial<TaskEntity>, patch: Partial<TaskEntity>): FieldChange[] {
  // Le verrou se compare sur sa valeur effective : vide → « no » sur une tâche libre ne change rien.
  const value = (f: keyof TaskEntity, e: Partial<TaskEntity>) =>
    f === 'locked' ? show(isLocked({ locked: e.locked || '', milestone: !!e.milestone })) : show(e[f]);
  const after = Object.assign({}, before, patch);
  return TRACKED_FIELDS.filter(f => Object.prototype.hasOwnProperty.call(patch, f))
    .map(f => ({ field: String(f), before: value(f, before), after: value(f, after) }))
    .filter(c => c.before !== c.after);
}
