/**
 * Service ACTIONS (ARCHITECTURE.md §5.3, §6). `backlog` est le seul
 * écrivain de l'entité `ACT` (règle d'or #7). Le contrat client conserve
 * volontairement la forme de l'ancien `index.html` (`projet`/`statut` en
 * texte affiché, pas les codes internes) pour ne pas devoir retoucher le
 * front porté — la résolution vers `projetCode`/`statutCode` se fait ici.
 */

import { SheetRepository, Entity, Schema, getConfig, Ids, Referentiel, LinkGraph, Relation } from '@plm-toolkit/core';

export interface ActionEntity extends Entity {
  projetCode: string;
  description: string;
  porteur: string;
  dateEcheance: string;
  statutCode: string;
  priorite: string;
  frequency: string;
  nature: string;
  commentaires: string;
  /** MTG-xxx ou THR-xxx si créée par sync/ ; vide si saisie manuelle. Redondant avec LIENS (§4.5) mais évite un aller-retour au graphe pour un simple affichage. */
  sourceId: string;
}

const ACTIONS_SHEET_NAME = 'ACTIONS';
const ACTIONS_SCHEMA: Schema<ActionEntity> = {
  id: { column: 'id', type: 'string' },
  projetCode: { column: 'projetCode', type: 'string' },
  description: { column: 'description', type: 'string' },
  porteur: { column: 'porteur', type: 'string' },
  dateEcheance: { column: 'dateEcheance', type: 'string' },
  statutCode: { column: 'statutCode', type: 'string' },
  priorite: { column: 'priorite', type: 'string' },
  frequency: { column: 'frequency', type: 'string' },
  nature: { column: 'nature', type: 'string' },
  commentaires: { column: 'commentaires', type: 'string' },
  sourceId: { column: 'sourceId', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

function actionsRepo(): SheetRepository<ActionEntity> {
  return new SheetRepository<ActionEntity>(getConfig().backlogSpreadsheetId, ACTIONS_SHEET_NAME, ACTIONS_SCHEMA, () => Ids.next('ACT'));
}

export interface ActionPayload {
  id?: string;
  projet: string;
  description: string;
  porteur: string;
  dateEcheance: string;
  statut: string;
  priorite: string;
  frequency: string;
  nature: string;
  commentaires: string;
}

function toPayload(entity: ActionEntity): ActionPayload {
  const projet = Referentiel.projets().find(p => p.code === entity.projetCode);
  const statut = Referentiel.statuts('action').find(s => s.code === entity.statutCode);
  return {
    id: entity.id,
    projet: projet?.libelle || entity.projetCode,
    description: entity.description,
    porteur: entity.porteur,
    dateEcheance: entity.dateEcheance,
    statut: statut?.libelle || entity.statutCode,
    priorite: entity.priorite,
    frequency: entity.frequency,
    nature: entity.nature,
    commentaires: entity.commentaires
  };
}

/** Résolution souple (code OU libellé, insensible à la casse) — une valeur non référencée est conservée telle quelle plutôt que rejetée, cohérent avec la gouvernance souple du reste du système. */
function resolveProjetCode(rawProjet: string): string {
  const needle = rawProjet.trim().toLowerCase();
  if (!needle) return '';
  const match = Referentiel.projets().find(p => p.code.toLowerCase() === needle || p.libelle.toLowerCase() === needle);
  return match ? match.code : rawProjet.trim();
}

function resolveStatutCode(rawStatut: string): string {
  const needle = (rawStatut || '').trim().toLowerCase();
  const match = Referentiel.statuts('action').find(s => s.code.toLowerCase() === needle || s.libelle.toLowerCase() === needle);
  return match ? match.code : (rawStatut || '').trim();
}

export function listActions(): ActionPayload[] {
  return actionsRepo().findAll().map(toPayload);
}

export function createAction(payload: ActionPayload): ActionPayload {
  const entity = actionsRepo().insert({
    projetCode: resolveProjetCode(payload.projet),
    description: payload.description,
    porteur: payload.porteur,
    dateEcheance: payload.dateEcheance || '',
    statutCode: resolveStatutCode(payload.statut || 'Non commencé'),
    priorite: payload.priorite || 'Moyenne',
    frequency: payload.frequency || '',
    nature: payload.nature || '',
    commentaires: payload.commentaires || '',
    sourceId: ''
  });
  return toPayload(entity);
}

export function updateAction(payload: ActionPayload): ActionPayload {
  if (!payload.id) throw new Error('Missing action id for update.');
  const entity = actionsRepo().update(payload.id, {
    projetCode: resolveProjetCode(payload.projet),
    description: payload.description,
    porteur: payload.porteur,
    dateEcheance: payload.dateEcheance || '',
    statutCode: resolveStatutCode(payload.statut),
    priorite: payload.priorite,
    frequency: payload.frequency || '',
    nature: payload.nature || '',
    commentaires: payload.commentaires || ''
  });
  return toPayload(entity);
}

export function updateActionStatus(id: string, newStatut: string): { id: string; statut: string } {
  actionsRepo().update(id, { statutCode: resolveStatutCode(newStatut) });
  return { id, statut: newStatut };
}

export interface ConnectorActionInput {
  projetCode: string;
  description: string;
  porteur: string;
  sourceId: string;
  relation: Relation;
}

/**
 * Point d'entrée du connecteur notes de réunion (sync/index.ts) : dédoublonnage
 * par (projetCode, description) normalisés (même logique que l'ancien
 * createActionsDeduped_ de backlog/Code.gs), puis lien vers la source dans
 * le graphe (§4.5) plutôt qu'un simple commentaire texte.
 * @return null si l'action existait déjà (doublon, ignoré).
 */
export function createActionFromConnector(input: ConnectorActionInput): ActionPayload | null {
  const existing = actionsRepo().findAll();
  const dedupKey = (p: string, d: string) => `${p.trim().toLowerCase()}|${d.trim().toLowerCase()}`;
  const key = dedupKey(input.projetCode, input.description);
  if (existing.some(a => dedupKey(a.projetCode, a.description) === key)) return null;

  const entity = actionsRepo().insert({
    projetCode: input.projetCode,
    description: input.description,
    porteur: input.porteur || 'Non assigné',
    dateEcheance: '',
    statutCode: resolveStatutCode('Non commencé'),
    priorite: 'Moyenne',
    frequency: '',
    nature: 'CR Réunion',
    commentaires: '',
    sourceId: input.sourceId
  });

  LinkGraph.link(getConfig().referentielSpreadsheetId, entity.id, input.sourceId, input.relation, 'backlog.sync');
  return toPayload(entity);
}
