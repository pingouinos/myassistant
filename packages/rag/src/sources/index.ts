/**
 * Sources Drive individuelles gouvernées.
 *
 * Le raccourci Drive reste un artefact de navigation pratique, mais la
 * source de vérité est la ligne DRIVE_SOURCES dans MyAssistant_Index. Elle
 * associe explicitement une cible Drive à un ou plusieurs projets AVANT
 * toute lecture de son contenu. La classification automatique ne peut donc
 * jamais élargir le périmètre autorisé.
 */

import {
  getConfig,
  DriveIndex,
  ShortcutInfo,
  parseDriveFileId,
  ConfigError,
  ValidationError,
  Referentiel,
  driveSourcesRepo,
  documentsRepo,
  DriveSourceEntry,
  JobRunner,
  Ids,
  EntityLabels
} from '@myassistant/core';
import { DRIVE_SCAN_JOB_NAME } from '../jobs';

export type CuratedSourceKind = 'document' | 'meetingNote';

export interface CuratedSource {
  /** Identifiant canonique du registre ; vide pour un raccourci hérité non affecté. */
  sourceId: string;
  shortcutId: string;
  targetId: string;
  targetName: string;
  targetMimeType: string;
  targetUrl: string;
  addedAt: string;
  kind: CuratedSourceKind;
  projectCodes: string[];
  /** Affectation éditoriale optionnelle — jamais requise, contrairement à projectCodes. */
  labelCodes: string[];
  /** false pour toute source héritée sans affectation explicite. */
  assigned: boolean;
  /** true si le raccourci ne porte plus aucun ID de cible. */
  broken: boolean;
  /** true si le registre existe mais que son raccourci de navigation manque. */
  shortcutMissing: boolean;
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
    throw new ValidationError('MEETING_NOTES_FOLDER_ID must also be one of the scanned Drive folders (Settings → Sources).');
  }
  return folderId;
}

function folderIdForKind_(kind: CuratedSourceKind): string {
  return kind === 'meetingNote' ? meetingNotesFolderId_() : curatedFolderId_();
}

/** Normalisation/validation fail-closed de l'autorisation source → projets. */
export function validateSourceProjectCodes(projectCodes: string[], knownProjectCodes: string[]): string[] {
  if (!Array.isArray(projectCodes)) throw new ValidationError('At least one project must be assigned to the Drive source.');
  const normalized = Array.from(
    new Set(projectCodes.map(code => String(code || '').trim().toUpperCase()).filter(Boolean))
  ).sort();
  if (!normalized.length) throw new ValidationError('At least one project must be assigned to the Drive source.');

  const known = new Set(knownProjectCodes.map(code => code.trim().toUpperCase()));
  const unknown = normalized.filter(code => !known.has(code));
  if (unknown.length) throw new ValidationError(`Unknown project code(s): ${unknown.join(', ')}.`);
  return normalized;
}

function validatedProjectCodes_(projectCodes: string[]): string[] {
  return validateSourceProjectCodes(projectCodes, Referentiel.projects().map(project => project.code));
}

/** Normalisation/validation d'une affectation éditoriale optionnelle (labels) — jamais requise, contrairement aux projets. */
export function validateSourceLabelCodes(codes: string[] | undefined, knownCodes: string[]): string[] {
  if (!codes || !codes.length) return [];
  const normalized = Array.from(new Set(codes.map(code => String(code || '').trim().toUpperCase()).filter(Boolean))).sort();
  const known = new Set(knownCodes.map(code => code.trim().toUpperCase()));
  const unknown = normalized.filter(code => !known.has(code));
  if (unknown.length) throw new ValidationError(`Unknown code(s): ${unknown.join(', ')}.`);
  return normalized;
}

function validatedLabelCodes_(labelCodes: string[] | undefined): string[] {
  return validateSourceLabelCodes(labelCodes, Referentiel.labels().map(label => label.code));
}

function activeBinding_(binding: DriveSourceEntry | undefined): DriveSourceEntry | undefined {
  return binding && binding.status !== 'deleted' ? binding : undefined;
}

function toCuratedSource_(
  shortcut: ShortcutInfo,
  fallbackKind: CuratedSourceKind,
  binding?: DriveSourceEntry
): CuratedSource {
  const active = activeBinding_(binding);
  const targetId = shortcut.targetId || active?.driveId || '';
  return {
    sourceId: active?.id || '',
    shortcutId: shortcut.id,
    targetId,
    targetName: active?.displayName || shortcut.name,
    targetMimeType: shortcut.targetMimeType,
    targetUrl: targetId ? `https://drive.google.com/open?id=${encodeURIComponent(targetId)}` : shortcut.url,
    addedAt: active?.createdAt || shortcut.createdAt,
    kind: (active?.kind as CuratedSourceKind | undefined) || fallbackKind,
    projectCodes: active?.projectCodes || [],
    labelCodes: active?.labelCodes || [],
    assigned: !!active?.projectCodes.length,
    broken: !targetId,
    shortcutMissing: false
  };
}

function registryOnlySource_(binding: DriveSourceEntry): CuratedSource {
  return {
    sourceId: binding.id,
    shortcutId: binding.shortcutId,
    targetId: binding.driveId,
    targetName: binding.displayName || binding.driveId,
    targetMimeType: '',
    targetUrl: `https://drive.google.com/open?id=${encodeURIComponent(binding.driveId)}`,
    addedAt: binding.createdAt,
    kind: binding.kind as CuratedSourceKind,
    projectCodes: binding.projectCodes,
    labelCodes: binding.labelCodes,
    assigned: binding.projectCodes.length > 0,
    broken: false,
    shortcutMissing: true
  };
}

/**
 * Union des raccourcis réels et du registre. Un raccourci historique sans
 * ligne DRIVE_SOURCES reste visible mais `assigned=false` et ne sera jamais
 * lu par le scan automatique.
 */
export function listCuratedSources(knownBindings?: DriveSourceEntry[]): CuratedSource[] {
  const config = getConfig();
  // `knownBindings` évite une seconde lecture intégrale de DRIVE_SOURCES
  // quand l'appelant vient déjà de la faire (buildDocumentSummaries) —
  // SheetRepository n'a aucun cache, chaque findAll est un getValues().
  const allBindings = knownBindings || driveSourcesRepo().findAll(true);
  const bindings = allBindings.filter(source => source.itemType === 'file');
  const bindingByDriveId = new Map(bindings.map(source => [source.driveId, source]));
  const seenBindingIds = new Set<string>();
  const seenTargets = new Set<string>();
  const sources: CuratedSource[] = [];

  const appendShortcuts = (folderId: string, fallbackKind: CuratedSourceKind): void => {
    DriveIndex.listShortcutInfos(folderId).forEach(shortcut => {
      const targetId = shortcut.targetId;
      if (targetId && seenTargets.has(targetId)) return;
      const binding = bindingByDriveId.get(targetId);
      const source = toCuratedSource_(shortcut, fallbackKind, binding);
      if (source.targetId) seenTargets.add(source.targetId);
      if (binding) seenBindingIds.add(binding.id);
      sources.push(source);
    });
  };

  if (config.curatedFolderId) appendShortcuts(config.curatedFolderId, 'document');
  if (config.meetingNotesFolderId && config.meetingNotesFolderId !== config.curatedFolderId) {
    appendShortcuts(config.meetingNotesFolderId, 'meetingNote');
  }

  bindings
    .filter(binding => binding.status !== 'deleted' && !seenBindingIds.has(binding.id))
    .forEach(binding => sources.push(registryOnlySource_(binding)));

  return sources.sort((a, b) => {
    // Unassigned sources first (action required)
    const aUnassigned = !a.assigned ? 0 : 1;
    const bUnassigned = !b.assigned ? 0 : 1;
    if (aUnassigned !== bUnassigned) return aUnassigned - bUnassigned;
    // Then alphabetically by name
    return (a.targetName || a.targetId).localeCompare(b.targetName || b.targetId);
  });
}

/**
 * IDs de cible des raccourcis, sans les résoudre ni ouvrir leurs fichiers.
 * Sert au renderer à exclure les sources héritées non encore affectées.
 */
export function listCuratedShortcutTargetIds(): string[] {
  const config = getConfig();
  const folderIds = Array.from(new Set([config.curatedFolderId, config.meetingNotesFolderId].filter(Boolean)));
  const targets = new Set<string>();
  folderIds.forEach(folderId => {
    DriveIndex.listShortcutInfos(folderId).forEach(shortcut => {
      if (shortcut.targetId) targets.add(shortcut.targetId);
    });
  });
  return Array.from(targets).sort();
}

function upsertBinding_(
  targetId: string,
  shortcutId: string,
  targetName: string,
  kind: CuratedSourceKind,
  projectCodes: string[],
  labelCodes: string[]
): DriveSourceEntry {
  const repo = driveSourcesRepo();
  const patch = {
    driveId: targetId,
    shortcutId,
    itemType: 'file' as const,
    kind,
    displayName: targetName,
    projectCodes,
    labelCodes,
    status: 'active' as const
  };

  // Réserver avant de prendre le verrou : Ids.next() prend lui-même le
  // ScriptLock et celui-ci n'est pas réentrant. Un trou de séquence lors
  // d'une course est acceptable ; un doublon de binding ne l'est pas.
  const initialMatches = repo.findAll(true).filter(source => source.itemType === 'file' && source.driveId === targetId);
  if (initialMatches.length > 1) throw new ValidationError(`Duplicate DRIVE_SOURCES bindings for file ${targetId}.`);
  const reservedId = initialMatches.length ? '' : Ids.next('SRC');
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const matches = repo.findAll(true).filter(source => source.itemType === 'file' && source.driveId === targetId);
    if (matches.length > 1) throw new ValidationError(`Duplicate DRIVE_SOURCES bindings for file ${targetId}.`);
    const existing = matches[0];
    return existing
      ? repo.update(existing.id, patch)
      : repo.insertWithId({ id: reservedId, ...patch });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Projette l'affectation gouvernée (labels) en labels `origin:'manual'`,
 * `validationStatus:'validated'` puis recalcule le tableau dénormalisé
 * DOCUMENTS.labels depuis ENTITY_LABELS — seul point de vérité partagé avec
 * discovery.ts pour "que vaut ce tableau". Un seul appel groupé : une
 * lecture, un lot d'écritures — ne touche jamais les suggestions du
 * classifieur pour le même document.
 */
function updateLegacyDocumentProjection_(targetId: string, projectCodes: string[], labelCodes: string[], kind: CuratedSourceKind): void {
  const repo = documentsRepo();
  const document = repo.findAll(true).find(entry => entry.driveId === targetId);
  if (!document) return;

  const indexSpreadsheetId = getConfig().indexSpreadsheetId;
  const effectiveLabels = EntityLabels.reconcile(indexSpreadsheetId, 'rag', document.id, {
    validated: labelCodes.map(labelCode => ({ labelCode, origin: 'manual' as const })),
    reconcileOrigins: ['manual']
  });

  const patch: { projectCode?: string; labels?: string[]; typeCode?: string } = {
    labels: effectiveLabels
  };
  if (projectCodes.length) patch.projectCode = projectCodes[0];
  // Le type d'une note de réunion est déterministe (voir resolveTypeCode,
  // discovery/index.ts) ; celui d'un document ordinaire dépend du MIME type
  // et ne peut pas être ré-inféré sans re-scanner — laissé inchangé dans ce cas.
  if (kind === 'meetingNote') patch.typeCode = 'NOTE_REUNION';
  repo.update(document.id, patch);
}

function resetDriveCursor_(): void {
  JobRunner.resetCursor(DRIVE_SCAN_JOB_NAME);
}

/**
 * Crée/réutilise un raccourci puis persiste son affectation multi-projet.
 * Le document complet est autorisé pour chacun des projets sélectionnés.
 */
export function addCuratedSource(
  urlOrId: string,
  kind: CuratedSourceKind = 'document',
  projectCodes: string[] = [],
  labelCodes: string[] = []
): CuratedSource {
  const normalizedProjects = validatedProjectCodes_(projectCodes);
  const normalizedLabels = validatedLabelCodes_(labelCodes);
  const folderId = folderIdForKind_(kind);
  const targetId = parseDriveFileId(urlOrId);
  if (!targetId) throw new ValidationError(`Could not parse a Drive file ID from "${urlOrId}".`);

  const existingShortcut = listCuratedSources().find(source => source.targetId === targetId && !!source.shortcutId && !source.shortcutMissing);
  let shortcutId = existingShortcut?.shortcutId || '';
  let targetName = existingShortcut?.targetName || targetId;

  if (!shortcutId) {
    let target: GoogleAppsScript.Drive.File;
    try {
      target = DriveApp.getFileById(targetId);
    } catch (e) {
      throw new ValidationError(`Drive file "${targetId}" not found or inaccessible: ${e instanceof Error ? e.message : String(e)}`);
    }
    targetName = target.getName();
    try {
      shortcutId = DriveIndex.createShortcut(folderId, targetId).getId();
    } catch (e) {
      // Le fichier cible vient d'être résolu avec succès : si la création du
      // raccourci échoue, c'est le DOSSIER configuré qui est en cause — sans
      // cette distinction, l'erreur brute de DriveApp ("Élément introuvable")
      // laisse croire que c'est le fichier collé qui pose problème.
      const settingName = kind === 'meetingNote' ? 'MEETING_NOTES_FOLDER_ID' : 'CURATED_FOLDER_ID';
      throw new ValidationError(
        `The configured folder "${folderId}" (${settingName}) no longer exists or is not accessible — fix it in Settings (or re-run Installation), then retry. Underlying error: ${e instanceof Error ? e.message : String(e)}`
      );
    }
  }

  upsertBinding_(targetId, shortcutId, targetName, kind, normalizedProjects, normalizedLabels);
  updateLegacyDocumentProjection_(targetId, normalizedProjects, normalizedLabels, kind);
  resetDriveCursor_();
  return listCuratedSources().find(source => source.targetId === targetId)!;
}

/** Modifie l'affectation complète (type + projets + labels) sans attendre un nouveau scan ni un changement de hash. */
export function updateCuratedSourceAssignment(
  sourceIdOrShortcutId: string,
  kind: CuratedSourceKind,
  projectCodes: string[],
  labelCodes: string[] = []
): CuratedSource {
  const normalizedKind: CuratedSourceKind = kind === 'meetingNote' ? 'meetingNote' : 'document';
  const normalizedProjects = validatedProjectCodes_(projectCodes);
  const normalizedLabels = validatedLabelCodes_(labelCodes);
  const source = listCuratedSources().find(
    candidate => candidate.sourceId === sourceIdOrShortcutId || candidate.shortcutId === sourceIdOrShortcutId
  );
  if (!source) throw new ValidationError(`Drive source "${sourceIdOrShortcutId}" not found.`);

  // Le raccourci de navigation n'est pas déplacé entre Documents to scan/
  // Meeting notes quand le type change : le scan gouverné lit DRIVE_SOURCES
  // directement (enumerateScanFolderFiles), jamais l'emplacement physique du
  // raccourci — un déplacement resterait cosmétique, pas fonctionnel.
  upsertBinding_(source.targetId, source.shortcutId, source.targetName, normalizedKind, normalizedProjects, normalizedLabels);
  updateLegacyDocumentProjection_(source.targetId, normalizedProjects, normalizedLabels, normalizedKind);
  resetDriveCursor_();
  return listCuratedSources().find(candidate => candidate.targetId === source.targetId)!;
}

/** Retrait réversible : soft-delete du registre puis mise à la corbeille du raccourci. */
export function removeCuratedSource(sourceIdOrShortcutId: string): void {
  const source = listCuratedSources().find(
    candidate => candidate.sourceId === sourceIdOrShortcutId || candidate.shortcutId === sourceIdOrShortcutId
  );
  if (!source) throw new ValidationError(`Drive source "${sourceIdOrShortcutId}" not found.`);

  const repo = driveSourcesRepo();
  let binding = source.sourceId ? repo.findById(source.sourceId) : repo.findAll(true).find(row => row.driveId === source.targetId);
  // Même une source héritée non affectée reçoit un tombstone au retrait :
  // si sa cible existe aussi dans un dossier global, ce chemin ne pourra
  // pas la réintroduire après la disparition du raccourci.
  if (!binding && source.targetId) {
    binding = upsertBinding_(source.targetId, source.shortcutId, source.targetName, source.kind, [], []);
  }
  if (binding && binding.status !== 'deleted') repo.softDelete(binding.id);
  if (source.shortcutId) {
    try {
      DriveIndex.trashFile(source.shortcutId);
    } catch {
      // Le registre est canonique : un raccourci déjà supprimé ne doit pas
      // empêcher la révocation de la source.
    }
  }
  resetDriveCursor_();
}

// ---------------------------------------------------------------------------
// Import CSV (issue #47) — colonnes résolues par nom d'en-tête (insensible
// à la casse, ordre libre), jamais par position. `|` sépare les valeurs
// d'une colonne multi-valeurs (url,kind,projectCodes,labelCodes).
// ---------------------------------------------------------------------------

export interface CsvImportRow {
  url: string;
  kind: CuratedSourceKind;
  projectCodes: string[];
  labelCodes: string[];
}

export interface CsvImportRowResult {
  url: string;
  success: boolean;
  error?: string;
}

const CSV_MULTI_VALUE_SEPARATOR = '|';

function splitCsvLine_(line: string): string[] {
  return line.split(',').map(cell => cell.trim());
}

function splitMultiValue_(cell: string | undefined): string[] {
  return (cell || '').split(CSV_MULTI_VALUE_SEPARATOR).map(v => v.trim()).filter(Boolean);
}

/**
 * Cœur pur, testable hors GAS — découpage volontairement simple (pas de
 * support des champs entre guillemets RFC4180) : aucune des colonnes
 * attendues ne contient jamais de virgule en pratique. La validation de
 * contenu (URL invalide, code projet inconnu...) n'est pas dupliquée ici,
 * elle reste celle d'`addCuratedSource`, capturée par ligne à l'appel.
 */
export function parseCsvRows(csvText: string): CsvImportRow[] {
  const lines = csvText.split(/\r?\n/).map(line => line.trim()).filter(Boolean);
  if (!lines.length) return [];

  const headers = splitCsvLine_(lines[0]).map(h => h.toLowerCase());
  const urlIndex = headers.indexOf('url');
  const projectCodesIndex = headers.indexOf('projectcodes');
  const kindIndex = headers.indexOf('kind');
  const labelCodesIndex = headers.indexOf('labelcodes');

  if (urlIndex === -1) throw new ValidationError('CSV column "url" not found in the header row.');
  if (projectCodesIndex === -1) throw new ValidationError('CSV column "projectCodes" not found in the header row.');

  return lines.slice(1).map(line => {
    const cells = splitCsvLine_(line);
    const kindCell = kindIndex === -1 ? '' : cells[kindIndex];
    return {
      url: cells[urlIndex] || '',
      kind: kindCell === 'meetingNote' ? 'meetingNote' : 'document',
      projectCodes: splitMultiValue_(cells[projectCodesIndex]),
      labelCodes: labelCodesIndex === -1 ? [] : splitMultiValue_(cells[labelCodesIndex])
    };
  });
}

/** Une ligne à la fois via `addCuratedSource` (déjà idempotent) — une erreur reste locale à sa ligne, jamais un échec en cascade sur tout le fichier. */
export function importCuratedSourcesFromCsv(csvText: string): CsvImportRowResult[] {
  return parseCsvRows(csvText).map(row => {
    try {
      addCuratedSource(row.url, row.kind, row.projectCodes, row.labelCodes);
      return { url: row.url, success: true };
    } catch (e) {
      return { url: row.url, success: false, error: e instanceof Error ? e.message : String(e) };
    }
  });
}
