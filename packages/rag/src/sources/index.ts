/**
 * Gestion des raccourcis Drive "sources curées" (ARCHITECTURE.md §5.1 —
 * "un raccourci dans le dossier de notes", généralisé ici à toute source
 * curée) — CRUD pour le panneau "Sources individuelles" de l'onglet
 * Documents de rag. Ce module ne gère que les raccourcis eux-mêmes ;
 * l'extraction/classification/upsert dans DOCUMENTS reste géré par
 * discovery/index.ts au scan suivant.
 *
 * Deux destinations possibles, un `kind` par source (jamais par dossier
 * entier) :
 * - `document`  : raccourci dans `curatedFolderId` — n'importe quel fichier
 *   Drive que le scan par dossier ne peut pas voir (dossier auquel
 *   l'utilisateur n'a pas accès, mais dont il peut voir le fichier lui-même
 *   — un raccourci ne nécessite qu'un accès lecture sur la cible, jamais
 *   sur son dossier parent : c'est une limite de l'UI Drive elle-même,
 *   "Ajouter un raccourci", pas de l'API).
 * - `meetingNote` : raccourci dans `meetingNotesFolderId` — même parade,
 *   pour une note prise par un tiers dans son propre Drive (cas déjà décrit
 *   par ARCHITECTURE.md §5.1). `meetingNotesFolderId` doit déjà être l'un
 *   des `scanFolderIds` (c'est aussi un dossier de notes "en direct", pas
 *   seulement un conteneur de raccourcis) — vérifié ici pour ne jamais
 *   laisser un raccourci fraîchement créé dormir dans un dossier jamais
 *   balayé.
 */

import { getConfig, DriveIndex, parseDriveFileId, ConfigError, ValidationError } from '@myassistant/core';

export type CuratedSourceKind = 'document' | 'meetingNote';

export interface CuratedSource {
  shortcutId: string;
  targetId: string;
  targetName: string;
  targetMimeType: string;
  targetUrl: string;
  addedAt: string;
  kind: CuratedSourceKind;
  /** true si la cible du raccourci a disparu ou est devenue inaccessible. */
  broken: boolean;
}

function curatedFolderId_(): string {
  const folderId = getConfig().curatedFolderId;
  if (!folderId) throw new ConfigError('CURATED_FOLDER_ID is not configured — set it in Settings first.');
  return folderId;
}

function meetingNotesFolderId_(): string {
  const config = getConfig();
  const folderId = config.meetingNotesFolderId;
  if (!folderId) throw new ConfigError('MEETING_NOTES_FOLDER_ID is not configured — set it in Settings first.');
  if (config.scanFolderIds.indexOf(folderId) === -1) {
    throw new ValidationError('MEETING_NOTES_FOLDER_ID must also be one of the scanned Drive folders (Settings → Sources), otherwise curated meeting notes are never picked up by the scan.');
  }
  return folderId;
}

function folderIdForKind_(kind: CuratedSourceKind): string {
  return kind === 'meetingNote' ? meetingNotesFolderId_() : curatedFolderId_();
}

function toCuratedSource_(shortcut: GoogleAppsScript.Drive.File, kind: CuratedSourceKind): CuratedSource {
  const target = DriveIndex.resolveShortcut(shortcut);
  return {
    shortcutId: shortcut.getId(),
    targetId: target ? target.getId() : (shortcut.getTargetId() || ''),
    targetName: target ? target.getName() : shortcut.getName(),
    targetMimeType: target ? target.getMimeType() : '',
    targetUrl: target ? target.getUrl() : shortcut.getUrl(),
    addedAt: shortcut.getDateCreated().toISOString(),
    kind,
    broken: !target
  };
}

/** Tous les raccourcis des deux dossiers de sources curées, cible résolue. `[]` si aucun dossier configuré (jamais d'erreur pour une simple lecture). */
export function listCuratedSources(): CuratedSource[] {
  const config = getConfig();
  const sources: CuratedSource[] = [];
  if (config.curatedFolderId) {
    sources.push(...DriveIndex.listShortcuts(config.curatedFolderId).map(s => toCuratedSource_(s, 'document')));
  }
  // Si les deux clés pointent vers le même dossier (configuration héritée),
  // ne pas lister ses raccourcis deux fois.
  if (config.meetingNotesFolderId && config.meetingNotesFolderId !== config.curatedFolderId) {
    sources.push(...DriveIndex.listShortcuts(config.meetingNotesFolderId).map(s => toCuratedSource_(s, 'meetingNote')));
  }
  return sources;
}

/** Crée un raccourci vers `urlOrId` dans le dossier correspondant à `kind` — idempotent (retourne l'entrée existante si déjà curée, quel que soit son kind d'origine). */
export function addCuratedSource(urlOrId: string, kind: CuratedSourceKind = 'document'): CuratedSource {
  const folderId = folderIdForKind_(kind);
  const targetId = parseDriveFileId(urlOrId);
  if (!targetId) throw new ValidationError(`Could not parse a Drive file ID from "${urlOrId}".`);

  const existing = listCuratedSources().find(s => s.targetId === targetId);
  if (existing) return existing;

  // Échoue vite si l'ID ne correspond à rien/n'est pas accessible, plutôt
  // que de créer un raccourci cassé dès sa création.
  try {
    DriveApp.getFileById(targetId);
  } catch (e) {
    throw new ValidationError(`Drive file "${targetId}" not found or inaccessible: ${e instanceof Error ? e.message : String(e)}`);
  }

  const shortcut = DriveIndex.createShortcut(folderId, targetId);
  return toCuratedSource_(shortcut, kind);
}

/** Retire une source curée (corbeille Drive, réversible — jamais de suppression physique). */
export function removeCuratedSource(shortcutId: string): void {
  const source = listCuratedSources().find(s => s.shortcutId === shortcutId);
  if (!source) throw new ValidationError(`"${shortcutId}" is not a curated shortcut in either configured folder.`);
  DriveIndex.trashFile(shortcutId);
}
