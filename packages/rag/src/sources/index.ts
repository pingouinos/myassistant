/**
 * Gestion des raccourcis Drive "sources curées" (ARCHITECTURE.md §5.1 —
 * "un raccourci dans le dossier de notes", généralisé ici à toute source
 * curée) — CRUD pour le widget "Sources" des réglages de rag. Ce module ne
 * gère que les raccourcis eux-mêmes ; l'extraction/classification/upsert
 * dans DOCUMENTS reste géré par discovery/index.ts au scan suivant.
 */

import { getConfig, DriveIndex, parseDriveFileId, ConfigError, ValidationError } from '@myassistant/core';

export interface CuratedSource {
  shortcutId: string;
  targetId: string;
  targetName: string;
  targetMimeType: string;
  targetUrl: string;
  addedAt: string;
  /** true si la cible du raccourci a disparu ou est devenue inaccessible. */
  broken: boolean;
}

function curatedFolderId_(): string {
  const folderId = getConfig().curatedFolderId;
  if (!folderId) throw new ConfigError('CURATED_FOLDER_ID is not configured — set it in Settings first.');
  return folderId;
}

function toCuratedSource_(shortcut: GoogleAppsScript.Drive.File): CuratedSource {
  const target = DriveIndex.resolveShortcut(shortcut);
  return {
    shortcutId: shortcut.getId(),
    targetId: target ? target.getId() : (shortcut.getTargetId() || ''),
    targetName: target ? target.getName() : shortcut.getName(),
    targetMimeType: target ? target.getMimeType() : '',
    targetUrl: target ? target.getUrl() : shortcut.getUrl(),
    addedAt: shortcut.getDateCreated().toISOString(),
    broken: !target
  };
}

/** Tous les raccourcis du dossier des sources curées, cible résolue. `[]` si aucun dossier configuré (jamais d'erreur pour une simple lecture). */
export function listCuratedSources(): CuratedSource[] {
  const config = getConfig();
  if (!config.curatedFolderId) return [];
  return DriveIndex.listShortcuts(config.curatedFolderId).map(toCuratedSource_);
}

/** Crée un raccourci vers `urlOrId` dans le dossier des sources curées — idempotent (retourne l'entrée existante si déjà curée). */
export function addCuratedSource(urlOrId: string): CuratedSource {
  const folderId = curatedFolderId_();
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
  return toCuratedSource_(shortcut);
}

/** Retire une source curée (corbeille Drive, réversible — jamais de suppression physique). */
export function removeCuratedSource(shortcutId: string): void {
  const folderId = curatedFolderId_();
  const stillThere = DriveIndex.listShortcuts(folderId).some(s => s.getId() === shortcutId);
  if (!stillThere) throw new ValidationError(`"${shortcutId}" is not a curated shortcut in the configured folder.`);
  DriveIndex.trashFile(shortcutId);
}
