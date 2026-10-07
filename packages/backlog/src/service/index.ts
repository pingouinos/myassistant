/**
 * Service ACTIONS (ARCHITECTURE.md §5.3, §6). `backlog` est le seul
 * écrivain de l'entité `ACT` (règle d'or #7). Le contrat client conserve
 * volontairement la forme de l'ancien `index.html` (`project`/`status` en
 * texte affiché, pas les codes internes) pour ne pas devoir retoucher le
 * front porté — la résolution vers `projectCode`/`statusCode` se fait ici.
 */

import { SheetRepository, Entity, Schema, getConfig, Ids, Referentiel, LinkGraph, Relation, pmoSpreadsheetId } from '@myassistant/core';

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
  /** MTG-xxx ou THR-xxx si créée par sync/ ; vide si saisie manuelle. Redondant avec LINKS (§4.5) mais évite un aller-retour au graphe pour un simple affichage. */
  sourceId: string;
}

export const ACTIONS_SHEET_NAME = 'ACTIONS';
export const ACTIONS_SCHEMA: Schema<ActionEntity> = {
  id: { column: 'id', type: 'string' },
  projectCode: { column: 'projectCode', type: 'string' },
  description: { column: 'description', type: 'string' },
  owner: { column: 'owner', type: 'string' },
  dueDate: { column: 'dueDate', type: 'string' },
  statusCode: { column: 'statusCode', type: 'string' },
  priority: { column: 'priority', type: 'string' },
  frequency: { column: 'frequency', type: 'string' },
  type: { column: 'type', type: 'string' },
  comments: { column: 'comments', type: 'string' },
  sourceId: { column: 'sourceId', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

/** MyAssistant_Data quand il est configuré (D-020), sinon l'ancien MyAssistant_Backlog. */
export function actionsRepo(): SheetRepository<ActionEntity> {
  const config = getConfig();
  return new SheetRepository<ActionEntity>(config.dataSpreadsheetId || config.backlogSpreadsheetId, ACTIONS_SHEET_NAME, ACTIONS_SCHEMA, () => Ids.next('ACT'));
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
    comments: entity.comments
  };
}

/** Résolution souple (code OU libellé, insensible à la casse) — une valeur non référencée est conservée telle quelle plutôt que rejetée, cohérent avec la gouvernance souple du reste du système. */
export function resolveProjectCode(rawProject: string): string {
  const needle = rawProject.trim().toLowerCase();
  if (!needle) return '';
  const match = Referentiel.projects().find(p => p.code.toLowerCase() === needle || p.label.toLowerCase() === needle);
  return match ? match.code : rawProject.trim();
}

export function resolveStatusCode(rawStatus: string): string {
  const needle = (rawStatus || '').trim().toLowerCase();
  const match = Referentiel.statuses('action').find(s => s.code.toLowerCase() === needle || s.label.toLowerCase() === needle);
  return match ? match.code : (rawStatus || '').trim();
}

export function listActions(): ActionPayload[] {
  return actionsRepo().findAll().map(toPayload);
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

/** Clé de dédoublonnage (projet, description) normalisés — partagée par le connecteur et l'import d'ancien fichier. */
export function dedupKey(projectCode: string, description: string): string {
  return `${(projectCode || '').trim().toLowerCase()}|${(description || '').trim().toLowerCase()}`;
}

export interface ConnectorActionInput {
  projectCode: string;
  description: string;
  owner: string;
  sourceId: string;
  relation: Relation;
}

/**
 * Point d'entrée du connecteur notes de réunion (sync/index.ts) : dédoublonnage
 * par (projectCode, description) normalisés (même logique que l'ancien
 * createActionsDeduped_ de backlog/Code.gs), puis lien vers la source dans
 * le graphe (§4.5) plutôt qu'un simple commentaire texte.
 * @return null si l'action existait déjà (doublon, ignoré).
 */
export function createActionFromConnector(input: ConnectorActionInput): ActionPayload | null {
  const existing = actionsRepo().findAll();
  const key = dedupKey(input.projectCode, input.description);
  if (existing.some(a => dedupKey(a.projectCode, a.description) === key)) return null;

  const entity = actionsRepo().insert({
    projectCode: input.projectCode,
    description: input.description,
    owner: input.owner || 'Unassigned',
    dueDate: '',
    statusCode: resolveStatusCode('Not started'),
    priority: 'Medium',
    frequency: '',
    type: 'Meeting notes',
    comments: '',
    sourceId: input.sourceId
  });

  LinkGraph.link(pmoSpreadsheetId(), 'backlog', entity.id, input.sourceId, input.relation, 'backlog.sync');
  return toPayload(entity);
}
