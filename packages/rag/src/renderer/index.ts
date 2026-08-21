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
}

const GEM_TOKEN_BUDGET = 1_000_000;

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

  byProject.forEach((entry, projectCode) => {
    const project = projects.find(p => p.code === projectCode);
    const label = project?.label || projectCode;

    const indexContent = renderIndex(label, entry.docs, entry.threads);
    const indexFileName = `INDEX_${projectCode}.md`;
    const indexFileId = DriveIndex.writeMarkdown(config.markdownFolderId, indexFileName, indexContent);
    filesWritten.push(indexFileName);
    expectedFileIds.add(indexFileId);
    totalTokens += estimateTokens(indexContent);

    if (entry.docs.length > 0 || entry.threads.length > 0) {
      const content = renderCorpusFile(label, projectCode, entry.docs, entry.threads, config.contentFolderId);
      const fileName = `${projectCode}_CORPUS.md`;
      const fileId = DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
      filesWritten.push(fileName);
      expectedFileIds.add(fileId);
      totalTokens += estimateTokens(content);
    }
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
    cancelledProjectCodes: projects.filter(p => p.projectStatus === 'cancelled').map(p => p.code)
  };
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

function renderIndex(projectLabel: string, docs: DocumentEntry[], threads: ThreadEntry[]): string {
  let md = `# INDEX — ${projectLabel}\n\n`;
  md += `*Chargé systématiquement dans le GEM — un résumé d'une phrase par entrée. Le détail est dans les fichiers par thème.*\n\n`;
  md += `*Dernière génération : ${new Date().toISOString()}*\n\n---\n\n`;

  if (docs.length > 0) {
    md += `## Documents\n\n`;
    docs.forEach(d => {
      md += `- **${d.title}** (${d.typeCode}) — [Ouvrir](${d.url})${d.labels.length ? ' — ' + d.labels.join(', ') : ''}\n`;
    });
    md += '\n';
  }

  if (threads.length > 0) {
    md += `## Fils de discussion\n\n`;
    threads.forEach(t => {
      const summary = t.summary || '(résumé non saisi — compléter la colonne "summary" de THREADS)';
      md += `- **${t.subject}** — ${summary} (${t.messageCount} message(s), dernier le ${t.lastMessageDate.slice(0, 10)})\n`;
    });
    md += '\n';
  }

  return md;
}

function renderCorpusFile(projectLabel: string, projectCode: string, docs: DocumentEntry[], threads: ThreadEntry[], contentFolderId: string): string {
  let md = `# ${projectLabel} — Corpus\n\n`;
  md += `*Instruction GEM : en cas de contradiction entre sources, privilégier la date la plus récente et signaler explicitement la contradiction.*\n\n---\n\n`;

  docs.forEach(d => {
    md += frontMatterDocument(d, projectCode) + '\n';
    md += `## ${d.title}\n\n🔗 [Ouvrir le document](${d.url})\n\n`;
    md += documentContentBlock(d) + '\n\n---\n\n';
  });

  threads.forEach(t => {
    md += frontMatterThread(t, projectCode) + '\n';
    md += `## ${t.subject}\n\n${t.summary ? t.summary + '\n\n' : ''}`;
    md += `*${t.messageCount} message(s), du ${t.startDate.slice(0, 10)} au ${t.lastMessageDate.slice(0, 10)}.*\n\n`;
    md += threadContentBlock(t, contentFolderId) + '\n\n---\n\n';
  });

  return md;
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

function frontMatterThread(t: ThreadEntry, projectCode: string): string {
  return [
    '---',
    `id: ${t.id}`,
    `title: ${t.subject}`,
    'source: gmail',
    `url: https://mail.google.com/mail/u/0/#all/${t.gmailThreadId}`,
    'type: thread',
    `participants: [${t.participants.join(', ')}]`,
    `start_date: ${t.startDate.slice(0, 10)}`,
    `last_message_date: ${t.lastMessageDate.slice(0, 10)}`,
    `message_count: ${t.messageCount}`,
    `scan_date: ${t.scanDate.slice(0, 10)}`,
    `project: ${projectCode}`,
    `labels: [${t.labels.join(', ')}]`,
    `software: [${t.software.join(', ')}]`,
    `regime: ${t.regime}`,
    `status: active`,
    'replaced_by: null',
    '---'
  ].join('\n');
}

function frontMatterDocument(d: DocumentEntry, projectCode: string): string {
  return [
    '---',
    `id: ${d.id}`,
    `title: ${d.title}`,
    'source: drive',
    `url: ${d.url}`,
    `type: ${d.typeCode}`,
    `document_date: ${(d.documentDate || '').slice(0, 10)}`,
    `scan_date: ${(d.scanDate || '').slice(0, 10)}`,
    `project: ${projectCode}`,
    `labels: [${d.labels.join(', ')}]`,
    `software: [${d.software.join(', ')}]`,
    `status: ${d.documentStatus}`,
    `replaced_by: ${d.replacedBy || 'null'}`,
    '---'
  ].join('\n');
}

function estimateTokens(content: string): number {
  return Math.ceil(content.length / 4);
}

export function findProjectLabel(projects: Project[], code: string): string {
  return projects.find(p => p.code === code)?.label || code;
}
