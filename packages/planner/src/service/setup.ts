/**
 * Initialisation des données de démonstration — porté depuis l'ancien
 * Setup.gs, à une différence près : les IDs de l'exemple utilisent
 * désormais le format TSK-000001 (voir la note sur `rows` ci-dessous)
 * plutôt que l'ancien T1/T2/T3...
 */

import { PLANNER_TASKS_HEADERS } from '@myassistant/core';
import { getActiveSpreadsheetId, assertIsAdmin } from './config';
import { SHEET_NAME, RESOURCES_SHEET_NAME } from './schema';
import { TAGS_SHEET_NAME } from './tags';
import { clearAllCaches } from './cache';

export interface SetupResult {
  created: boolean;
  alreadyExisted: boolean;
}

export function setupSampleSheet(overwrite: boolean): SetupResult {
  const id = getActiveSpreadsheetId();
  if (!id) throw new Error('No source Google Sheet configured.');
  assertIsAdmin();

  const ss = SpreadsheetApp.openById(id);
  let sheet = ss.getSheetByName(SHEET_NAME);
  const alreadyExisted = !!sheet;

  if (alreadyExisted && !overwrite) {
    return { created: false, alreadyExisted: true };
  }

  if (sheet) {
    sheet.clear();
  } else {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  const headers = PLANNER_TASKS_HEADERS;

  const today = new Date();
  const d = (offsetDays: number): Date => {
    const dt = new Date(today);
    dt.setDate(dt.getDate() + offsetDays);
    return dt;
  };

  // IDs au format {PREFIXE}-{SEQUENCE} (ARCHITECTURE.md §4.4, TSK-000001...) :
  // même masque que celui désormais généré par createTask (voir service/tasks.ts,
  // Ids.next('TSK')), pour qu'un exemple fraîchement créé ne mélange pas deux
  // conventions d'ID différentes.
  // Colonnes : id, task, parent, start, end, progress, dependencies,
  // resource, tags, color, notes, locked.
  const rows: unknown[][] = [
    ['TSK-000001', 'Phase 1 - Preparation', '', d(0), d(5), 63, '', '', '', '', '', false],
    ['TSK-000002', 'Project scoping', 'TSK-000001', d(0), d(2), 100, '', 'Alice', 'scoping', '#4f8cff', '', false],
    ['TSK-000003', 'Requirements document', 'TSK-000001', d(2), d(5), 60, 'TSK-000002', 'Alice', 'docs', '#4f8cff', '', false],
    ['TSK-000004', 'Client sign-off', 'TSK-000001', d(5), d(5), 0, 'TSK-000003', 'Bob', 'sign-off', '#4f8cff', '', false],
    ['TSK-000005', 'Phase 2 - Design', '', d(5), d(9), 0, '', '', '', '', '', false],
    ['TSK-000006', 'UI mockups', 'TSK-000005', d(5), d(9), 0, 'TSK-000004', 'Chloe', 'design', '#f5a623', '', false],
    ['TSK-000007', 'Technical architecture', 'TSK-000005', d(5), d(8), 0, 'TSK-000004', 'David', 'design,architecture', '#f5a623', '', false],
    ['TSK-000008', 'Phase 3 - Build', '', d(9), d(23), 0, '', '', '', '', '', false],
    ['TSK-000009', 'Development', 'TSK-000008', d(9), d(19), 0, '', '', '', '', '', false],
    ['TSK-000010', 'Backend implementation', 'TSK-000009', d(9), d(15), 0, 'TSK-000006,TSK-000007', 'David', 'backend,dev', '#7ed321', '', false],
    ['TSK-000011', 'Frontend implementation', 'TSK-000009', d(9), d(19), 0, 'TSK-000006,TSK-000007', 'David', 'frontend,dev', '#7ed321', '', false],
    ['TSK-000012', 'Testing & QA', 'TSK-000008', d(19), d(23), 0, 'TSK-000009', 'Bob, Chloe', 'qa,testing', '#7ed321', '', false],
    ['TSK-000013', 'Phase 4 - Launch', '', d(23), d(23), 0, '', '', '', '', '', false],
    ['TSK-000014', 'Go live', 'TSK-000013', d(23), d(23), 0, 'TSK-000012', 'Alice', 'launch', '#d0021b', '', false]
  ];

  sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#f1f3f4');
  sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
  sheet.getRange(2, 4, rows.length, 2).setNumberFormat('yyyy-mm-dd');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, headers.length);

  if (!ss.getSheetByName(RESOURCES_SHEET_NAME)) {
    const resourcesSheet = ss.insertSheet(RESOURCES_SHEET_NAME);
    resourcesSheet.getRange(1, 1, 1, 1).setValues([['Name']]).setFontWeight('bold').setBackground('#f1f3f4');
    resourcesSheet.getRange(2, 1, 4, 1).setValues([['Alice'], ['Bob'], ['Chloe'], ['David']]);
    resourcesSheet.setFrozenRows(1);
    resourcesSheet.autoResizeColumns(1, 1);
  }

  // Couleurs des tags de l'exemple ci-dessus — mêmes valeurs que
  // PLANNER_SAMPLE_TAGS dans scripts/lib/sheet-schemas.mjs, à garder
  // synchrones (voir en-tête de ce fichier).
  if (!ss.getSheetByName(TAGS_SHEET_NAME)) {
    const tagsSheet = ss.insertSheet(TAGS_SHEET_NAME);
    const tagRows: unknown[][] = [
      ['scoping', '#4f8cff'],
      ['docs', '#f5a623'],
      ['sign-off', '#7ed321'],
      ['design', '#d0021b'],
      ['architecture', '#9013fe'],
      ['backend', '#50e3c2'],
      ['dev', '#b8860b'],
      ['frontend', '#ff6f91'],
      ['qa', '#4f8cff'],
      ['testing', '#f5a623'],
      ['launch', '#7ed321']
    ];
    tagsSheet.getRange(1, 1, 1, 2).setValues([['Name', 'Color']]).setFontWeight('bold').setBackground('#f1f3f4');
    tagsSheet.getRange(2, 1, tagRows.length, 2).setValues(tagRows);
    tagsSheet.setFrozenRows(1);
    tagsSheet.autoResizeColumns(1, 2);
  }

  clearAllCaches();
  return { created: true, alreadyExisted };
}
