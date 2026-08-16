#!/usr/bin/env node
/**
 * Normalise PROJECTS.projectStatus vers les quatre codes canoniques de
 * l'issue #33. Le runtime est volontairement fail-closed : cette migration
 * doit donc être appliquée avant de déployer la validation stricte.
 *
 * Usage :
 *   node scripts/migrate-project-statuses.mjs
 *   node scripts/migrate-project-statuses.mjs --apply
 *
 * Le dry-run n'écrit rien. `--apply` confirme notamment que les cellules
 * vides correspondent à des projets actuellement en cours et les migre vers
 * `in_progress`. Toute valeur inconnue bloque l'écriture complète afin
 * d'éviter une migration partielle.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';
import { ensureColumnListValidation } from './lib/sheets-bootstrap.mjs';
import { PROJECT_STATUS_VALUES } from './lib/sheet-schemas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

const STATUS_ALIASES = new Map([
  ['', 'in_progress'],
  ['active', 'in_progress'],
  ['in progress', 'in_progress'],
  ['in_progress', 'in_progress'],
  ['ongoing', 'in_progress'],
  ['en cours', 'in_progress'],
  ['inactive', 'paused'],
  ['paused', 'paused'],
  ['pause', 'paused'],
  ['en pause', 'paused'],
  ['done', 'completed'],
  ['deployed', 'completed'],
  ['completed', 'completed'],
  ['complete', 'completed'],
  ['termine', 'completed'],
  ['cancelled', 'cancelled'],
  ['canceled', 'cancelled'],
  ['abandoned', 'cancelled'],
  ['abandonne', 'cancelled']
]);

function loadLocalConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    throw new Error(`Fichier introuvable : ${CONFIG_PATH} — voir scripts/print-properties.mjs pour le format attendu.`);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

/** Retire accents, espaces superflus et différences de casse des anciennes saisies humaines. */
export function canonicalProjectStatus(raw) {
  const normalized = String(raw ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');
  return STATUS_ALIASES.get(normalized) || null;
}

function columnLetter(index) {
  let result = '';
  let current = index;
  while (current > 0) {
    const remainder = (current - 1) % 26;
    result = String.fromCharCode(65 + remainder) + result;
    current = Math.floor((current - 1) / 26);
  }
  return result;
}

async function main() {
  const apply = process.argv.includes('--apply');
  const config = loadLocalConfig();
  if (!config.referentielSpreadsheetId) {
    throw new Error('referentielSpreadsheetId manquant dans plm-toolkit.local.json.');
  }

  const auth = await getAuthorizedClient(SCOPES.SHEETS);
  const sheets = google.sheets({ version: 'v4', auth });
  const spreadsheetId = config.referentielSpreadsheetId;
  const response = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'PROJECTS!A:Z' });
  const rows = response.data.values || [];
  const headers = rows[0] || [];
  const codeIndex = headers.indexOf('code');
  const statusIndex = headers.indexOf('projectStatus');
  if (codeIndex === -1 || statusIndex === -1) {
    throw new Error('Les colonnes PROJECTS.code et PROJECTS.projectStatus sont requises.');
  }

  const changes = [];
  const unknown = [];
  const migratedStatuses = rows.slice(1).map((row, offset) => {
    const rowNumber = offset + 2;
    const code = String(row[codeIndex] ?? '').trim();
    const current = String(row[statusIndex] ?? '').trim();
    if (!code) return current;

    const canonical = canonicalProjectStatus(current);
    if (!canonical) {
      unknown.push({ row: rowNumber, code, value: current });
      return current;
    }
    if (canonical !== current) changes.push({ row: rowNumber, code, from: current || '(vide)', to: canonical });
    return canonical;
  });

  console.log(apply ? 'APPLICATION' : 'DRY-RUN (aucune écriture — relancer avec --apply pour appliquer)');
  changes.forEach(change => console.log(`L${change.row} ${change.code}: ${change.from} -> ${change.to}`));
  if (changes.length === 0) console.log('Aucune valeur à modifier.');

  if (unknown.length > 0) {
    console.error('\nValeurs inconnues — corriger explicitement avant toute application :');
    unknown.forEach(entry => console.error(`L${entry.row} ${entry.code}: "${entry.value}"`));
    process.exitCode = 1;
    return;
  }
  if (!apply) return;

  const backupPath = path.join(ROOT, `.project-status-backup-${Date.now()}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({ spreadsheetId, sheet: 'PROJECTS', rows }, null, 2));

  if (changes.length > 0) {
    const column = columnLetter(statusIndex + 1);
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `PROJECTS!${column}2:${column}${rows.length}`,
      valueInputOption: 'RAW',
      requestBody: { values: migratedStatuses.map(status => [status]) }
    });
  }

  await ensureColumnListValidation(sheets, {
    spreadsheetId,
    sheetName: 'PROJECTS',
    columnIndex: statusIndex,
    allowedValues: PROJECT_STATUS_VALUES
  });

  console.log(`\nOK — ${changes.length} statut(s) migré(s), liste fermée appliquée à la colonne. Sauvegarde : ${backupPath}`);
  console.log('Déployer ensuite les nouveaux bundles : leur version de cache référentiel a été incrémentée.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error);
    process.exit(1);
  });
}
