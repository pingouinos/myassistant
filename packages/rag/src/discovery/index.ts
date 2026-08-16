/**
 * Découverte Drive. Les sources individuelles portent une autorisation
 * explicite dans DRIVE_SOURCES et sont revalidées avant le premier accès à
 * leur cible. Les dossiers historiques restent un périmètre global tant que
 * leur propre association projet n'est pas livrée.
 */

import {
  getConfig,
  Referentiel,
  documentsRepo,
  DocumentEntry,
  DriveSourceEntry,
  Project,
  DriveIndex,
  ValidationError,
  isProjectAutomationEnabled
} from '@myassistant/core';
import { extractContent, cleanExtractedText, ExtractionChunk } from '../extractors';
import { classifyDocument } from '../classifier';

export interface DiscoveredFile {
  /** Clé stable utilisée par JobRunner, indépendante des métadonnées Drive. */
  id: string;
  fileId: string;
  name: string;
  mimeType: string;
  url: string;
  lastUpdated: Date;
  /** true si trouvé sous meetingNotesFolderId ou déclaré comme note gouvernée. */
  isMeetingNote: boolean;
  /** Présent uniquement pour une ligne DRIVE_SOURCES. */
  sourceId?: string;
}

export interface GovernedSourceEligibility {
  eligibleProjectCodes: string[];
  valid: boolean;
  reason: 'eligible' | 'deleted' | 'unsupported' | 'unassigned' | 'unknown_project' | 'inactive';
}

/** Garde pur, fail-closed, réutilisé juste avant l'accès Drive. */
export function governedSourceEligibility(source: DriveSourceEntry, projects: Project[]): GovernedSourceEligibility {
  if (source.status === 'deleted') return { eligibleProjectCodes: [], valid: false, reason: 'deleted' };
  if (source.itemType !== 'file') return { eligibleProjectCodes: [], valid: false, reason: 'unsupported' };

  const projectByCode = new Map(projects.map(project => [project.code, project]));
  const codes = Array.from(new Set(source.projectCodes.map(code => code.trim()).filter(Boolean))).sort();
  if (!codes.length) return { eligibleProjectCodes: [], valid: false, reason: 'unassigned' };
  if (codes.some(code => !projectByCode.has(code))) {
    return { eligibleProjectCodes: [], valid: false, reason: 'unknown_project' };
  }

  const eligibleProjectCodes = codes.filter(code => isProjectAutomationEnabled(projectByCode.get(code)?.projectStatus));
  if (!eligibleProjectCodes.length) return { eligibleProjectCodes: [], valid: true, reason: 'inactive' };
  return { eligibleProjectCodes, valid: true, reason: 'eligible' };
}

export function enumerateScanFolderFiles(): DiscoveredFile[] {
  if (!isDriveScanEnabled(Referentiel.projects())) return [];

  const config = getConfig();
  const governedSources = Referentiel.driveSources(true);
  // Une affectation explicite (même supprimée) prévaut sur une découverte
  // physique par dossier : impossible de contourner une révocation en
  // déposant également le même fichier dans une racine globale.
  const governedDriveIds = new Set(governedSources.map(source => source.driveId));
  const files = new Map<string, DiscoveredFile>();
  const seenFolderIds = new Set<string>();
  const queue: Array<{ folderId: string; isMeetingNote: boolean }> = config.scanFolderIds.map(folderId => ({
    folderId,
    isMeetingNote: !!config.meetingNotesFolderId && folderId === config.meetingNotesFolderId
  }));

  while (queue.length) {
    const current = queue.shift()!;
    if (seenFolderIds.has(current.folderId)) continue;
    seenFolderIds.add(current.folderId);

    const folder = DriveApp.getFolderById(current.folderId);
    const subfolders = folder.getFolders();
    while (subfolders.hasNext()) {
      const subfolder = subfolders.next();
      queue.push({ folderId: subfolder.getId(), isMeetingNote: current.isMeetingNote });
    }

    const iterator = folder.getFiles();
    while (iterator.hasNext()) {
      const file = iterator.next();
      // Les raccourcis sont exclusivement traités via DRIVE_SOURCES. Les
      // résoudre ici ferait perdre leur autorisation et lirait des sources
      // héritées non affectées.
      if (file.getMimeType() === MimeType.SHORTCUT) continue;
      if (governedDriveIds.has(file.getId())) continue;
      if (files.has(`FILE:${file.getId()}`)) continue;

      files.set(`FILE:${file.getId()}`, {
        id: `FILE:${file.getId()}`,
        fileId: file.getId(),
        name: file.getName(),
        mimeType: file.getMimeType(),
        url: file.getUrl(),
        lastUpdated: file.getLastUpdated() as unknown as Date,
        isMeetingNote: current.isMeetingNote
      });
    }
  }

  // Les placeholders n'ouvrent jamais la cible. Les tombstones sont gardés
  // dans l'énumération pour stabiliser le curseur ; process() les ignore.
  governedSources.forEach(source => {
    files.set(`SOURCE:${source.id}`, {
      id: `SOURCE:${source.id}`,
      sourceId: source.id,
      fileId: source.driveId,
      name: source.displayName || source.driveId,
      mimeType: '',
      url: '',
      lastUpdated: new Date(0),
      isMeetingNote: source.kind === 'meetingNote'
    });
  });

  return Array.from(files.values()).sort((a, b) => a.id.localeCompare(b.id));
}

/** Garde global conservé pour les dossiers historiques non gouvernés. */
export function isDriveScanEnabled(projects: Project[]): boolean {
  return projects.some(project => isProjectAutomationEnabled(project.projectStatus));
}

function resolveTypeCode(file: DiscoveredFile): string {
  if (file.isMeetingNote) return 'NOTE_REUNION';
  const match = Referentiel.docTypes().find(type => type.mimeTypes.includes(file.mimeType));
  return match ? match.code : 'AUTRE';
}

function formatChunksAsMarkdown_(chunks: ExtractionChunk[]): string {
  if (chunks.length === 1 && !chunks[0].anchor) return chunks[0].text;
  return chunks.map(chunk => (chunk.anchor ? `### ${chunk.anchor}\n\n${chunk.text}` : chunk.text)).join('\n\n');
}

/**
 * Résout une source gouvernée au dernier moment. Aucun appel à la cible
 * n'est effectué si l'affectation est absente, supprimée, inconnue ou sans
 * projet `in_progress`.
 */
function resolveGovernedFile_(item: DiscoveredFile): { file: DiscoveredFile; projectCodes: string[] } | null {
  if (!item.sourceId) return { file: item, projectCodes: [] };

  const allSources = Referentiel.driveSources(true);
  const source = allSources.find(candidate => candidate.id === item.sourceId);
  if (!source) return null;
  if (allSources.filter(candidate => candidate.driveId === source.driveId && candidate.itemType === source.itemType).length !== 1) {
    throw new ValidationError(`Duplicate DRIVE_SOURCES bindings for ${source.itemType} ${source.driveId}; target was not opened.`);
  }
  const eligibility = governedSourceEligibility(source, Referentiel.projects());
  if (!eligibility.valid && eligibility.reason === 'unknown_project') {
    Logger.log(`[rag-drive-scan] DRIVE_SOURCES ${source.id} references an unknown project; target ${source.driveId} was not opened.`);
    return null;
  }
  if (eligibility.reason === 'unsupported') {
    Logger.log(`[rag-drive-scan] DRIVE_SOURCES ${source.id} uses unsupported itemType=${source.itemType}; target ${source.driveId} was not opened.`);
    return null;
  }
  if (eligibility.reason === 'unassigned') {
    Logger.log(`[rag-drive-scan] DRIVE_SOURCES ${source.id} has no projectCodes; target ${source.driveId} was not opened.`);
    return null;
  }
  if (eligibility.reason !== 'eligible') return null;

  // Premier accès à la cible : tous les gardes de gouvernance ont déjà été
  // appliqués ci-dessus.
  const target = DriveApp.getFileById(source.driveId);
  return {
    file: {
      ...item,
      fileId: target.getId(),
      name: target.getName(),
      mimeType: target.getMimeType(),
      url: target.getUrl(),
      lastUpdated: target.getLastUpdated() as unknown as Date,
      isMeetingNote: source.kind === 'meetingNote'
    },
    projectCodes: eligibility.eligibleProjectCodes
  };
}

export function processDiscoveredFile(item: DiscoveredFile): void {
  const resolved = resolveGovernedFile_(item);
  if (!resolved) return;
  const file = resolved.file;
  const governedProjectCodes = resolved.projectCodes;
  const repo = documentsRepo();
  const existing = repo.findAll().find(document => document.driveId === file.fileId) || null;

  const extraction = extractContent(file.fileId, file.mimeType);
  const cleanedChunks = extraction.chunks
    .map(chunk => ({ anchor: chunk.anchor, text: cleanExtractedText(chunk.text) }))
    .filter(chunk => chunk.text);
  const cleanedText = cleanedChunks.map(chunk => chunk.text).join('\n\n');

  // Une affectation éditée doit être visible même si le contenu n'a pas
  // changé. Le renderer joint néanmoins DRIVE_SOURCES en direct et reste le
  // garde canonique ; cette colonne n'est qu'une projection de compatibilité.
  const projectedProjectCode = governedProjectCodes[0] || '';
  if (existing && !DriveIndex.hasChanged(existing.contentHash, cleanedText)) {
    if (projectedProjectCode && existing.projectCode !== projectedProjectCode) {
      repo.update(existing.id, { projectCode: projectedProjectCode });
    }
    return;
  }

  const classification = classifyDocument({ title: file.name, text: cleanedText });
  const typeCode = resolveTypeCode(file);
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
    projectCode: projectedProjectCode || classification.projectCode,
    themes: classification.themes,
    subThemes: classification.subThemes,
    software: classification.software,
    documentDate: file.lastUpdated.toISOString(),
    contentHash: DriveIndex.contentHash(cleanedText),
    contentFileId,
    scanDate: new Date().toISOString(),
    scanStatus: 'scanned',
    documentStatus: 'active',
    confidentiality: 'normal',
    writable: DriveIndex.isWritable(file.fileId)
  };

  if (existing) {
    repo.update(existing.id, patch);
  } else {
    repo.insert({ ...patch, author: '', replacedBy: '' } as Omit<DocumentEntry, 'id' | 'createdAt' | 'updatedAt'>);
  }
}
