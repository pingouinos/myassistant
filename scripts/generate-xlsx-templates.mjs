#!/usr/bin/env node
/**
 * Génère des classeurs .xlsx hors-ligne (onglets + en-têtes, structure
 * identique à `seed-referentiel.mjs`/`packages/backlog/src/service/index.ts`/
 * `packages/planner/src/service/setup.ts`) — aucun appel réseau, aucune
 * authentification OAuth requise. Utile pour démarrer sans passer par
 * scripts/lib/google-auth.mjs, ou pour distribuer des modèles prêts à
 * l'emploi avec le toolkit.
 *
 * Sortie dans templates/ — importer chaque .xlsx dans Drive (glisser-
 * déposer ou "Fichier > Importer"), puis convertir en Google Sheet si
 * besoin (Drive le propose automatiquement à l'ouverture).
 *
 * Source des en-têtes : scripts/lib/sheet-schemas.mjs — à garder synchrone
 * avec packages/core/src/referentiel/types.ts,
 * packages/backlog/src/service/index.ts et packages/planner/src/service/
 * (schema.ts/setup.ts) si le modèle de données change.
 *
 * Usage : node scripts/generate-xlsx-templates.mjs  (ou `npm run templates`)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import {
  REFERENTIEL_TITLE, REFERENTIEL_SHEETS_SPEC, INDEX_TITLE, INDEX_SHEETS_SPEC, SEED_SOFTWARE, PROJECT_STATUS_VALUES,
  BACKLOG_TITLE, ACTIONS_SHEET_NAME, ACTIONS_HEADERS,
  PLANNER_TITLE, PLANNER_SHEET_NAME, PLANNER_RESOURCES_SHEET_NAME,
  PLANNER_TASKS_HEADERS, PLANNER_SAMPLE_TASKS, PLANNER_RESOURCES_HEADERS, PLANNER_SAMPLE_RESOURCES,
  PROJECTS_CENTRAL_TITLE, PROJECT_TITLE, PROJECTS_CENTRAL_SHEETS_SPEC, PROJECT_SHEETS_SPEC
} from './lib/sheet-schemas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'templates');

function buildReferentielWorkbook() {
  const wb = new ExcelJS.Workbook();
  REFERENTIEL_SHEETS_SPEC.forEach(([name, headers]) => {
    const ws = wb.addWorksheet(name);
    ws.addRow(headers);
    if (name === 'SOFTWARE') SEED_SOFTWARE.forEach(row => ws.addRow(row));
    if (name === 'PROJECTS') {
      const statusColumn = headers.indexOf('projectStatus') + 1;
      ws.dataValidations.add(`${ws.getColumn(statusColumn).letter}2:${ws.getColumn(statusColumn).letter}1048576`, {
        type: 'list',
        allowBlank: false,
        formulae: [`"${PROJECT_STATUS_VALUES.join(',')}"`],
        showErrorMessage: true,
        errorTitle: 'Statut de projet invalide',
        error: `Choisir : ${PROJECT_STATUS_VALUES.join(', ')}.`
      });
    }
  });
  return wb;
}

function buildIndexWorkbook() {
  const wb = new ExcelJS.Workbook();
  INDEX_SHEETS_SPEC.forEach(([name, headers]) => {
    wb.addWorksheet(name).addRow(headers);
  });
  return wb;
}

function buildActionsWorkbook() {
  const wb = new ExcelJS.Workbook();
  wb.addWorksheet(ACTIONS_SHEET_NAME).addRow(ACTIONS_HEADERS);
  return wb;
}

/** Décalage en jours depuis aujourd'hui -> vraie Date, même principe que d() dans planner/src/service/setup.ts. */
function fromOffset(today, offsetDays) {
  const d = new Date(today);
  d.setDate(d.getDate() + offsetDays);
  return d;
}

function buildPlannerWorkbook() {
  const wb = new ExcelJS.Workbook();
  const today = new Date();

  const tasksSheet = wb.addWorksheet(PLANNER_SHEET_NAME);
  tasksSheet.addRow(PLANNER_TASKS_HEADERS).font = { bold: true };
  PLANNER_SAMPLE_TASKS.forEach(([id, task, parent, startOffset, endOffset, progress, deps, resource, tags, color, notes, locked]) => {
    tasksSheet.addRow([id, task, parent, fromOffset(today, startOffset), fromOffset(today, endOffset), progress, deps, resource, tags, color, notes, locked]);
  });
  tasksSheet.getColumn(4).numFmt = 'yyyy-mm-dd';
  tasksSheet.getColumn(5).numFmt = 'yyyy-mm-dd';
  tasksSheet.views = [{ state: 'frozen', ySplit: 1 }];
  tasksSheet.columns.forEach(col => { col.width = 16; });

  const resourcesSheet = wb.addWorksheet(PLANNER_RESOURCES_SHEET_NAME);
  resourcesSheet.addRow(PLANNER_RESOURCES_HEADERS).font = { bold: true };
  PLANNER_SAMPLE_RESOURCES.forEach(row => resourcesSheet.addRow(row));
  resourcesSheet.views = [{ state: 'frozen', ySplit: 1 }];
  resourcesSheet.getColumn(1).width = 16;

  return wb;
}

/** Onglets avec leur ligne d'en-têtes, en gras et figée (projects, D-030). */
function buildSheetsWorkbook(spec) {
  const wb = new ExcelJS.Workbook();
  spec.forEach(([name, headers]) => {
    const sheet = wb.addWorksheet(name);
    sheet.addRow(headers).font = { bold: true };
    sheet.views = [{ state: 'frozen', ySplit: 1 }];
  });
  return wb;
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const targets = [
    [REFERENTIEL_TITLE, buildReferentielWorkbook],
    [INDEX_TITLE, buildIndexWorkbook],
    [BACKLOG_TITLE, buildActionsWorkbook],
    [PLANNER_TITLE, buildPlannerWorkbook],
    [PROJECTS_CENTRAL_TITLE, () => buildSheetsWorkbook(PROJECTS_CENTRAL_SHEETS_SPEC)],
    [PROJECT_TITLE, () => buildSheetsWorkbook(PROJECT_SHEETS_SPEC)]
  ];

  for (const [title, build] of targets) {
    const outPath = path.join(OUT_DIR, `${title}.xlsx`);
    await build().xlsx.writeFile(outPath);
    console.log(`Écrit : ${path.relative(ROOT, outPath)}`);
  }
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
