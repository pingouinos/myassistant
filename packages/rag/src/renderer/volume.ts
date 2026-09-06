/**
 * Volume du corpus GEM, connu SANS rien régénérer (ARCHITECTURE.md §6.4).
 *
 * Le problème que ça corrige : jusqu'ici le seul endroit où le volume était
 * calculé était `renderMarkdown()`, qui réécrit les fichiers sur Drive.
 * Consulter sa jauge republiait donc le corpus — une mesure ne doit jamais
 * avoir d'effet de bord sur ce qui est publié, encore moins si un scan est
 * en cours ou si une source est dans un état douteux.
 *
 * Ici, rien n'est écrit. On somme les `CHUNKS.tokensIntegral`, mesurés au
 * chunking (voir rag/chunker), sur exactement le même périmètre de sources
 * que la génération — `selectCorpusSources` est partagée avec elle.
 *
 * **Ce que ce chiffre n'est pas** : la taille exacte des fichiers rendus.
 * Le rendu ajoute front-matter, en-têtes, séparateurs et le fichier INDEX,
 * qui ne sont pas comptés ici. L'estimation est donc structurellement
 * inférieure de quelques pour cent au rendu réel — d'où `lastRender`, qui
 * expose à côté le chiffre exact de la dernière génération. Deux nombres
 * qui se complètent valent mieux qu'un seul qui prétend être les deux.
 */

import {
  getConfig,
  Referentiel,
  chunksRepo,
  Project,
  budgetUsedPercent,
  estimateTokens,
  EntityLabels
} from '@myassistant/core';
import { listCuratedShortcutTargetIds } from '../sources';
import { selectCorpusSources, CorpusSelection, RenderResult } from './index';

export interface ProjectVolume {
  projectCode: string;
  label: string;
  documents: number;
  threads: number;
  contentTokens: number;
  /** Sources dont le contenu ne serait PAS publié, au-delà du plafond par source (§6.2). */
  indexOnlySources: number;
}

export interface HeavySource {
  id: string;
  tokens: number;
  overBudget: boolean;
}

export interface LastRenderSummary {
  at: string;
  estimatedTokens: number;
  budgetUsedPercent: number;
  filesWritten: number;
}

export interface CorpusVolume {
  measuredAt: string;
  /** Somme des chunks retenus, hors surcoût de mise en forme — voir l'en-tête du module. */
  contentTokens: number;
  budgetUsedPercent: number;
  byProject: ProjectVolume[];
  heaviestSources: HeavySource[];
  /** Dernière génération réelle, ou `null` si aucune depuis le déploiement. */
  lastRender: LastRenderSummary | null;
}

const HEAVIEST_REPORTED = 15;

/** Clé ScriptProperties du résumé de la dernière génération — état opérationnel, pas configuration. */
export const LAST_RENDER_PROPERTY_KEY = 'gem:lastRender';

/**
 * Cœur pur — aucun accès Sheets ni Drive, donc testable hors GAS.
 *
 * `tokensBySource` associe un id de source (DOC/THR) au total de ses chunks
 * actifs. Une source absente compte pour 0 : c'est le cas légitime d'une
 * source enregistrée mais pas encore extraite, qui ne pèse effectivement
 * rien dans le corpus.
 */
export function summariseCorpusVolume(
  selection: CorpusSelection,
  projects: Project[],
  tokensBySource: Record<string, number>,
  budgetPerSource: number,
  measuredAt: string,
  lastRender: LastRenderSummary | null
): CorpusVolume {
  const byProject: ProjectVolume[] = [];
  const weights: Record<string, HeavySource> = {};
  let contentTokens = 0;

  selection.byProject.forEach((buckets, projectCode) => {
    const sourceIds = buckets.docs.map(d => d.id).concat(buckets.threads.map(t => t.id));
    let projectTokens = 0;
    let indexOnly = 0;

    sourceIds.forEach(id => {
      const tokens = tokensBySource[id] || 0;
      // Au-delà du plafond, la source bascule en `index_seul` : son contenu
      // n'est PAS publié (§6.2), elle ne pèse donc rien dans le corpus. Seul
      // le renvoi vers l'original y figure, dont le poids est négligeable et
      // volontairement non compté ici.
      const over = budgetPerSource > 0 && tokens > budgetPerSource;
      if (over) indexOnly++;
      else projectTokens += tokens;

      // Une source multi-projets ne doit être pesée qu'une fois dans le
      // classement, même si elle apparaît dans plusieurs corpus.
      weights[id] = { id, tokens, overBudget: over };
    });

    const project = projects.filter(p => p.code === projectCode)[0];
    byProject.push({
      projectCode,
      label: project ? project.label : projectCode,
      documents: buckets.docs.length,
      threads: buckets.threads.length,
      contentTokens: projectTokens,
      indexOnlySources: indexOnly
    });
    contentTokens += projectTokens;
  });

  byProject.sort((a, b) => b.contentTokens - a.contentTokens);

  const heaviestSources = Object.keys(weights)
    .map(id => weights[id])
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, HEAVIEST_REPORTED);

  return {
    measuredAt,
    contentTokens,
    budgetUsedPercent: budgetUsedPercent(contentTokens),
    byProject,
    heaviestSources,
    lastRender
  };
}

/** Total des chunks actifs par source — une seule lecture de la feuille CHUNKS. */
export function tokensBySourceFromChunks(chunks: Array<{ sourceId: string; tokensIntegral: number; chunkStatus: string }>): Record<string, number> {
  const totals: Record<string, number> = {};
  chunks.forEach(chunk => {
    if (chunk.chunkStatus !== 'active') return;
    totals[chunk.sourceId] = (totals[chunk.sourceId] || 0) + (chunk.tokensIntegral || 0);
  });
  return totals;
}

export function readLastRenderSummary(): LastRenderSummary | null {
  const raw = PropertiesService.getScriptProperties().getProperty(LAST_RENDER_PROPERTY_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as LastRenderSummary;
  } catch (e) {
    // Une propriété corrompue ne doit pas empêcher d'afficher l'estimation
    // courante, qui est la donnée utile.
    return null;
  }
}

export function writeLastRenderSummary(result: RenderResult, at: string): void {
  const summary: LastRenderSummary = {
    at,
    estimatedTokens: result.estimatedTokens,
    budgetUsedPercent: result.budgetUsedPercent,
    filesWritten: result.filesWritten.length
  };
  PropertiesService.getScriptProperties().setProperty(LAST_RENDER_PROPERTY_KEY, JSON.stringify(summary));
}

/** Point d'entrée : mesure le corpus courant sans écrire une seule ligne sur Drive. */
export function estimateCorpusVolume(): CorpusVolume {
  const config = getConfig();
  const projects = Referentiel.projects();
  const selection = selectCorpusSources(
    projects,
    Referentiel.documents({ documentStatus: 'active' }),
    Referentiel.threads(),
    Referentiel.driveSources(true),
    new Set(listCuratedShortcutTargetIds()),
    config.mailWindowDays,
    EntityLabels.list(config.indexSpreadsheetId, {
      entityIdPrefix: 'THR-',
      origin: 'source_authorization',
      writers: ['rag']
    })
  );

  return summariseCorpusVolume(
    selection,
    projects,
    tokensBySourceFromChunks(chunksRepo().findAll()),
    config.gemTokenBudgetPerSource,
    new Date().toISOString(),
    readLastRenderSummary()
  );
}

/** Réexport pour que l'appelant n'ait pas à connaître deux modules. */
export { estimateTokens };
