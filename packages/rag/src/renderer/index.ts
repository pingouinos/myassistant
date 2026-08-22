/**
 * Génération des Markdown consommés par le GEM (ARCHITECTURE.md §5.1,
 * §5.5, §9). Deux étages : un `INDEX_<projet>.md` toujours chargé (une
 * phrase par entrée), et un `<projet>_CORPUS.md` unique portant tous les
 * documents/threads du projet — les labels restent une métadonnée/filtre
 * affichée dans chaque bloc (front-matter), pas une structure de fichiers :
 * un vrai découpage viendra du chantier séparé GEM_SCOPES. Écrase les
 * fichiers existants plutôt que d'en recréer (`DriveIndex.writeMarkdown`)
 * pour que les URLs restent stables. Exclusion systématique des entrées
 * `restricted` (règle d'or #11) — appliquée ici, pas seulement en amont,
 * en cas d'oubli dans un connecteur.
 */

import {
  getConfig,
  Referentiel,
  DriveIndex,
  DocumentEntry,
  DriveSourceEntry,
  ThreadEntry,
  Project,
  isProjectAutomationEnabled
} from '@myassistant/core';
import { listCuratedShortcutTargetIds } from '../sources';
import { parseJsonlCache, renderChunkLinesAsText } from '../chunker';

export interface RenderResult {
  filesWritten: string[];
  filesRetired: string[];
  estimatedTokens: number;
  budgetUsedPercent: number;
  skippedProjectCodes: string[];
  cancelledProjectCodes: string[];
  /** Sources basculées en `index_seul` faute de tenir dans le plafond par source — leur contenu n'est pas publié, jamais tronqué (§6.2/§6.4). Annoncées ici, dans le Markdown lui-même et dans les logs. */
  indexOnlySources: IndexOnlySource[];
  /** Sources les plus lourdes du corpus, plus lourde en premier — de quoi rendre le budget actionnable (§6.4) sans ouvrir chaque fichier. */
  heaviestSources: SourceWeight[];
}

export interface IndexOnlySource {
  id: string;
  title: string;
  url: string;
  /** Poids qu'aurait eu son contenu intégral — ce qui a motivé la bascule, et ce que l'exploitant doit arbitrer. */
  tokens: number;
}

export interface SourceWeight {
  id: string;
  title: string;
  tokens: number;
}

const GEM_TOKEN_BUDGET = 1_000_000;
/** Nombre de sources remontées dans `heaviestSources` — §9 en prévoit un top 15 dans l'écran dédié ; 15 ici aussi, pour que l'écran n'ait rien à recalculer. */
const HEAVIEST_SOURCES_REPORTED = 15;

export function renderMarkdown(): RenderResult {
  const config = getConfig();
  const mailWindowDays = config.mailWindowDays;
  const projects = Referentiel.projects();
  const activeProjectCodes = automationEligibleProjectCodes(projects);
  const driveSources = Referentiel.driveSources(true);
  const legacyCuratedTargetIds = new Set(listCuratedShortcutTargetIds());

  const documents = Referentiel.documents({ documentStatus: 'active' })
    .filter(d => d.confidentiality !== 'restricted');
  const threads = Referentiel.threads()
    .filter(t => t.confidentiality !== 'restricted' && activeProjectCodes.has(t.projectCode) && isWithinWindowOrPermanent(t, mailWindowDays));

  const byProject = new Map<string, { docs: DocumentEntry[]; threads: ThreadEntry[] }>();
  const bucket = (code: string) => {
    if (!byProject.has(code)) byProject.set(code, { docs: [], threads: [] });
    return byProject.get(code)!;
  };
  // Créer aussi les buckets vides : un projet actif dont la dernière source
  // vient d'être retirée doit voir son INDEX vidé et ses anciens fichiers de
  // thème neutralisés, sinon un Gem attaché continuerait à lire du contenu
  // hors périmètre.
  activeProjectCodes.forEach(code => bucket(code));
  documents.forEach(document => {
    effectiveDriveProjectCodes(document.driveId, document.projectCode, projects, driveSources, legacyCuratedTargetIds)
      .forEach(code => bucket(code).docs.push(document));
  });
  threads.forEach(t => bucket(t.projectCode || 'NON_CLASSE').threads.push(t));

  const filesWritten: string[] = [];
  const filesRetired: string[] = [];
  const expectedFileIds = new Set<string>();
  let totalTokens = 0;
  // Une même source peut appartenir à plusieurs projets (voir
  // effectiveDriveProjectCodes) : collectée par id pour ne la compter et ne
  // la signaler qu'une fois, quel que soit le nombre de corpus qui la portent.
  const budget: BudgetCollector = {
    tokensPerSource: config.gemTokenBudgetPerSource,
    indexOnly: new Map(),
    weights: new Map()
  };

  byProject.forEach((entry, projectCode) => {
    const project = projects.find(p => p.code === projectCode);
    const label = project?.label || projectCode;

    // Corpus avant INDEX : c'est le rendu du corpus qui détermine quelles
    // sources basculent en `index_seul`, et l'INDEX doit pouvoir les marquer
    // comme non chargées. L'ordre des écritures Drive n'a aucune importance
    // par ailleurs — les deux fichiers sont indépendants.
    if (entry.docs.length > 0 || entry.threads.length > 0) {
      const content = renderCorpusFile(label, projectCode, entry.docs, entry.threads, config.contentFolderId, budget);
      const fileName = `${projectCode}_CORPUS.md`;
      const fileId = DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
      filesWritten.push(fileName);
      expectedFileIds.add(fileId);
      totalTokens += estimateTokens(content);
    }

    const indexContent = renderIndex(label, entry.docs, entry.threads, budget);
    const indexFileName = `INDEX_${projectCode}.md`;
    const indexFileId = DriveIndex.writeMarkdown(config.markdownFolderId, indexFileName, indexContent);
    filesWritten.push(indexFileName);
    expectedFileIds.add(indexFileId);
    totalTokens += estimateTokens(indexContent);
  });

  const allProjectCodes = projects.map(project => project.code);
  DriveIndex.listFiles(config.markdownFolderId).forEach(file => {
    const owner = markdownFileOwner(file.name, allProjectCodes);
    if (!owner || !activeProjectCodes.has(owner) || expectedFileIds.has(file.id)) return;
    DriveIndex.overwriteFile(file.id, retiredCorpusContent(owner));
    filesRetired.push(file.name);
  });

  return {
    filesWritten,
    filesRetired,
    estimatedTokens: totalTokens,
    budgetUsedPercent: Math.round((totalTokens / GEM_TOKEN_BUDGET) * 10000) / 100,
    skippedProjectCodes: projects.filter(p => !isProjectAutomationEnabled(p.projectStatus)).map(p => p.code),
    cancelledProjectCodes: projects.filter(p => p.projectStatus === 'cancelled').map(p => p.code),
    indexOnlySources: Array.from(budget.indexOnly.values()).sort((a, b) => b.tokens - a.tokens),
    heaviestSources: Array.from(budget.weights.values())
      .sort((a, b) => b.tokens - a.tokens)
      .slice(0, HEAVIEST_SOURCES_REPORTED)
  };
}

export interface BudgetCollector {
  tokensPerSource: number;
  indexOnly: Map<string, IndexOnlySource>;
  weights: Map<string, SourceWeight>;
}

/**
 * Applique le plafond par source (§6.4). Une source trop lourde n'est jamais
 * coupée : elle bascule en `index_seul` (§6.2), son contenu n'est pas publié
 * du tout et le bloc de corpus se réduit à un renvoi vers l'original.
 *
 * Publier un extrait partiel serait le pire des deux mondes — le GEM
 * répondrait à partir d'un fragment sans pouvoir constater qu'il lui manque
 * le reste, et une réponse confiante fondée sur la moitié d'un document est
 * plus nuisible qu'une absence de réponse. Ici la lacune est explicite :
 * la source reste listée dans l'INDEX, le corpus dit qu'elle n'est pas
 * chargée, le GEM renvoie à Drive.
 *
 * Le plafond vaut 0 par défaut (aucune bascule) : c'est un arbitrage que
 * l'exploitant pose sciemment au vu de `heaviestSources`, jamais un retrait
 * de contenu décidé à sa place.
 */
export function applySourceBudget(id: string, title: string, url: string, text: string, budget: BudgetCollector): string {
  const tokens = estimateTokens(text);
  budget.weights.set(id, { id, title, tokens });

  if (budget.tokensPerSource <= 0 || tokens <= budget.tokensPerSource) return text;

  budget.indexOnly.set(id, { id, title, url, tokens });
  // Poids réellement publié : celui du renvoi, pas celui du contenu écarté.
  const notice = indexOnlyNotice(tokens, budget.tokensPerSource, url);
  budget.weights.set(id, { id, title, tokens: estimateTokens(notice) });
  return notice;
}

function indexOnlyNotice(tokens: number, budgetPerSource: number, url: string): string {
  return [
    `> **[SOURCE NON CHARGÉE — INDEX SEUL]**`,
    `> Le contenu de cette source (~${tokens.toLocaleString('fr-FR')} tokens) dépasse le plafond de ${budgetPerSource.toLocaleString('fr-FR')} tokens par source retenu pour ce corpus.`,
    `> Il n'est **pas** reproduit ici — ni en entier, ni partiellement. Aucun extrait de ce document n'est présent dans ce corpus.`,
    `> Ne répondre sur son contenu ni le résumer : indiquer qu'il n'est pas chargé et renvoyer à [l'original sur Drive](${url}).`
  ].join('\n');
}

/**
 * Résout le périmètre canonique d'un document. Une ligne DRIVE_SOURCES,
 * même supprimée, prend toujours priorité sur la projection singulière
 * DOCUMENTS.projectCode. Un raccourci hérité sans ligne est exclu.
 */
export function effectiveDriveProjectCodes(
  driveId: string,
  legacyProjectCode: string,
  projects: Project[],
  sources: DriveSourceEntry[],
  legacyCuratedTargetIds: Set<string> = new Set()
): string[] {
  const activeCodes = automationEligibleProjectCodes(projects);
  const knownCodes = new Set(projects.map(project => project.code));
  const matchingSources = sources.filter(candidate => candidate.driveId === driveId && candidate.itemType === 'file');
  if (matchingSources.length > 1) return [];
  const source = matchingSources[0];
  if (source) {
    if (source.status === 'deleted' || source.itemType !== 'file') return [];
    const assigned = Array.from(new Set(source.projectCodes.map(code => code.trim()).filter(Boolean))).sort();
    if (!assigned.length || assigned.some(code => !knownCodes.has(code))) return [];
    return assigned.filter(code => activeCodes.has(code));
  }
  if (legacyCuratedTargetIds.has(driveId)) return [];
  return legacyProjectCode && activeCodes.has(legacyProjectCode) ? [legacyProjectCode] : [];
}

/** Propriétaire d'un artefact de l'ancien renderer, avec codes imbriqués. */
export function markdownFileOwner(filename: string, projectCodes: string[]): string | null {
  const indexOwner = projectCodes.find(code => filename === `INDEX_${code}.md`);
  if (indexOwner) return indexOwner;
  return projectCodes
    .slice()
    .sort((a, b) => b.length - a.length)
    .find(code => filename.startsWith(`${code}_`) && filename.endsWith('.md')) || null;
}

function retiredCorpusContent(projectCode: string): string {
  return `# Corpus retiré — ${projectCode}\n\nCe fichier ne contient plus de source éligible. Il est conservé uniquement pour préserver son URL Drive stable.\n`;
}

/** Codes des seuls projets dont le corpus peut être régénéré. */
export function automationEligibleProjectCodes(projects: Project[]): Set<string> {
  return new Set(projects.filter(p => isProjectAutomationEnabled(p.projectStatus)).map(p => p.code));
}

function isWithinWindowOrPermanent(thread: ThreadEntry, windowDays: number): boolean {
  if (thread.regime === 'permanent') return true;
  const lastMs = new Date(thread.lastMessageDate).getTime();
  if (isNaN(lastMs)) return false;
  return Date.now() - lastMs <= windowDays * 86400000;
}

function renderIndex(projectLabel: string, docs: DocumentEntry[], threads: ThreadEntry[], budget: BudgetCollector): string {
  const notLoaded = (id: string) => (budget.indexOnly.has(id) ? ' — ⚠️ **non chargé** (consulter l\'original)' : '');

  let md = `# INDEX — ${projectLabel}\n\n`;
  md += `*Chargé systématiquement dans le GEM — un résumé d'une phrase par entrée. Le détail est dans les fichiers par thème.*\n\n`;
  if (budget.indexOnly.size > 0) {
    md += `*Les entrées marquées « non chargé » existent mais leur contenu n'est pas dans le corpus : ne rien affirmer à leur sujet, renvoyer à leur lien.*\n\n`;
  }
  md += `*Dernière génération : ${new Date().toISOString()}*\n\n---\n\n`;

  if (docs.length > 0) {
    md += `## Documents\n\n`;
    docs.forEach(d => {
      // `id` plutôt que `typeCode`/`labels` recopiés du corpus : c'est la clé
      // qui permet au GEM de citer l'entrée et de la retrouver dans le
      // CORPUS, et le seul champ que le corpus ne répète pas juste à côté.
      md += `- \`${d.id}\` [${d.title}](${d.url})${notLoaded(d.id)}\n`;
    });
    md += '\n';
  }

  if (threads.length > 0) {
    md += `## Fils de discussion\n\n`;
    threads.forEach(t => {
      // Le résumé, lui, n'est pas dans le corpus sous cette forme : gardé.
      // La mention "(résumé non saisi…)" ne l'est pas — elle s'adressait à
      // l'exploitant, pas au GEM, qui la lisait comme du contenu.
      const summary = t.summary ? ` — ${t.summary}` : '';
      md += `- \`${t.id}\` **${t.subject}**${summary} (${t.messageCount} msg, dernier le ${t.lastMessageDate.slice(0, 10)})${notLoaded(t.id)}\n`;
    });
    md += '\n';
  }

  return md;
}

function renderCorpusFile(
  projectLabel: string,
  projectCode: string,
  docs: DocumentEntry[],
  threads: ThreadEntry[],
  contentFolderId: string,
  budget: BudgetCollector
): string {
  let md = `# ${projectLabel} — Corpus\n\n`;
  md += `*Instruction GEM : en cas de contradiction entre sources, privilégier la date la plus récente et signaler explicitement la contradiction. Tout bloc de contenu présent ici est le document intégral ; une source marquée [SOURCE NON CHARGÉE — INDEX SEUL] n'a aucun contenu dans ce corpus, ne rien en affirmer.*\n\n---\n\n`;

  docs.forEach(d => {
    // Le titre et l'URL vivent dans le front-matter : le `## titre` et le lien
    // qui le suivaient recopiaient les deux à l'identique, ~4 lignes par
    // document sans information neuve. Un seul titre lié les remplace.
    md += frontMatterDocument(d, projectCode) + '\n';
    md += `## [${d.title}](${d.url})\n\n`;
    md += applySourceBudget(d.id, d.title, d.url, documentContentBlock(d), budget) + '\n\n---\n\n';
  });

  threads.forEach(t => {
    const url = threadUrl(t);
    md += frontMatterThread(t, projectCode) + '\n';
    md += `## [${t.subject}](${url})\n\n${t.summary ? t.summary + '\n\n' : ''}`;
    md += `*${t.messageCount} message(s), du ${t.startDate.slice(0, 10)} au ${t.lastMessageDate.slice(0, 10)}.*\n\n`;
    md += applySourceBudget(t.id, t.subject, url, threadContentBlock(t, contentFolderId), budget) + '\n\n---\n\n';
  });

  return md;
}

function threadUrl(t: ThreadEntry): string {
  return `https://mail.google.com/mail/u/0/#all/${t.gmailThreadId}`;
}

/**
 * "Contenu intégral" (§6.2) : simple lecture du fichier de contenu déjà
 * extrait/nettoyé au scan (voir discovery/index.ts, DOCUMENTS.contentFileId)
 * — jamais de ré-extraction ici. `renderMarkdown` n'est pas passé par
 * `JobRunner` (§5.1) : rester sur une lecture Drive bon marché est ce qui
 * lui permet de rester synchrone sans risquer la limite de 6 min. Pas
 * encore de `niveauInjection`/`synthese` par ancienneté ni de garde-fou de
 * budget par fichier (§6.3) — ce fichier injecte toujours l'intégral,
 * volontairement, en attendant ce chantier séparé.
 */
function documentContentBlock(d: DocumentEntry): string {
  if (!d.contentFileId) {
    return '*(Contenu non disponible — relancer un scan Drive après avoir configuré CONTENT_FOLDER_ID.)*';
  }
  try {
    const raw = DriveApp.getFileById(d.contentFileId).getBlob().getDataAsString();
    try {
      return renderChunkLinesAsText(parseJsonlCache(raw));
    } catch {
      // Fenêtre de migration : document pas encore rescanné sous le nouveau
      // format JSONL (voir discovery/index.ts, ChunkEntry) — le fichier est
      // encore l'ancien Markdown à plat. Passthrough brut plutôt que
      // "introuvable", le temps que le scan complet rattrape ce document.
      return raw;
    }
  } catch {
    return '*(Contenu introuvable — le fichier de contenu a peut-être été supprimé.)*';
  }
}

function threadContentBlock(t: ThreadEntry, contentFolderId: string): string {
  if (!t.contentFileId) {
    return '*(Contenu non disponible — relancer un scan Gmail après avoir configuré CONTENT_FOLDER_ID.)*';
  }
  try {
    return DriveApp.getFileById(t.contentFileId).getBlob().getDataAsString();
  } catch {
    // contentFileId périmé : fichier supprimé puis recréé par un scan suivant
    // (nouvel ID), la ligne THREADS n'étant réécrite que quand le fil change.
    // Le nom du fichier, lui, est déterministe — même convention que
    // fetch.ts (`thread-<gmailThreadId>.md`).
    try {
      const byName = DriveIndex.readFileByName(contentFolderId, `thread-${t.gmailThreadId}.md`);
      if (byName !== null) return byName;
    } catch {
      // dossier de contenu lui-même inaccessible : même issue que fichier absent.
    }
    return `*(Contenu introuvable — ni l'ID ${t.contentFileId} ni le fichier thread-${t.gmailThreadId}.md dans le dossier de contenu. Relancer un scan Gmail après avoir vidé lastHistoryId sur ce fil.)*`;
  }
}

/**
 * Front-matter réduit aux champs qui portent une information au GEM. Sont
 * volontairement absents, après comparaison avec l'ancien parser mono-fichier
 * (`rag_old.gs`, dont le bloc d'en-tête tenait en trois lignes) :
 *
 * - `source`, `type: thread` — constants par famille, déductibles de l'URL ;
 * - `scan_date` — métadonnée d'exploitation, lisible dans DOCUMENTS/THREADS,
 *   jamais utile pour répondre à une question métier ;
 * - `status` — le renderer ne publie que des entrées actives (voir le filtre
 *   `documentStatus: 'active'` en tête de `renderMarkdown`), la ligne valait
 *   donc toujours `active` ;
 * - `title`/`url` — désormais portés par le titre lié qui suit immédiatement.
 *
 * Les champs à valeur variable (`labels`, `software`, `participants`,
 * `replaced_by`) ne sont émis que renseignés : `labels: []` répété sur 200
 * documents coûte le prix d'un document entier et n'apprend rien.
 */
function frontMatterThread(t: ThreadEntry, projectCode: string): string {
  return frontMatter_([
    ['id', t.id],
    ['project', projectCode],
    ['start_date', t.startDate.slice(0, 10)],
    ['last_message_date', t.lastMessageDate.slice(0, 10)],
    ['message_count', String(t.messageCount)],
    ['regime', t.regime],
    ['participants', listValue_(t.participants)],
    ['labels', listValue_(t.labels)],
    ['software', listValue_(t.software)]
  ]);
}

function frontMatterDocument(d: DocumentEntry, projectCode: string): string {
  return frontMatter_([
    ['id', d.id],
    ['project', projectCode],
    ['type', d.typeCode],
    ['document_date', (d.documentDate || '').slice(0, 10)],
    ['labels', listValue_(d.labels)],
    ['software', listValue_(d.software)],
    ['replaced_by', d.replacedBy]
  ]);
}

/** Assemble un bloc YAML en omettant les champs vides — voir frontMatterDocument pour le pourquoi. */
function frontMatter_(fields: Array<[string, string]>): string {
  const lines = fields.filter(([, value]) => value).map(([key, value]) => `${key}: ${value}`);
  return ['---', ...lines, '---'].join('\n');
}

function listValue_(values: string[]): string {
  return values.length ? `[${values.join(', ')}]` : '';
}

/**
 * ~3,5 caractères par token en français (§6.4, "Estimation volontairement
 * conservatrice"). Le `/4` d'avant était la valeur anglophone : il
 * sous-estimait le corpus d'environ 14 %, soit le mauvais sens pour un
 * garde-fou de budget.
 */
const CHARS_PER_TOKEN = 3.5;

export function estimateTokens(content: string): number {
  return Math.ceil(content.length / CHARS_PER_TOKEN);
}

export function findProjectLabel(projects: Project[], code: string): string {
  return projects.find(p => p.code === code)?.label || code;
}
