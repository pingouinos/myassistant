/**
 * Génération des Markdown consommés par le GEM (ARCHITECTURE.md §5.1,
 * §5.5, §9). Deux étages : un `INDEX_<projet>.md` toujours chargé (une
 * phrase par entrée), et un Markdown par axe thématique. Écrase les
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
  ThreadEntry,
  Project,
  isProjectAutomationEnabled
} from '@myassistant/core';

export interface RenderResult {
  filesWritten: string[];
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

  const documents = Referentiel.documents({ documentStatus: 'active' })
    .filter(d => d.confidentiality !== 'restricted' && activeProjectCodes.has(d.projectCode));
  const threads = Referentiel.threads()
    .filter(t => t.confidentiality !== 'restricted' && activeProjectCodes.has(t.projectCode) && isWithinWindowOrPermanent(t, mailWindowDays));

  const byProject = new Map<string, { docs: DocumentEntry[]; threads: ThreadEntry[] }>();
  const bucket = (code: string) => {
    if (!byProject.has(code)) byProject.set(code, { docs: [], threads: [] });
    return byProject.get(code)!;
  };
  documents.forEach(d => bucket(d.projectCode || 'NON_CLASSE').docs.push(d));
  threads.forEach(t => bucket(t.projectCode || 'NON_CLASSE').threads.push(t));

  const filesWritten: string[] = [];
  let totalTokens = 0;

  byProject.forEach((entry, projectCode) => {
    if (entry.docs.length === 0 && entry.threads.length === 0) return;
    const project = projects.find(p => p.code === projectCode);
    const label = project?.label || projectCode;

    const indexContent = renderIndex(label, entry.docs, entry.threads);
    const indexFileName = `INDEX_${projectCode}.md`;
    DriveIndex.writeMarkdown(config.markdownFolderId, indexFileName, indexContent);
    filesWritten.push(indexFileName);
    totalTokens += estimateTokens(indexContent);

    const themeCodes = new Set<string>();
    entry.docs.forEach(d => d.themes.forEach(t => themeCodes.add(t)));
    entry.threads.forEach(t => t.themes.forEach(t2 => themeCodes.add(t2)));

    themeCodes.forEach(themeCode => {
      const themeDocs = entry.docs.filter(d => d.themes.includes(themeCode));
      const themeThreads = entry.threads.filter(t => t.themes.includes(themeCode));
      const content = renderThemeFile(label, themeCode, themeDocs, themeThreads);
      const fileName = `${projectCode}_${themeCode}.md`;
      DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
      filesWritten.push(fileName);
      totalTokens += estimateTokens(content);
    });

    // Rien de non classé ne doit disparaître silencieusement du corpus.
    const untaggedDocs = entry.docs.filter(d => d.themes.length === 0);
    const untaggedThreads = entry.threads.filter(t => t.themes.length === 0);
    if (untaggedDocs.length > 0 || untaggedThreads.length > 0) {
      const content = renderThemeFile(label, 'DIVERS', untaggedDocs, untaggedThreads);
      const fileName = `${projectCode}_DIVERS.md`;
      DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
      filesWritten.push(fileName);
      totalTokens += estimateTokens(content);
    }
  });

  return {
    filesWritten,
    estimatedTokens: totalTokens,
    budgetUsedPercent: Math.round((totalTokens / GEM_TOKEN_BUDGET) * 10000) / 100,
    skippedProjectCodes: projects.filter(p => !isProjectAutomationEnabled(p.projectStatus)).map(p => p.code),
    cancelledProjectCodes: projects.filter(p => p.projectStatus === 'cancelled').map(p => p.code)
  };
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
      md += `- **${d.title}** (${d.typeCode}) — [Ouvrir](${d.url})${d.themes.length ? ' — ' + d.themes.join(', ') : ''}\n`;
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

function renderThemeFile(projectLabel: string, themeCode: string, docs: DocumentEntry[], threads: ThreadEntry[]): string {
  let md = `# ${projectLabel} — ${themeCode}\n\n`;
  md += `*Instruction GEM : en cas de contradiction entre sources, privilégier la date la plus récente et signaler explicitement la contradiction.*\n\n---\n\n`;

  docs.forEach(d => {
    md += frontMatterDocument(d) + '\n';
    md += `## ${d.title}\n\n🔗 [Ouvrir le document](${d.url})\n\n`;
    md += documentContentBlock(d) + '\n\n---\n\n';
  });

  threads.forEach(t => {
    md += frontMatterThread(t) + '\n';
    md += `## ${t.subject}\n\n${t.summary ? t.summary + '\n\n' : ''}`;
    md += `*${t.messageCount} message(s), du ${t.startDate.slice(0, 10)} au ${t.lastMessageDate.slice(0, 10)}.*\n\n---\n\n`;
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
    return DriveApp.getFileById(d.contentFileId).getBlob().getDataAsString();
  } catch {
    return '*(Contenu introuvable — le fichier de contenu a peut-être été supprimé.)*';
  }
}

function frontMatterThread(t: ThreadEntry): string {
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
    `project: ${t.projectCode}`,
    `themes: [${t.themes.join(', ')}]`,
    `sub_themes: [${t.subThemes.join(', ')}]`,
    `software: [${t.software.join(', ')}]`,
    `regime: ${t.regime}`,
    `status: active`,
    'replaced_by: null',
    '---'
  ].join('\n');
}

function frontMatterDocument(d: DocumentEntry): string {
  return [
    '---',
    `id: ${d.id}`,
    `title: ${d.title}`,
    'source: drive',
    `url: ${d.url}`,
    `type: ${d.typeCode}`,
    `document_date: ${(d.documentDate || '').slice(0, 10)}`,
    `scan_date: ${(d.scanDate || '').slice(0, 10)}`,
    `project: ${d.projectCode}`,
    `themes: [${d.themes.join(', ')}]`,
    `sub_themes: [${d.subThemes.join(', ')}]`,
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
