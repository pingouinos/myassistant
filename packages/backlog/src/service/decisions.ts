/**
 * Service `DECISIONS` (ARCHITECTURE.md §7, DECISIONS.md D-014, D-022).
 *
 * backlog est autonome (D-022) : une décision vit seule dans
 * MyAssistant_Data, sans labels, sans preuves pointant vers les scans de
 * rag et sans file de fils Gmail à formaliser. Restent les règles métier
 * que le schéma seul ne peut pas tenir : l'immuabilité du contenu après
 * confirmation et la succession par `supersedes`. Les gardes sont écrites
 * en fonctions pures et testées hors GAS ; le repository ne fait
 * qu'exécuter ce qu'elles ont autorisé.
 */

import {
  pmoSpreadsheetId,
  Referentiel,
  LinkGraph,
  decisionsRepo,
  DecisionEntry,
  DecisionStatus,
  DecisionFilter,
  Confidentiality,
  decisionFrozenViolations,
  isAllowedDecisionTransition,
  isValidDecisionStatus
} from '@myassistant/core';
import { listProjectOptions, loadGmailLabels, ProjectOption, ProjectRef, planProjectRefresh, readGmailLabels } from './projects';
import { projectRefFor } from './index';

export interface DecisionPayload {
  id: string;
  objet: string;
  decision: string;
  alternativesEcartees: string;
  motif: string;
  statut: DecisionStatus;
  dateDecision: string;
  dateEffet: string;
  dateRevue: string;
  decideurs: string[];
  projetPrincipal: string;
  confidentiality: Confidentiality;
  /** ID de la décision que celle-ci remplace, vide sinon. */
  supersedes: string;
}

export interface DecisionInput {
  objet: string;
  decision: string;
  alternativesEcartees?: string;
  motif?: string;
  dateDecision?: string;
  dateEffet?: string;
  dateRevue?: string;
  decideurs?: string[];
  projetPrincipal?: string;
  confidentiality?: Confidentiality;
}

/** Classeur des décisions et de leurs liens de succession : MyAssistant_Data (D-020). */
function dataId(): string {
  return pmoSpreadsheetId();
}

/** Seule arête que backlog lit encore : « cette décision remplace celle-là ». */
function supersededIdOf(id: string): string {
  const edge = LinkGraph.neighbors(dataId(), id, 'supersedes')[0];
  return edge ? edge.id : '';
}

function toPayload(entity: DecisionEntry, supersedes = ''): DecisionPayload {
  return {
    id: entity.id,
    objet: entity.objet,
    decision: entity.decision,
    alternativesEcartees: entity.alternativesEcartees,
    motif: entity.motif,
    statut: entity.statut,
    dateDecision: entity.dateDecision,
    dateEffet: entity.dateEffet,
    dateRevue: entity.dateRevue,
    decideurs: entity.decideurs,
    projetPrincipal: entity.projetPrincipal,
    confidentiality: entity.confidentiality,
    supersedes
  };
}

/** Un candidat naît `restricted` par défaut : la prudence reste le bon réflexe pour un arbitrage. */
export function createDecisionCandidate(input: DecisionInput): DecisionPayload {
  if (!input.objet || !input.objet.trim()) throw new Error('Une décision exige un objet.');
  if (!input.decision || !input.decision.trim()) throw new Error('Une décision exige son énoncé.');
  const project = projectRefFor(input.projetPrincipal || '', null);

  const entity = decisionsRepo().insert({
    objet: input.objet.trim(),
    decision: input.decision.trim(),
    alternativesEcartees: input.alternativesEcartees || '',
    motif: input.motif || '',
    statut: 'candidate',
    dateDecision: input.dateDecision || '',
    dateEffet: input.dateEffet || '',
    dateRevue: input.dateRevue || '',
    decideurs: input.decideurs || [],
    projetPrincipal: project.name,
    projetLabelId: project.labelId,
    confidentiality: input.confidentiality || 'restricted'
  });

  return toPayload(entity);
}

/** Édition du fond - refusée dès que la décision n'est plus `candidate` (D-014). */
export function updateDecision(id: string, patch: Partial<DecisionEntry>): DecisionPayload {
  const current = decisionsRepo().findById(id);
  if (!current) throw new Error(`Décision introuvable : ${id}`);

  const violations = decisionFrozenViolations(current, patch);
  if (violations.length) {
    throw new Error(
      `Décision ${id} (${current.statut}) : ${violations.join(', ')} ne peuvent plus être modifiés. ` +
        'Corriger une décision confirmée demande une nouvelle décision qui la remplace (supersedeDecision).'
    );
  }
  // Le statut ne change JAMAIS par ce chemin : il contournerait la garde de
  // label de `confirmDecision` et la bascule des décisions remplacées.
  if (patch.statut !== undefined && patch.statut !== current.statut) {
    throw new Error(
      `Décision ${id} : le statut ne se change pas par une édition. Utiliser confirmDecision, supersedeDecision ou revokeDecision.`
    );
  }
  const safePatch: Partial<DecisionEntry> = { ...patch };
  delete safePatch.projetLabelId;
  if (patch.projetPrincipal !== undefined) {
    // Gmail maître (D-024) : le projet est un label existant, et son ID suit.
    const project = projectRefFor(patch.projetPrincipal, projectRefOf(current));
    safePatch.projetPrincipal = project.name;
    safePatch.projetLabelId = project.labelId;
  }
  return toPayload(decisionsRepo().update(id, safePatch), supersededIdOf(id));
}

/** Passage à `confirmed`, le moment où le contenu se fige. */
export function confirmDecision(id: string): DecisionPayload {
  const current = decisionsRepo().findById(id);
  if (!current) throw new Error(`Décision introuvable : ${id}`);
  if (!isAllowedDecisionTransition(current.statut, 'confirmed')) {
    throw new Error(`Transition interdite : ${current.statut} vers confirmed.`);
  }

  const repo = decisionsRepo();
  const confirmed = repo.update(id, { statut: 'confirmed' });

  // La décision remplacée ne bascule qu'ici : tant que la remplaçante est
  // un candidat, l'ancienne reste la décision en vigueur. Un seul
  // `updateMany` pour toute la chaîne — jamais une écriture par arête.
  const toSupersede = LinkGraph.neighbors(dataId(), id, 'supersedes')
    .map(({ id: supersededId }) => repo.findById(supersededId))
    .filter((row): row is DecisionEntry => !!row && isAllowedDecisionTransition(row.statut, 'superseded'))
    .map(row => ({ id: row.id, statut: 'superseded' as const }));
  if (toSupersede.length) repo.updateMany(toSupersede);

  return toPayload(confirmed, supersededIdOf(id));
}

/**
 * Corriger une décision confirmée = en créer une nouvelle qui la remplace.
 * La remplaçante naît candidate et ne prend effet qu'à sa confirmation,
 * qui bascule alors l'ancienne en `superseded` - jamais avant.
 */
export function supersedeDecision(supersededId: string, input: DecisionInput): DecisionPayload {
  const superseded = decisionsRepo().findById(supersededId);
  if (!superseded) throw new Error(`Décision introuvable : ${supersededId}`);

  const replacement = createDecisionCandidate(input);
  LinkGraph.link(dataId(), 'backlog', replacement.id, supersededId, 'supersedes', 'backlog.decisions');
  return { ...replacement, supersedes: supersededId };
}

export function revokeDecision(id: string): DecisionPayload {
  const current = decisionsRepo().findById(id);
  if (!current) throw new Error(`Décision introuvable : ${id}`);
  if (!isAllowedDecisionTransition(current.statut, 'revoked')) {
    throw new Error(`Transition interdite : ${current.statut} vers revoked.`);
  }
  return toPayload(decisionsRepo().update(id, { statut: 'revoked' }), supersededIdOf(id));
}

/** Toute la liste en deux lectures de feuille (DECISIONS, liens), jamais une par décision. */
function toPayloads(entities: DecisionEntry[]): DecisionPayload[] {
  if (!entities.length) return [];
  const supersededBy: Record<string, string> = {};
  LinkGraph.list(dataId()).forEach(link => {
    if (link.relation === 'supersedes') supersededBy[link.sourceId] = link.targetId;
  });
  return entities.map(entity => toPayload(entity, supersededBy[entity.id] || ''));
}

function projectRefOf(entity: DecisionEntry): ProjectRef {
  return { name: entity.projetPrincipal, labelId: entity.projetLabelId || '' };
}

/** Gmail maître (D-024) : un label renommé dans Gmail renomme le projet des décisions, en une seule écriture. */
function refreshDecisionProjects(): void {
  const labels = readGmailLabels();
  if (!labels) return;
  const all = Referentiel.decisions();
  const patches = planProjectRefresh(all.map(d => ({ id: d.id, ...projectRefOf(d) })), labels);
  if (patches.length) decisionsRepo().updateMany(patches.map(p => ({ id: p.id, projetPrincipal: p.name, projetLabelId: p.labelId })));
}

export function listDecisions(filter?: DecisionFilter): DecisionPayload[] {
  refreshDecisionProjects();
  return toPayloads(Referentiel.decisions(filter));
}

/** Projets proposés dans les sélecteurs (actions et décisions) : les labels Gmail (D-024). */
export function listDecisionRefData(): { projects: ProjectOption[]; gmailError: string; gmailAccount: string } {
  const read = loadGmailLabels();
  return { projects: listProjectOptions(read.labels || []), gmailError: read.error, gmailAccount: gmailAccount() };
}

/** Le compte dont on lit les labels : celui qui exécute la web app (« Exécuter en tant que »), pas forcément celui qui la consulte. */
function gmailAccount(): string {
  try {
    return Session.getEffectiveUser().getEmail();
  } catch (e) {
    return '';
  }
}

export interface DecisionQuery {
  /** Projet principal ; vide = tous. */
  projetPrincipal?: string;
  statut?: DecisionStatus;
  /** Sous-chaîne cherchée dans objet/decision/motif/alternatives. */
  text?: string;
}

const ACCENTED = 'àâäçéèêëîïôöùûüÿ';
const UNACCENTED = 'aaaceeeeiioouuuy';

/**
 * Repli explicite sur les accents réellement rencontrés en français,
 * plutôt que `String.prototype.normalize('NFD')` : le moteur historique
 * d'Apps Script ne l'expose pas, et une recherche qui distingue « modèle »
 * de « modele » ne trouve rien la moitié du temps.
 */
function normalize(value: string): string {
  const lower = (value || '').toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; i++) {
    const index = ACCENTED.indexOf(lower.charAt(i));
    out += index === -1 ? lower.charAt(i) : UNACCENTED.charAt(index);
  }
  return out;
}

/** Coeur pur de la recherche - aucun accès Sheets, donc testable directement. */
export function matchesDecisionQuery(decision: DecisionEntry, query: DecisionQuery): boolean {
  if (query.statut && decision.statut !== query.statut) return false;
  if (query.projetPrincipal && decision.projetPrincipal !== query.projetPrincipal) return false;

  if (query.text && query.text.trim()) {
    const needle = normalize(query.text.trim());
    const haystack = normalize([decision.objet, decision.decision, decision.motif, decision.alternativesEcartees].join('  '));
    if (haystack.indexOf(needle) === -1) return false;
  }
  return true;
}

/** Recherche déterministe - aucune IA, aucun index : une seule lecture de DECISIONS. */
export function searchDecisions(query: DecisionQuery): DecisionPayload[] {
  return toPayloads(Referentiel.decisions().filter(decision => matchesDecisionQuery(decision, query)));
}

/** Réexporté pour que l'UI puisse proposer la liste sans dupliquer les valeurs. */
export { isValidDecisionStatus };
