/**
 * Publication des décisions dans le corpus GEM (ARCHITECTURE.md §6.5, §7,
 * DECISIONS.md D-014).
 *
 * `backlog` écrit les décisions, `rag` les publie — et ne les réécrit
 * jamais. En particulier, la confidentialité effective est CALCULÉE au
 * rendu, sans toucher à la ligne qui appartient à `backlog` (§7).
 *
 * Trois règles portent tout le reste, et chacune protège d'une fuite ou
 * d'un contresens :
 *
 * 1. **Un candidat n'est jamais publié.** Il n'est pas encore un arbitrage,
 *    et son contenu est encore éditable.
 * 2. **La confidentialité effective est le maximum de la décision et de
 *    TOUTES ses preuves.** Une seule preuve `restricted` exclut la décision
 *    du corpus. Sans ça, reformuler un fil confidentiel en trois lignes
 *    deviendrait un contournement propre de la règle d'or #11.
 * 3. **Le périmètre vient des labels de la décision, pas de ceux de ses
 *    preuves** (§6.5). Une preuve appartenant au projet X ne fait pas
 *    entrer la décision dans le corpus de X : sinon toute citation d'une
 *    source d'un autre projet y déverserait l'arbitrage.
 */

import { Confidentiality, DecisionEntry, DecisionStatus, Relation } from '@myassistant/core';

/** Arête sortante d'une décision, telle que `LinkGraph` la rend. */
export interface DecisionEdge {
  id: string;
  relation: Relation;
}

export interface DecisionConfidentiality {
  level: Confidentiality;
  /**
   * Preuves dont la confidentialité n'a pas pu être résolue (lien pendant,
   * source supprimée). Elles forcent `restricted` — voir `effectiveConfidentiality`.
   */
  unresolved: string[];
}

/**
 * Confidentialité effective d'une décision (§7).
 *
 * **Fail-closed sur une preuve non résolue.** Un lien pendant — source
 * supprimée, ID inconnu — ne peut pas être déclaré inoffensif : on ne sait
 * pas ce qu'il pointait. Le traiter comme `normal` publierait une décision
 * dont une preuve pourrait avoir été confidentielle. Il compte donc comme
 * `restricted`, et la liste `unresolved` remonte pour que l'exclusion soit
 * visible plutôt que silencieuse (§6.4, aucune perte non observable).
 */
export function effectiveConfidentiality(
  own: Confidentiality,
  evidence: DecisionEdge[],
  confidentialityByEntity: Record<string, Confidentiality | undefined>
): DecisionConfidentiality {
  const unresolved: string[] = [];
  let level: Confidentiality = own === 'restricted' ? 'restricted' : 'normal';

  evidence.forEach(edge => {
    // Une arête `supersedes` cible une autre décision, pas une preuve : elle
    // porte l'historique, pas un contenu source, et n'entre donc pas dans le
    // calcul de confidentialité.
    if (edge.relation === 'supersedes') return;

    const resolved = confidentialityByEntity[edge.id];
    if (resolved === undefined) {
      unresolved.push(edge.id);
      level = 'restricted';
      return;
    }
    if (resolved === 'restricted') level = 'restricted';
  });

  return { level, unresolved };
}

/**
 * Projets auxquels une décision appartient.
 *
 * §6.5 fonde le périmètre sur les labels validés de la décision. Tant que
 * `GEM_SCOPES` n'existe pas, le scope EST le projet : on retient donc les
 * labels dont le code correspond à un projet connu, plus `projetPrincipal`
 * — sans lui, une décision saisie sans label projet explicite ne serait
 * publiée nulle part, alors que l'UI la présente bien comme rattachée.
 *
 * Ce qui n'entre PAS ici : les labels des preuves (§6.5).
 */
export function decisionProjectCodes(
  decision: DecisionEntry,
  ownLabelCodes: string[],
  knownProjectCodes: Set<string>
): string[] {
  const codes: string[] = [];
  const add = (code: string) => {
    if (code && knownProjectCodes.has(code) && codes.indexOf(code) === -1) codes.push(code);
  };
  ownLabelCodes.forEach(add);
  add(decision.projetPrincipal);
  return codes;
}

export interface DecisionSelectionInput {
  decision: DecisionEntry;
  projectCodes: string[];
  confidentiality: DecisionConfidentiality;
  evidence: DecisionEdge[];
}

export interface DecisionSelection {
  /** Décisions en vigueur — publiées intégralement. */
  current: DecisionSelectionInput[];
  /** `superseded` / `revoked` — section historique compacte, explicitement marquée (§6.5). */
  historical: DecisionSelectionInput[];
  /** Écartées par la confidentialité effective : signalées, jamais publiées. */
  excluded: Array<{ id: string; reason: 'restricted' | 'unresolved_evidence' }>;
}

const PUBLISHED_STATUSES: DecisionStatus[] = ['confirmed', 'superseded', 'revoked'];

/**
 * Ce qui entre dans le fichier d'un projet, et ce qui en est écarté — cœur
 * pur, testable hors GAS.
 */
export function selectDecisionsForProject(inputs: DecisionSelectionInput[], projectCode: string): DecisionSelection {
  const selection: DecisionSelection = { current: [], historical: [], excluded: [] };

  inputs.forEach(input => {
    if (input.projectCodes.indexOf(projectCode) === -1) return;
    // Un candidat n'est pas un arbitrage : jamais publié, et sans être
    // signalé comme « écarté » — ce n'est pas une perte, c'est un brouillon.
    if (PUBLISHED_STATUSES.indexOf(input.decision.statut) === -1) return;

    if (input.confidentiality.level === 'restricted') {
      selection.excluded.push({
        id: input.decision.id,
        reason: input.confidentiality.unresolved.length ? 'unresolved_evidence' : 'restricted'
      });
      return;
    }

    if (input.decision.statut === 'confirmed') selection.current.push(input);
    else selection.historical.push(input);
  });

  return selection;
}

function frontMatterDecision(input: DecisionSelectionInput, projectCode: string): string {
  const d = input.decision;
  return [
    '---',
    `id: ${d.id}`,
    `type: decision`,
    `statut: ${d.statut}`,
    `projet: ${projectCode}`,
    `dateDecision: ${d.dateDecision || ''}`,
    `dateEffet: ${d.dateEffet || ''}`,
    `decideurs: ${(d.decideurs || []).join(', ')}`,
    '---',
    ''
  ].join('\n');
}

/** Références de preuve : IDs seuls, le contenu vit dans le corpus (§6.5). */
function evidenceBlock(evidence: DecisionEdge[]): string {
  const proofs = evidence.filter(e => e.relation !== 'supersedes');
  if (!proofs.length) return '';
  return `**Preuves** : ${proofs.map(e => `\`${e.id}\` (${e.relation})`).join(', ')}\n\n`;
}

function supersedesBlock(evidence: DecisionEdge[]): string {
  const replaced = evidence.filter(e => e.relation === 'supersedes');
  if (!replaced.length) return '';
  return `**Remplace** : ${replaced.map(e => `\`${e.id}\``).join(', ')}\n\n`;
}

/**
 * Le fichier décisions d'un projet.
 *
 * L'instruction en tête n'est pas décorative : sans elle, un GEM traite une
 * décision `superseded` comme une décision en vigueur, ce qui est pire que
 * de ne pas la publier du tout.
 */
export function renderDecisionsMarkdown(
  projectLabel: string,
  projectCode: string,
  selection: DecisionSelection,
  generatedAt: string
): string {
  let md = `# ${projectLabel} — Décisions\n\n`;
  md += `*Instruction GEM : les décisions de la section « En vigueur » font foi. Celles de la section « Historique » ont été remplacées ou révoquées — ne jamais les présenter comme applicables, et signaler leur remplaçante quand elle est citée. Les décisions encore à l'état de candidat ne figurent pas ici.*\n\n`;
  md += `*Dernière génération : ${generatedAt}*\n\n---\n\n`;

  if (!selection.current.length && !selection.historical.length) {
    md += `*Aucune décision publiable pour ce projet à ce jour.*\n`;
    return md;
  }

  if (selection.current.length) {
    md += `## En vigueur\n\n`;
    selection.current.forEach(input => {
      const d = input.decision;
      md += frontMatterDecision(input, projectCode);
      md += `### ${d.objet}\n\n`;
      md += `**Décision** : ${d.decision}\n\n`;
      if (d.motif) md += `**Motif** : ${d.motif}\n\n`;
      if (d.alternativesEcartees) md += `**Alternatives écartées** : ${d.alternativesEcartees}\n\n`;
      md += evidenceBlock(input.evidence);
      md += supersedesBlock(input.evidence);
      md += `---\n\n`;
    });
  }

  if (selection.historical.length) {
    md += `## Historique — remplacées ou révoquées\n\n`;
    md += `*Ces arbitrages ne sont plus applicables. Ils sont conservés pour expliquer une décision actuelle, jamais pour fonder une réponse.*\n\n`;
    selection.historical.forEach(input => {
      const d = input.decision;
      // Compact : objet, décision et statut suffisent à comprendre ce qui a
      // changé. Reproduire motif et alternatives d'un arbitrage périmé
      // consommerait du budget pour une information qui n'a plus cours.
      md += `- \`${d.id}\` **${d.objet}** — ${d.decision} *(${d.statut}${d.dateEffet ? `, effet ${d.dateEffet}` : ''})*\n`;
    });
    md += '\n';
  }

  return md;
}

/**
 * Confidentialité de chaque entité citable comme preuve, en quelques
 * lectures de feuille — cœur pur, l'appelant fournit les tables.
 *
 * La chaîne compte : une preuve précise cible une `CRV`, qui ne porte pas
 * de confidentialité propre. Il faut remonter à son `sourceId` (DOC/THR)
 * pour connaître le niveau réel. Idem pour `MTG`, qui n'en porte pas non
 * plus et renvoie à son document. Sauter un maillon rendrait la preuve
 * « non résolue » et exclurait la décision à tort.
 */
export function buildEvidenceConfidentiality(
  documents: Array<{ id: string; confidentiality: Confidentiality }>,
  threads: Array<{ id: string; confidentiality: Confidentiality }>,
  meetings: Array<{ id: string; docId: string }>,
  chunkRevisions: Array<{ id: string; sourceId: string }>,
  chunks: Array<{ id: string; sourceId: string }>
): Record<string, Confidentiality | undefined> {
  const byId: Record<string, Confidentiality | undefined> = {};

  documents.forEach(d => { byId[d.id] = d.confidentiality; });
  threads.forEach(t => { byId[t.id] = t.confidentiality; });
  // Une réunion hérite de la confidentialité de sa note.
  meetings.forEach(m => { byId[m.id] = byId[m.docId]; });
  // CHK avant CRV : une révision pointe la source directement, mais un lien
  // de navigation peut viser un chunk, qui pointe la même source.
  chunks.forEach(c => { byId[c.id] = byId[c.sourceId]; });
  chunkRevisions.forEach(r => { byId[r.id] = byId[r.sourceId]; });

  return byId;
}
