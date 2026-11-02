#!/usr/bin/env node
/**
 * Génère les classeurs .xlsx de `projects` (onglets + en-têtes) hors ligne :
 * aucun appel réseau, aucune authentification. Utile pour reprendre des
 * données à la main ou pour donner un point de départ à importer dans Drive.
 *
 * Sortie dans templates/. Source des en-têtes : scripts/lib/sheet-schemas.mjs,
 * miroir de packages/projects/src/model/schema.ts (vérifié par schema.test.ts).
 *
 * Usage : node scripts/generate-xlsx-templates.mjs  (ou `npm run templates`)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ExcelJS from 'exceljs';
import { PROJECTS_CENTRAL_TITLE, PROJECT_TITLE, PROJECTS_CENTRAL_SHEETS_SPEC, PROJECT_SHEETS_SPEC } from './lib/sheet-schemas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'templates');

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
