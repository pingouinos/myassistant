/**
 * Applique les évolutions du modèle aux classeurs projet (model/upgrades.ts).
 * La version est rangée dans un onglet caché `_Meta` (clé, valeur).
 */

import { SCHEMA_VERSION, WorkbookOps, missingColumns, pendingUpgrades } from '../model/upgrades';
import { ensureSheet, readHeaders, readRows, writeRows } from './sheets';
import { refreshReadme } from './readme';

type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

const META_SHEET = '_Meta';
const META_HEADERS = ['Key', 'Value'];
const VERSION_KEY = 'schemaVersion';

function opsFor(ss: Spreadsheet): WorkbookOps {
  return {
    headers: sheet => readHeaders(ss, sheet),
    ensureColumns: (sheet, headers) => { ensureSheet(ss, sheet, headers); },
    renameColumn: (sheet, from, to) => {
      const have = readHeaders(ss, sheet);
      if (!have || have.indexOf(to) >= 0) return;
      const i = have.indexOf(from);
      if (i >= 0) (ss.getSheetByName(sheet) as GoogleAppsScript.Spreadsheet.Sheet).getRange(1, i + 1).setValues([[to]]);
    }
  };
}

export function readSchemaVersion(ss: Spreadsheet): number {
  const row = readRows(ss, META_SHEET, META_HEADERS).find(r => String(r[0]) === VERSION_KEY);
  return row ? Number(row[1]) || 0 : 0;
}

function writeSchemaVersion(ss: Spreadsheet, version: number): void {
  const rows = readRows(ss, META_SHEET, META_HEADERS).filter(r => String(r[0]) !== VERSION_KEY);
  const existed = !!ss.getSheetByName(META_SHEET);
  writeRows(ss, META_SHEET, META_HEADERS, rows.concat([[VERSION_KEY, version]]));
  if (!existed) (ss.getSheetByName(META_SHEET) as GoogleAppsScript.Spreadsheet.Sheet).hideSheet();
}

/**
 * Met le classeur au modèle courant ; renvoie les étapes appliquées. À appeler
 * avec le droit d'écrire. L'onglet README, qui décrit le modèle, est réécrit
 * à chaque mise à niveau (`project` : code et nom du registre, si connus).
 */
export function upgradeWorkbook(ss: Spreadsheet, project?: { code: string; name: string }): string[] {
  const current = readSchemaVersion(ss);
  const steps = pendingUpgrades(current);
  if (!steps.length) return [];
  const ops = opsFor(ss);
  steps.forEach(step => step.apply(ops));
  writeSchemaVersion(ss, SCHEMA_VERSION);
  refreshReadme(ss, project);
  return steps.map(s => `v${s.version} : ${s.summary}`);
}

export interface WorkbookCheck {
  version: number;
  upToDate: boolean;
  missing: Record<string, string[]>;
}

export function checkWorkbook(ss: Spreadsheet): WorkbookCheck {
  const version = readSchemaVersion(ss);
  const missing = missingColumns(opsFor(ss));
  return { version, upToDate: version >= SCHEMA_VERSION && !Object.keys(missing).length, missing };
}

export { SCHEMA_VERSION };
