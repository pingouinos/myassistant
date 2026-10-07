/**
 * Service `DECISIONS` / `RAID` (ARCHITECTURE.md §7, DECISIONS.md D-014).
 * `backlog` est le seul écrivain de ces deux entités (règle d'or #7) ;
 * `rag` et `planner` les lisent depuis le classeur d'index partagé.
 *
 * Ce module porte les règles métier que le schéma seul ne peut pas tenir :
 * l'immuabilité du contenu après confirmation, la succession par
 * `supersedes`, et l'interdiction d'ancrer une preuve sur un contenu
 * mutable. Les gardes sont écrites en fonctions pures et testées hors GAS ;
 * le repository ne fait qu'exécuter ce qu'elles ont autorisé.
 *
 * Aucun détecteur automatique n'écrit ici : un futur détecteur de `rag`
 * devra alimenter une file de suggestions séparée que `backlog` transforme
 * après validation humaine (D-014).
 */

import {
  getConfig,
  pmoSpreadsheetId,
  Referentiel,
  LinkGraph,
  Relation,
  EntityLabels,
  decisionsRepo,
  raidRepo,
  DecisionEntry,
  DecisionStatus,
  DecisionFilter,
  RaidEntry,
  RaidType,
  RaidFilter,
  Confidentiality,
  decisionFrozenViolations,
  isAllowedDecisionTransition,
  isValidDecisionStatus,
  isValidRaidType
} from '@myassistant/core';

/**
 * Relations probatoires (§4.3.9bis) : elles affirment qu'un texte précis
 * étaye la décision. Elles ne doivent donc jamais cibler un `CHK`, dont le
 * contenu courant change au fil des scans — une preuve dont le texte bouge
 * n'est plus une preuve. Une `CRV` (révision figée) est l'ancrage idéal ;
 * à défaut, la source entière (`THR`, `MTG`, `DOC`) reste acceptable quand
 * l'ancrage textuel précis n'est pas connu (§7).
 */
export const PROBATIVE_RELATIONS: Relation[] = ['derived_from', 'confirmed_by', 'supports', 'contradicts'];

export function isProbativeRelation(relation: Relation): boolean {
  return PROBATIVE_RELATIONS.indexOf(relation) !== -1;
}

/** Motif du refus, ou `null` si l'ancrage est acceptable — coeur pur, testable hors GAS. */
export function evidenceTargetRejection(relation: Relation, targetId: string): string | null {
  if (!targetId) return 'Un lien de preuve exige une cible.';
  if (isProbativeRelation(relation) && targetId.indexOf('CHK-') === 0) {
    return `Une relation probatoire (${relation}) ne peut pas cibler le chunk ${targetId}, dont le texte change à chaque scan : viser sa révision figée (CRV-) ou la source entière.`;
  }
  return null;
}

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
  /** Codes de labels effectifs - l'axe « par sujet » (§6.5). */
  labels: string[];
  /** Arêtes sortantes : preuves et décision remplacée. */
  evidence: Array<{ id: string; relation: Relation }>;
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
  labels?: string[];
}

/** Classeur des liens et labels de décisions : MyAssistant_Data, ou l'Index historique (D-020). */
function indexId(): string {
  return pmoSpreadsheetId();
}

/** Champs portés par la ligne elle-même — sans les labels ni les arêtes, qui coûtent une lecture chacun. */
function scalarPayload(entity: DecisionEntry): Omit<DecisionPayload, 'labels' | 'evidence'> {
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
    confidentiality: entity.confidentiality
  };
}

/** Version unitaire — les deux lectures supplémentaires sont acceptables après une écriture, jamais dans une boucle. */
function toPayload(entity: DecisionEntry): DecisionPayload {
  return {
    ...scalarPayload(entity),
    labels: EntityLabels.forEntity(indexId(), entity.id)
      .filter(row => row.disposition !== 'exclude')
      .map(row => row.labelCode),
    evidence: LinkGraph.neighbors(indexId(), entity.id)
  };
}

/**
 * Un candidat naît volontairement prudent : `restricted` par défaut, comme
 * les fils de mail (§5.2.2). C'est `rag` qui recalculera la confidentialité
 * effective au rendu comme le maximum de la décision et de toutes ses
 * preuves, sans jamais réécrire cette ligne.
 */
export function createDecisionCandidate(input: DecisionInput): DecisionPayload {
  if (!input.objet || !input.objet.trim()) throw new Error('Une décision exige un objet.');
  if (!input.decision || !input.decision.trim()) throw new Error('Une décision exige son énoncé.');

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
    projetPrincipal: input.projetPrincipal || '',
    confidentiality: input.confidentiality || 'restricted'
  });

  if (input.labels && input.labels.length) setDecisionLabels(entity.id, input.labels);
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
  return toPayload(decisionsRepo().update(id, patch));
}

/**
 * Passage à `confirmed`, le moment où le contenu se fige.
 *
 * Exige au moins un label : une décision sans label n'entre dans aucun
 * scope GEM (§6.5) et reste introuvable par la recherche à facettes - elle
 * serait confirmée pour personne. La contrainte est posée ICI et pas à la
 * création, pour ne jamais freiner la capture d'un arbitrage à chaud (même
 * esprit que la règle d'or #3 ter : signaler tard plutôt que bloquer tôt).
 */
export function confirmDecision(id: string): DecisionPayload {
  const current = decisionsRepo().findById(id);
  if (!current) throw new Error(`Décision introuvable : ${id}`);
  if (!isAllowedDecisionTransition(current.statut, 'confirmed')) {
    throw new Error(`Transition interdite : ${current.statut} vers confirmed.`);
  }
  const labels = EntityLabels.forEntity(indexId(), id).filter(row => row.disposition !== 'exclude');
  if (!labels.length) {
    throw new Error(
      `Décision ${id} : au moins un label est requis avant confirmation, sans quoi elle n'apparaîtrait dans aucun scope ni aucune recherche.`
    );
  }

  const repo = decisionsRepo();
  const confirmed = repo.update(id, { statut: 'confirmed' });

  // La décision remplacée ne bascule qu'ici : tant que la remplaçante est
  // un candidat, l'ancienne reste la décision en vigueur. Un seul
  // `updateMany` pour toute la chaîne — jamais une écriture par arête.
  const toSupersede = LinkGraph.neighbors(indexId(), id, 'supersedes')
    .map(({ id: supersededId }) => repo.findById(supersededId))
    .filter((row): row is DecisionEntry => !!row && isAllowedDecisionTransition(row.statut, 'superseded'))
    .map(row => ({ id: row.id, statut: 'superseded' as const }));
  if (toSupersede.length) repo.updateMany(toSupersede);

  return toPayload(confirmed);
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
  LinkGraph.link(indexId(), 'backlog', replacement.id, supersededId, 'supersedes', 'backlog.decisions');
  // `evidence` est relu depuis le graphe, donc l'arête qu'on vient de poser
  // y figure : pas besoin de relire la ligne elle-même.
  return { ...replacement, evidence: LinkGraph.neighbors(indexId(), replacement.id) };
}

export function revokeDecision(id: string): DecisionPayload {
  const current = decisionsRepo().findById(id);
  if (!current) throw new Error(`Décision introuvable : ${id}`);
  if (!isAllowedDecisionTransition(current.statut, 'revoked')) {
    throw new Error(`Transition interdite : ${current.statut} vers revoked.`);
  }
  return toPayload(decisionsRepo().update(id, { statut: 'revoked' }));
}

/** Rattache une preuve. Le contenu reste figé : une preuve s'ajoute à tout moment, y compris après confirmation. */
export function linkDecisionEvidence(id: string, targetId: string, relation: Relation): DecisionPayload {
  const current = decisionsRepo().findById(id);
  if (!current) throw new Error(`Décision introuvable : ${id}`);

  const rejection = evidenceTargetRejection(relation, targetId);
  if (rejection) throw new Error(rejection);

  LinkGraph.link(indexId(), 'backlog', id, targetId, relation, 'backlog.decisions');
  return toPayload(current);
}

/** Labels manuels et autoritaires (l'humain décide), réconciliés : un code retiré de la liste est retiré de la décision. */
export function setDecisionLabels(id: string, labelCodes: string[]): string[] {
  return EntityLabels.reconcile(indexId(), 'backlog', id, {
    validated: labelCodes.map(labelCode => ({ labelCode, origin: 'manual' as const, validatedBy: 'backlog.decisions' })),
    reconcileOrigins: ['manual']
  });
}

/**
 * Assemblage en LOT : deux lectures de feuille pour toute la liste (les
 * labels de `backlog`, les arêtes), là où `toPayload` en fait deux PAR
 * décision. Sur une centaine de lignes, la différence est entre un écran
 * qui s'affiche et un écran qui expire.
 */
function toPayloads(entities: DecisionEntry[]): DecisionPayload[] {
  if (!entities.length) return [];

  const labelsById: Record<string, string[]> = {};
  EntityLabels.list(indexId(), { entityIdPrefix: 'DEC-', writers: ['backlog'] })
    .filter(row => row.disposition !== 'exclude')
    .forEach(row => {
      if (!labelsById[row.entityId]) labelsById[row.entityId] = [];
      labelsById[row.entityId].push(row.labelCode);
    });

  const evidenceById: Record<string, Array<{ id: string; relation: Relation }>> = {};
  LinkGraph.list(indexId()).forEach(link => {
    if (!evidenceById[link.sourceId]) evidenceById[link.sourceId] = [];
    evidenceById[link.sourceId].push({ id: link.targetId, relation: link.relation });
  });

  return entities.map(entity => ({
    ...scalarPayload(entity),
    labels: labelsById[entity.id] || [],
    evidence: evidenceById[entity.id] || []
  }));
}

export function listDecisions(filter?: DecisionFilter): DecisionPayload[] {
  return toPayloads(Referentiel.decisions(filter));
}

/** Une source candidate à formaliser — un fil promu `permanent` (§5.2.1) sans décision rattachée. */
export interface DecisionSource {
  id: string;
  subject: string;
  summary: string;
  projectCode: string;
  labels: string[];
  lastMessageDate: string;
}

/**
 * Cœur pur de la file de travail — testable hors GAS.
 *
 * Seules les arêtes dont la SOURCE est une décision comptent : un fil relié
 * à une action (`ACT --derived_from--> THR`) n'a rien d'un arbitrage
 * formalisé, et le compter sortirait le fil de la file alors que sa
 * décision reste à écrire.
 */
export function unaddressedSourceIds<T extends { id: string }>(
  links: Array<{ sourceId: string; targetId: string }>,
  threads: T[]
): T[] {
  const cited: Record<string, boolean> = {};
  links.forEach(link => {
    if (link.sourceId.indexOf('DEC-') === 0) cited[link.targetId] = true;
  });
  return threads.filter(thread => !cited[thread.id]);
}

/**
 * La file de travail : les fils que tu as toi-même jugés importants en
 * posant le label Gmail `permanent`, et dont aucun arbitrage n'a encore été
 * formalisé. C'est le détecteur de décisions du système — humain, posé au
 * moment de la lecture, sans IA ni regex et donc sans faux positif.
 */
export function listDecisionSources(): DecisionSource[] {
  // Les fils viennent des scans Gmail de rag (gelé, D-020) : sans Index
  // configuré, la file est simplement vide plutôt qu'en erreur.
  if (!getConfig().indexSpreadsheetId) return [];
  return unaddressedSourceIds(LinkGraph.list(indexId()), Referentiel.threads({ regime: 'permanent' }))
    .map(thread => ({
      id: thread.id,
      subject: thread.subject,
      summary: thread.summary,
      projectCode: thread.projectCode,
      labels: thread.labels,
      lastMessageDate: thread.lastMessageDate
    }));
}

/** Vocabulaire des sélecteurs de l'UI, en un aller-retour au lieu de trois. */
export function listDecisionRefData(): { projects: Array<{ code: string; label: string }>; labels: Array<{ code: string; label: string }> } {
  return {
    projects: Referentiel.projects().map(p => ({ code: p.code, label: p.label })),
    labels: Referentiel.labels().map(l => ({ code: l.code, label: l.label }))
  };
}

export interface DecisionQuery {
  /** ET entre les codes : une décision doit porter TOUS ceux demandés (projet et sujet se combinent ainsi). */
  labelCodes?: string[];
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
export function matchesDecisionQuery(decision: DecisionEntry, labelCodes: string[], query: DecisionQuery): boolean {
  if (query.statut && decision.statut !== query.statut) return false;

  if (query.labelCodes && query.labelCodes.length) {
    const carried: Record<string, boolean> = {};
    labelCodes.forEach(code => {
      carried[code] = true;
    });
    if (!query.labelCodes.every(code => carried[code])) return false;
  }

  if (query.text && query.text.trim()) {
    const needle = normalize(query.text.trim());
    const haystack = normalize([decision.objet, decision.decision, decision.motif, decision.alternativesEcartees].join('  '));
    if (haystack.indexOf(needle) === -1) return false;
  }
  return true;
}

/**
 * Recherche déterministe - aucune IA, aucun index. Deux lectures de feuille
 * seulement : `DECISIONS` (table curatée, quelques centaines de lignes au
 * plus) et la partition `ENTITY_LABELS_BACKLOG`, qui ne contient que les
 * labels des entités de `backlog` - les milliers de labels de documents et
 * de fils vivent dans la partition de `rag` et ne sont jamais traversés
 * (bénéfice indirect de D-015).
 */
export function searchDecisions(query: DecisionQuery): DecisionPayload[] {
  const labelsByDecision: Record<string, string[]> = {};
  EntityLabels.list(indexId(), { entityIdPrefix: 'DEC-', writers: ['backlog'] })
    .filter(row => row.disposition !== 'exclude')
    .forEach(row => {
      if (!labelsByDecision[row.entityId]) labelsByDecision[row.entityId] = [];
      labelsByDecision[row.entityId].push(row.labelCode);
    });

  return toPayloads(
    Referentiel.decisions().filter(decision => matchesDecisionQuery(decision, labelsByDecision[decision.id] || [], query))
  );
}

// ---------------------------------------------------------------------------
// RAID - même écrivain, forme plus simple : rien n'y est figé, un risque vit
// et se met à jour jusqu'à sa clôture.
// ---------------------------------------------------------------------------

export interface RaidInput {
  type: RaidType;
  libelle: string;
  probabilite?: string;
  impact?: string;
  mitigation?: string;
  proprietaire?: string;
  statut?: string;
  dateRevue?: string;
  confidentiality?: Confidentiality;
}

export function listRaid(filter?: RaidFilter): RaidEntry[] {
  return Referentiel.raid(filter);
}

export function createRaid(input: RaidInput): RaidEntry {
  if (!isValidRaidType(input.type)) throw new Error(`Type RAID inconnu : ${input.type}`);
  if (!input.libelle || !input.libelle.trim()) throw new Error('Un élément RAID exige un libellé.');

  return raidRepo().insert({
    type: input.type,
    libelle: input.libelle.trim(),
    probabilite: input.probabilite || '',
    impact: input.impact || '',
    mitigation: input.mitigation || '',
    proprietaire: input.proprietaire || '',
    statut: input.statut || '',
    dateRevue: input.dateRevue || '',
    confidentiality: input.confidentiality || 'restricted'
  });
}

export function updateRaid(id: string, patch: Partial<RaidEntry>): RaidEntry {
  if (!raidRepo().findById(id)) throw new Error(`Élément RAID introuvable : ${id}`);
  return raidRepo().update(id, patch);
}

/** Réexporté pour que l'UI puisse proposer la liste sans dupliquer les valeurs. */
export { isValidDecisionStatus };
