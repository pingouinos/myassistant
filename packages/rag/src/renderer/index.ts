/**
 * Génération des Markdown consommés par le GEM (ARCHITECTURE.md §5.1,
 * §5.5, §9). Deux étages : un `INDEX_<projet>.md` toujours chargé (une
 * phrase par entrée), et un Markdown par axe thématique. Écrase les
 * fichiers existants plutôt que d'en recréer (`DriveIndex.writeMarkdown`)
 * pour que les URLs restent stables. Exclusion systématique des entrées
 * `restreint` (règle d'or #11) — appliquée ici, pas seulement en amont,
 * en cas d'oubli dans un connecteur.
 */

import { getConfig, Referentiel, DriveIndex, DocumentEntry, ThreadEntry, Projet } from '@myassistant/core';

export interface RenderResult {
  filesWritten: string[];
  estimatedTokens: number;
  budgetUsedPercent: number;
}

const GEM_TOKEN_BUDGET = 1_000_000;

export function renderMarkdown(): RenderResult {
  const config = getConfig();
  const mailWindowDays = config.mailWindowDays;

  const documents = Referentiel.documents({ statutDocument: 'actif' }).filter(d => d.confidentialite !== 'restreint');
  const threads = Referentiel.threads().filter(t => t.confidentialite !== 'restreint' && isWithinWindowOrPermanent(t, mailWindowDays));
  const projets = Referentiel.projets();

  const byProjet = new Map<string, { docs: DocumentEntry[]; threads: ThreadEntry[] }>();
  const bucket = (code: string) => {
    if (!byProjet.has(code)) byProjet.set(code, { docs: [], threads: [] });
    return byProjet.get(code)!;
  };
  documents.forEach(d => bucket(d.projetCode || 'NON_CLASSE').docs.push(d));
  threads.forEach(t => bucket(t.projetCode || 'NON_CLASSE').threads.push(t));

  const filesWritten: string[] = [];
  let totalTokens = 0;

  byProjet.forEach((entry, projetCode) => {
    if (entry.docs.length === 0 && entry.threads.length === 0) return;
    const projet = projets.find(p => p.code === projetCode);
    const label = projet?.libelle || projetCode;

    const indexContent = renderIndex(label, entry.docs, entry.threads);
    const indexFileName = `INDEX_${projetCode}.md`;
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
      const fileName = `${projetCode}_${themeCode}.md`;
      DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
      filesWritten.push(fileName);
      totalTokens += estimateTokens(content);
    });

    // Rien de non classé ne doit disparaître silencieusement du corpus.
    const untaggedDocs = entry.docs.filter(d => d.themes.length === 0);
    const untaggedThreads = entry.threads.filter(t => t.themes.length === 0);
    if (untaggedDocs.length > 0 || untaggedThreads.length > 0) {
      const content = renderThemeFile(label, 'DIVERS', untaggedDocs, untaggedThreads);
      const fileName = `${projetCode}_DIVERS.md`;
      DriveIndex.writeMarkdown(config.markdownFolderId, fileName, content);
      filesWritten.push(fileName);
      totalTokens += estimateTokens(content);
    }
  });

  return { filesWritten, estimatedTokens: totalTokens, budgetUsedPercent: Math.round((totalTokens / GEM_TOKEN_BUDGET) * 10000) / 100 };
}

function isWithinWindowOrPermanent(thread: ThreadEntry, windowDays: number): boolean {
  if (thread.regime === 'permanent') return true;
  const lastMs = new Date(thread.dateDernierMessage).getTime();
  if (isNaN(lastMs)) return false;
  return Date.now() - lastMs <= windowDays * 86400000;
}

function renderIndex(projetLabel: string, docs: DocumentEntry[], threads: ThreadEntry[]): string {
  let md = `# INDEX — ${projetLabel}\n\n`;
  md += `*Chargé systématiquement dans le GEM — un résumé d'une phrase par entrée. Le détail est dans les fichiers par thème.*\n\n`;
  md += `*Dernière génération : ${new Date().toISOString()}*\n\n---\n\n`;

  if (docs.length > 0) {
    md += `## Documents\n\n`;
    docs.forEach(d => {
      md += `- **${d.titre}** (${d.typeCode}) — [Ouvrir](${d.url})${d.themes.length ? ' — ' + d.themes.join(', ') : ''}\n`;
    });
    md += '\n';
  }

  if (threads.length > 0) {
    md += `## Fils de discussion\n\n`;
    threads.forEach(t => {
      const summary = t.resume || '(résumé non saisi — compléter la colonne "resume" de THREADS)';
      md += `- **${t.sujet}** — ${summary} (${t.nbMessages} message(s), dernier le ${t.dateDernierMessage.slice(0, 10)})\n`;
    });
    md += '\n';
  }

  return md;
}

function renderThemeFile(projetLabel: string, themeCode: string, docs: DocumentEntry[], threads: ThreadEntry[]): string {
  let md = `# ${projetLabel} — ${themeCode}\n\n`;
  md += `*Instruction GEM : en cas de contradiction entre sources, privilégier la date la plus récente et signaler explicitement la contradiction.*\n\n---\n\n`;

  docs.forEach(d => {
    md += frontMatterDocument(d) + '\n';
    md += `## ${d.titre}\n\n🔗 [Ouvrir le document](${d.url})\n\n`;
    md += `(Contenu extrait non dupliqué ici — voir DOCUMENTS.contentHash/dateScan dans le référentiel pour l'état du dernier scan.)\n\n---\n\n`;
  });

  threads.forEach(t => {
    md += frontMatterThread(t) + '\n';
    md += `## ${t.sujet}\n\n${t.resume ? t.resume + '\n\n' : ''}`;
    md += `*${t.nbMessages} message(s), du ${t.dateDebut.slice(0, 10)} au ${t.dateDernierMessage.slice(0, 10)}.*\n\n---\n\n`;
  });

  return md;
}

function frontMatterThread(t: ThreadEntry): string {
  return [
    '---',
    `id: ${t.id}`,
    `titre: ${t.sujet}`,
    'source: gmail',
    `url: https://mail.google.com/mail/u/0/#all/${t.gmailThreadId}`,
    'type: thread',
    `participants: [${t.participants.join(', ')}]`,
    `date_debut: ${t.dateDebut.slice(0, 10)}`,
    `date_dernier_message: ${t.dateDernierMessage.slice(0, 10)}`,
    `nb_messages: ${t.nbMessages}`,
    `date_scan: ${t.dateScan.slice(0, 10)}`,
    `projet: ${t.projetCode}`,
    `themes: [${t.themes.join(', ')}]`,
    `sous_themes: [${t.sousThemes.join(', ')}]`,
    `logiciels: [${t.logiciels.join(', ')}]`,
    `regime: ${t.regime}`,
    `statut: actif`,
    'remplace_par: null',
    '---'
  ].join('\n');
}

function frontMatterDocument(d: DocumentEntry): string {
  return [
    '---',
    `id: ${d.id}`,
    `titre: ${d.titre}`,
    'source: drive',
    `url: ${d.url}`,
    `type: ${d.typeCode}`,
    `date_document: ${(d.dateDocument || '').slice(0, 10)}`,
    `date_scan: ${(d.dateScan || '').slice(0, 10)}`,
    `projet: ${d.projetCode}`,
    `themes: [${d.themes.join(', ')}]`,
    `sous_themes: [${d.sousThemes.join(', ')}]`,
    `logiciels: [${d.logiciels.join(', ')}]`,
    `statut: ${d.statutDocument}`,
    `remplace_par: ${d.remplacePar || 'null'}`,
    '---'
  ].join('\n');
}

function estimateTokens(content: string): number {
  return Math.ceil(content.length / 4);
}

export function findProjetLabel(projets: Projet[], code: string): string {
  return projets.find(p => p.code === code)?.libelle || code;
}
