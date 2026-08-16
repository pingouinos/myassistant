/**
 * Balayage des dossiers Drive (ARCHITECTURE.md §5.1) — une seule logique
 * de découverte, tous types de documents confondus, notes de réunion
 * comprises. Récursif sur `scanFolderIds` ; l'ordre de retour est
 * déterministe (tri par ID) puisque `JobRunner` s'appuie sur un curseur
 * positionnel entre deux exécutions (voir core/jobs).
 */

import {
  getConfig,
  Referentiel,
  documentsRepo,
  DocumentEntry,
  Project,
  DriveIndex,
  isProjectAutomationEnabled
} from '@myassistant/core';
import { extractContent, cleanExtractedText, ExtractionChunk } from '../extractors';
import { classifyDocument } from '../classifier';

export interface DiscoveredFile {
  fileId: string;
  name: string;
  mimeType: string;
  url: string;
  lastUpdated: Date;
  /** true si trouvé sous meetingNotesFolderId (récursivement) — voir §4.1/§5.1. */
  isMeetingNote: boolean;
}

export function enumerateScanFolderFiles(): DiscoveredFile[] {
  // Les dossiers Drive sont encore configurés globalement, sans association
  // projet. On peut donc couper le scan sans ambiguïté lorsqu'aucun projet
  // n'est actif. Le filtrage projet par projet nécessitera des sources
  // gouvernées (dossier -> projet(s)) ; le renderer applique déjà le garde
  // complet en aval pour qu'aucun corpus inactif ne soit régénéré.
  if (!isDriveScanEnabled(Referentiel.projects())) {
    return [];
  }

  const config = getConfig();
  const files: DiscoveredFile[] = [];
  const seenFolderIds = new Set<string>();

  const queue: Array<{ folderId: string; isMeetingNote: boolean }> = config.scanFolderIds.map(id => ({
    folderId: id,
    isMeetingNote: !!config.meetingNotesFolderId && id === config.meetingNotesFolderId
  }));
  // Dossier des raccourcis "sources curées" (§5.1) : balayé comme n'importe
  // quel autre dossier — seule différence, ses fichiers passent par
  // resolveShortcut ci-dessous avant d'être poussés dans `files`.
  if (config.curatedFolderId) {
    queue.push({ folderId: config.curatedFolderId, isMeetingNote: config.curatedFolderId === config.meetingNotesFolderId });
  }

  while (queue.length) {
    const current = queue.shift()!;
    if (seenFolderIds.has(current.folderId)) continue;
    seenFolderIds.add(current.folderId);

    const folder = DriveApp.getFolderById(current.folderId);

    const subfolders = folder.getFolders();
    while (subfolders.hasNext()) {
      const sub = subfolders.next();
      queue.push({ folderId: sub.getId(), isMeetingNote: current.isMeetingNote });
    }

    const it = folder.getFiles();
    while (it.hasNext()) {
      let file = it.next();
      // Raccourci ("source curée", §5.1) : résolu vers sa cible réelle avant
      // d'être poussé — nom/URL/date/mimeType deviennent ceux de la cible,
      // pour que resolveTypeCode/extractContent/classifyDocument (name)
      // voient un fichier normal. Résolution cassée (cible supprimée/
      // inaccessible) : le fichier passe avec son mimeType de raccourci
      // intact, non résolu — extractContent le fera échouer plus loin
      // (ExtractionError), remontant dans le chemin déjà protégé/quarantiné
      // de JobRunner (voir processDiscoveredFile ci-dessous). resolveShortcut
      // lui-même ne lève jamais : cette boucle n'est pas protégée par
      // JobRunner (seul process() l'est), un raccourci cassé ne doit jamais
      // faire échouer tout le scan.
      if (file.getMimeType() === MimeType.SHORTCUT) {
        file = DriveIndex.resolveShortcut(file) || file;
      }
      files.push({
        fileId: file.getId(),
        name: file.getName(),
        mimeType: file.getMimeType(),
        url: file.getUrl(),
        // @types/google-apps-script type ce retour en GoogleAppsScript.Base.Date,
        // un type distinct du Date global (bien qu'identique à l'exécution) —
        // cast pour éviter de propager ce type spécifique GAS dans DiscoveredFile.
        lastUpdated: file.getLastUpdated() as unknown as Date,
        isMeetingNote: current.isMeetingNote
      });
    }
  }

  return files.sort((a, b) => (a.fileId < b.fileId ? -1 : a.fileId > b.fileId ? 1 : 0));
}

/** Garde global sûr tant que les dossiers Drive ne sont pas associés à des projets. */
export function isDriveScanEnabled(projects: Project[]): boolean {
  return projects.some(project => isProjectAutomationEnabled(project.projectStatus));
}

function resolveTypeCode(file: DiscoveredFile): string {
  if (file.isMeetingNote) return 'NOTE_REUNION';
  const match = Referentiel.docTypes().find(t => t.mimeTypes.includes(file.mimeType));
  return match ? match.code : 'AUTRE';
}

/** Un chunk par `### ancre` (Sheets/Slides) ; un seul chunk sans ancre (Docs/PDF) rendu tel quel — voir extractors/index.ts. */
function formatChunksAsMarkdown_(chunks: ExtractionChunk[]): string {
  if (chunks.length === 1 && !chunks[0].anchor) return chunks[0].text;
  return chunks.map(c => (c.anchor ? `### ${c.anchor}\n\n${c.text}` : c.text)).join('\n\n');
}

/**
 * Traite un fichier découvert : extrait, hash le texte (jamais les
 * octets, §4.7), classe, upsert son entrée DOCUMENTS par `driveId`. Si le
 * hash n'a pas changé depuis le dernier scan, ne fait rien — un
 * reformatage sans changement de fond, ou une écriture de named range par
 * backlog, ne redéclenche jamais un re-scan.
 *
 * "Contenu intégral" (§6.2) : le texte nettoyé, chunké avec ancres quand
 * le format le permet, est déposé dans un fichier Drive dédié plutôt que
 * dans une cellule (règle d'or #15) — DOCUMENTS ne garde qu'un pointeur
 * (`contentFileId`), lu tel quel par renderer/index.ts à la génération du
 * Markdown (aucune ré-extraction à ce moment-là).
 */
export function processDiscoveredFile(file: DiscoveredFile): void {
  const repo = documentsRepo();
  const existing = repo.findAll().find(d => d.driveId === file.fileId) || null;

  const extraction = extractContent(file.fileId, file.mimeType);
  const cleanedChunks = extraction.chunks
    .map(c => ({ anchor: c.anchor, text: cleanExtractedText(c.text) }))
    .filter(c => c.text);
  const cleanedText = cleanedChunks.map(c => c.text).join('\n\n');
  const newHash = DriveIndex.contentHash(cleanedText);

  if (existing && !DriveIndex.hasChanged(existing.contentHash, cleanedText)) {
    return;
  }

  const typeCode = resolveTypeCode(file);
  const classification = classifyDocument({ title: file.name, text: cleanedText });

  // Pas de CONTENT_FOLDER_ID configuré, ou rien d'extractible : pas
  // d'écriture — le pointeur précédent (le cas échéant) est conservé tel
  // quel plutôt qu'effacé, pour ne pas casser un Markdown déjà généré.
  const config = getConfig();
  let contentFileId = existing?.contentFileId || '';
  if (cleanedChunks.length && config.contentFolderId) {
    contentFileId = DriveIndex.writeContent(config.contentFolderId, `doc-${file.fileId}.md`, formatChunksAsMarkdown_(cleanedChunks));
  }

  const patch: Partial<DocumentEntry> = {
    driveId: file.fileId,
    url: file.url,
    title: file.name,
    mimeType: file.mimeType,
    typeCode,
    projectCode: classification.projectCode,
    themes: classification.themes,
    subThemes: classification.subThemes,
    software: classification.software,
    documentDate: file.lastUpdated.toISOString(),
    contentHash: newHash,
    contentFileId,
    scanDate: new Date().toISOString(),
    scanStatus: 'scanned',
    documentStatus: 'active',
    // Documents : 'normal' par défaut — l'inverse du régime mail, dont le défaut est 'restricted' (§5.2.2).
    confidentiality: 'normal',
    writable: DriveIndex.isWritable(file.fileId)
  };

  if (existing) {
    repo.update(existing.id, patch);
  } else {
    repo.insert({
      ...patch,
      author: '',
      replacedBy: ''
    } as Omit<DocumentEntry, 'id' | 'createdAt' | 'updatedAt'>);
  }
}
