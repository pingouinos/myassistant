/**
 * Versions figées du planning (model/versions.ts) : figer (éditeurs), lister
 * et relire une version (tout membre). La comparaison avec le planning
 * courant se fait dans le Gantt, sur le board déjà chargé.
 */

import { VERSIONS_HEADERS, VERSIONS_SHEET } from '../model/schema';
import { buildTree } from '../model/tree';
import { toNode, toPayload } from '../model/task';
import { VersionDetail, VersionInfo, buildVersionRows, nextVersionId, parseVersions, plannedSnapshot } from '../model/versions';
import { canEdit } from '../model/access';
import { me, openProject } from './workspace';
import { ensureSheet, readHeaders, readRows, withLock } from './sheets';
import { tasksRepo, today } from './tasks';

type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

function readVersions(ss: Spreadsheet): ReturnType<typeof parseVersions> {
  const tz = Session.getScriptTimeZone();
  const rows = readRows(ss, VERSIONS_SHEET, VERSIONS_HEADERS)
    .map(r => r.map(v => (v instanceof Date ? Utilities.formatDate(v, tz, "yyyy-MM-dd'T'HH:mm:ss") : v)));
  return parseVersions(rows);
}

export function listVersions(code: unknown): VersionInfo[] {
  return readVersions(openProject(code).ss).versions;
}

export function getVersion(code: unknown, versionId: string): VersionDetail {
  const { versions, tasksByVersion } = readVersions(openProject(code).ss);
  const version = versions.find(v => v.id === versionId);
  if (!version) throw new Error(`Version ${versionId} introuvable.`);
  return { version, tasks: tasksByVersion[version.id] || [] };
}

export interface FreezeInput {
  name?: string;
  note?: string;
  /** Version parente ; par défaut la dernière figée. */
  parentId?: string;
}

export function freezeVersion(code: unknown, input: FreezeInput): VersionInfo {
  const p = openProject(code);
  if (!canEdit(p.role)) throw new Error('Lecture seule : tu es lecteur de ce projet.');
  return withLock(p.entry.workbookId, () => {
    const tasks = tasksRepo(p.entry.workbookId).findAll().map(toPayload);
    const day = today();
    const snapshot = plannedSnapshot(tasks, buildTree(tasks.map(toNode)), day);
    if (!snapshot.length) throw new Error('Rien à figer : aucune tâche au planning.');
    const { versions } = readVersions(p.ss);
    const id = nextVersionId(versions.map(v => v.id));
    const last = versions[versions.length - 1];
    const now = new Date();
    const tz = Session.getScriptTimeZone();
    const version = {
      id,
      name: String(input && input.name || '').trim() || id + ' — ' + day,
      parentId: input && input.parentId !== undefined ? String(input.parentId) : (last ? last.id : ''),
      frozenAt: Utilities.formatDate(now, tz, "yyyy-MM-dd'T'HH:mm:ss"),
      frozenBy: me(),
      note: String(input && input.note || '').trim()
    };
    const rows = buildVersionRows(version, snapshot);
    const sheet = ensureSheet(p.ss, VERSIONS_SHEET, VERSIONS_HEADERS);
    // Colonnes rangées d'après la ligne 1 (une colonne ajoutée ou déplacée à la main reste en place).
    const actual = readHeaders(p.ss, VERSIONS_SHEET) || VERSIONS_HEADERS;
    const idx = VERSIONS_HEADERS.map(h => actual.indexOf(h));
    const width = actual.length;
    const aligned = rows.map(r => {
      const out: string[] = new Array(width).fill('');
      idx.forEach((i, k) => { if (i >= 0) out[i] = r[k]; });
      return out;
    });
    // Texte brut : sinon Sheets convertit dates et identifiants à sa façon.
    const range = sheet.getRange(sheet.getLastRow() + 1, 1, aligned.length, width);
    range.setNumberFormat('@');
    range.setValues(aligned);
    return Object.assign(version, { taskCount: rows.length });
  });
}
