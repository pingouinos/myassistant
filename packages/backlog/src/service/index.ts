/**
 * Service ACTIONS (ARCHITECTURE.md §5.3, §6). `backlog` est le seul
 * écrivain de l'entité `ACT` (règle d'or #7). Le contrat client conserve
 * volontairement la forme de l'ancien `index.html` (`project`/`status` en
 * texte affiché, pas les codes internes) pour ne pas devoir retoucher le
 * front porté — la résolution vers `projectCode`/`statusCode` se fait ici.
 */

import { SheetRepository, Entity, Schema, getConfig, Ids, Referentiel } from '@myassistant/core';

export interface ActionEntity extends Entity {
  projectCode: string;
  description: string;
  owner: string;
  dueDate: string;
  statusCode: string;
  priority: string;
  frequency: string;
  type: string;
  comments: string;
  /** Hérité de l'ancien connecteur notes de réunion (retiré, D-022) : vide pour toute nouvelle action, conservé pour ne pas perdre l'existant. */
  sourceId: string;
  /** Lien d'origine d'une action venue de Google Tasks (mail, document, tâche), pour la traçabilité (D-023). */
  sourceUrl?: string;
}

export const ACTIONS_SHEET_NAME = 'ACTIONS';
export const ACTIONS_SCHEMA: Schema<ActionEntity> = {
  // Alias = en-têtes d'une feuille saisie à la main (Project, Action, Due Date...). Un `Task ID` Google Tasks n'est volontairement PAS un alias de `id`.
  id: { column: 'id', type: 'string', autoCreate: true },
  // Le lien projet est facultatif : une feuille sans colonne projet reste valide (la colonne est créée à la volée, vide).
  projectCode: { column: 'projectCode', type: 'string', aliases: ['Project'], autoCreate: true },
  description: { column: 'description', type: 'string', aliases: ['Action'] },
  owner: { column: 'owner', type: 'string', aliases: ['Owner/ Involved Persons', 'Owner'] },
  dueDate: { column: 'dueDate', type: 'string', aliases: ['Due Date'] },
  statusCode: { column: 'statusCode', type: 'string', aliases: ['Status'] },
  priority: { column: 'priority', type: 'string', aliases: ['Priority'] },
  frequency: { column: 'frequency', type: 'string', aliases: ['Frequency'] },
  type: { column: 'type', type: 'string', aliases: ['Action Type', 'Nature'] },
  comments: { column: 'comments', type: 'string', aliases: ['Notes'] },
  sourceId: { column: 'sourceId', type: 'string', autoCreate: true },
  sourceUrl: { column: 'sourceUrl', type: 'string', autoCreate: true },
  createdAt: { column: 'createdAt', type: 'date', autoCreate: true },
  updatedAt: { column: 'updatedAt', type: 'date', autoCreate: true },
  status: { column: 'status', type: 'string', autoCreate: true }
};

/** backlog ne lit que MyAssistant_Data (D-022). */
export function actionsRepo(): SheetRepository<ActionEntity> {
  return new SheetRepository<ActionEntity>(getConfig().dataSpreadsheetId, ACTIONS_SHEET_NAME, ACTIONS_SCHEMA, () => Ids.next('ACT'));
}

export interface ActionPayload {
  id?: string;
  project: string;
  description: string;
  owner: string;
  dueDate: string;
  status: string;
  priority: string;
  frequency: string;
  type: string;
  comments: string;
  /** Lecture seule : lien d'origine (Google Tasks), vide sinon. */
  sourceUrl?: string;
}

function toPayload(entity: ActionEntity): ActionPayload {
  const project = Referentiel.projects().find(p => p.code === entity.projectCode);
  const status = Referentiel.statuses('action').find(s => s.code === entity.statusCode);
  return {
    id: entity.id,
    project: project?.label || entity.projectCode,
    description: entity.description,
    owner: entity.owner,
    dueDate: entity.dueDate,
    status: status?.label || entity.statusCode,
    priority: entity.priority,
    frequency: entity.frequency,
    type: entity.type,
    comments: entity.comments,
    sourceUrl: entity.sourceUrl || ''
  };
}

/** Résolution souple (code OU libellé, insensible à la casse) — une valeur non référencée est conservée telle quelle plutôt que rejetée, cohérent avec la gouvernance souple du reste du système. */
export function matchCode(raw: string, entries: Array<{ code: string; label: string }>): string {
  const value = (raw || '').trim();
  const needle = value.toLowerCase();
  if (!needle) return '';
  const match = entries.find(e => e.code.toLowerCase() === needle || e.label.toLowerCase() === needle);
  return match ? match.code : value;
}

export function resolveProjectCode(rawProject: string): string {
  return matchCode(rawProject, Referentiel.projects());
}

export function resolveStatusCode(rawStatus: string): string {
  return matchCode(rawStatus, Referentiel.statuses('action'));
}

export function listActions(): ActionPayload[] {
  const repo = actionsRepo();
  // Les lignes saisies directement dans le GSheet n'ont pas d'id : sans lui elles seraient ignorées (et non modifiables).
  repo.backfillMissingIds();
  return repo.findAll().map(toPayload);
}

export function createAction(payload: ActionPayload): ActionPayload {
  const entity = actionsRepo().insert({
    projectCode: resolveProjectCode(payload.project),
    description: payload.description,
    owner: payload.owner,
    dueDate: payload.dueDate || '',
    statusCode: resolveStatusCode(payload.status || 'Not started'),
    priority: payload.priority || 'Medium',
    frequency: payload.frequency || '',
    type: payload.type || '',
    comments: payload.comments || '',
    sourceId: ''
  });
  return toPayload(entity);
}

export function updateAction(payload: ActionPayload): ActionPayload {
  if (!payload.id) throw new Error('Missing action id for update.');
  const entity = actionsRepo().update(payload.id, {
    projectCode: resolveProjectCode(payload.project),
    description: payload.description,
    owner: payload.owner,
    dueDate: payload.dueDate || '',
    statusCode: resolveStatusCode(payload.status),
    priority: payload.priority,
    frequency: payload.frequency || '',
    type: payload.type || '',
    comments: payload.comments || ''
  });
  return toPayload(entity);
}

export function updateActionStatus(id: string, newStatus: string): { id: string; status: string } {
  actionsRepo().update(id, { statusCode: resolveStatusCode(newStatus) });
  return { id, status: newStatus };
}

/** Clé de dédoublonnage (projet, description) normalisés — utilisée par l'import d'ancien fichier. */
export function dedupKey(projectCode: string, description: string): string {
  return `${(projectCode || '').trim().toLowerCase()}|${(description || '').trim().toLowerCase()}`;
}
