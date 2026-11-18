/**
 * Champs personnalisés d'un projet (model/fields.ts) : tout membre les lit,
 * seuls les admins du projet les créent, modifient, ordonnent ou retirent.
 */

import { canManage } from '../model/access';
import { FieldDef, FieldInput, fieldRow, moveField as moveDef, parseFields, upsertField } from '../model/fields';
import { FIELDS_HEADERS, FIELDS_SHEET } from '../model/schema';
import { openProject } from './workspace';
import { readRows, withLock, writeRows } from './sheets';
import { refreshReadme } from './readme';

const fieldId = (): string => 'F-' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);

export function readFields(ss: GoogleAppsScript.Spreadsheet.Spreadsheet): FieldDef[] {
  return parseFields(readRows(ss, FIELDS_SHEET, FIELDS_HEADERS));
}

export function listFields(code: unknown): FieldDef[] {
  return readFields(openProject(code).ss);
}

function changeFields(code: unknown, change: (fields: FieldDef[]) => FieldDef[]): FieldDef[] {
  const p = openProject(code);
  if (!canManage(p.role)) throw new Error('Réservé aux administrateurs de ce projet.');
  return withLock(p.entry.workbookId, () => {
    const next = change(readFields(p.ss));
    writeRows(p.ss, FIELDS_SHEET, FIELDS_HEADERS, next.map(fieldRow));
    refreshReadme(p.ss, p.entry);
    return next;
  });
}

export function saveField(code: unknown, input: FieldInput): FieldDef[] {
  return changeFields(code, fields => upsertField(fields, input || { name: '' }, fieldId));
}

export function moveField(code: unknown, id: string, delta: number): FieldDef[] {
  return changeFields(code, fields => moveDef(fields, String(id || ''), Number(delta) || 0));
}

/** Retire le champ de la liste ; ses valeurs restent dans la colonne customFields, plus lues. */
export function deleteField(code: unknown, id: string): FieldDef[] {
  return changeFields(code, fields => fields.filter(f => f.id !== id));
}
