#!/usr/bin/env node
/**
 * Backfill des autorisations projet des fils Gmail vers ENTITY_LABELS_RAG
 * (issue #81, ARCHITECTURE.md §5.2.4).
 *
 * Les nouveaux scans résolvent tous les labels Gmail projet et écrivent une
 * association validée `source_authorization` par projet. Les lignes THREADS
 * historiques ne portent qu'un `projectCode` singulier : cette migration le
 * transforme une fois en association gouvernée, sans prétendre retrouver les
 * éventuels projets secondaires. Le prochain scan Gmail enrichit ensuite
 * l'ensemble depuis les vrais labelIds.
 *
 * Idempotent et additif : aucune ligne THREADS n'est modifiée. Une association
 * absente est ajoutée uniquement pour un fil sans historique d’autorisation.
 * Une autorisation retirée reste retirée. Un code absent de PROJECTS est
 * signalé et ignoré (fail closed).
 *
 * Usage :
 *   node scripts/migrate-thread-project-labels.mjs
 *   node scripts/migrate-thread-project-labels.mjs --apply
 */

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';
import { ENTITY_LABELS_PARTITIONS } from './lib/sheet-schemas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');
const TARGET_SHEET = 'ENTITY_LABELS_RAG';
const TARGET_HEADERS = ENTITY_LABELS_PARTITIONS.find(([name]) => name === TARGET_SHEET)[1];

function loadLocalConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error(`Fichier introuvable : ${CONFIG_PATH} — voir scripts/print-properties.mjs pour le format attendu.`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

/** Même identité que Ids.labelId(entityId, labelCode, 'project') côté GAS. */
export function projectLabelId(entityId, projectCode) {
  return `LBL-${createHash('md5').update(`${entityId}|project|${projectCode}`, 'utf8').digest('hex').slice(0, 12)}`;
}

function canonicalRow(thread, projectCode, now, existing = {}) {
  return {
    ...existing,
    id: projectLabelId(thread.id, projectCode),
    entityId: thread.id,
    labelCode: projectCode,
    origin: 'source_authorization',
    disposition: 'include',
    propagation: 'to_chunks',
    ruleIds: '',
    confidence: '',
    validationStatus: 'validated',
    evidenceRevisionIds: '',
    validatedBy: '',
    validatedAt: existing.validatedAt || now,
    createdAt: existing.createdAt || thread.createdAt || now,
    updatedAt: now,
    status: 'active'
  };
}

/** Cœur pur, exporté pour les tests. */
export function planThreadProjectLabels(threads, knownProjectCodes, existingRows, now) {
  const known = new Set(knownProjectCodes);
  // Même une ligne supprimée prouve que le fil a déjà été migré/scanné.
  const governedThreadIds = new Set(existingRows
    .filter(row => row.origin === 'source_authorization')
    .map(row => row.entityId));
  const toInsert = [];
  const unknown = [];
  let unassigned = 0;

  threads
    .filter(thread => String(thread.status || 'active') === 'active')
    .forEach(thread => {
      if (!thread.id || governedThreadIds.has(thread.id)) return;
      const projectCode = String(thread.projectCode || '').trim();
      if (!projectCode) {
        unassigned++;
        return;
      }
      if (!known.has(projectCode)) {
        unknown.push({ threadId: thread.id, projectCode });
        return;
      }

      toInsert.push(canonicalRow(thread, projectCode, now));
      governedThreadIds.add(thread.id);
    });

  return { toInsert, unknown, unassigned };
}

function rowsAsObjects(values) {
  const headers = values[0] || [];
  return {
    headers,
    rows: values.slice(1).map((row, index) => Object.fromEntries(headers.map((header, column) => [header, row[column] ?? ''])))
      .map((row, index) => ({ ...row, rowNumber: index + 2 }))
  };
}

function objectAsRow(row, headers) {
  return headers.map(header => row[header] ?? '');
}

async function readSheet(sheets, spreadsheetId, sheetName) {
  const response = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${sheetName}!A:ZZ` });
  return rowsAsObjects(response.data.values || []);
}

async function sheetTitles(sheets, spreadsheetId) {
  const response = await sheets.spreadsheets.get({ spreadsheetId });
  return new Set(response.data.sheets.map(sheet => sheet.properties.title));
}

async function ensureTargetSheet(sheets, spreadsheetId, present, apply) {
  if (present.has(TARGET_SHEET)) return;
  console.log(`[${TARGET_SHEET}] Onglet absent — il sera créé avec le schéma canonique.`);
  if (!apply) return;
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title: TARGET_SHEET } } }] }
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${TARGET_SHEET}!A1`,
    valueInputOption: 'RAW',
    requestBody: { values: [TARGET_HEADERS] }
  });
}

async function main() {
  const apply = process.argv.includes('--apply');
  const config = loadLocalConfig();
  if (!config.referentielSpreadsheetId || !config.indexSpreadsheetId) {
    console.error('referentielSpreadsheetId et indexSpreadsheetId sont obligatoires dans plm-toolkit.local.json.');
    process.exit(1);
  }

  const auth = await getAuthorizedClient(SCOPES.SHEETS);
  const sheets = google.sheets({ version: 'v4', auth });
  const present = await sheetTitles(sheets, config.indexSpreadsheetId);

  console.log(`\n${apply ? 'APPLICATION' : 'DRY-RUN (aucune écriture — relancer avec --apply pour appliquer)'}\n`);
  await ensureTargetSheet(sheets, config.indexSpreadsheetId, present, apply);

  const projects = await readSheet(sheets, config.referentielSpreadsheetId, 'PROJECTS');
  const threads = await readSheet(sheets, config.indexSpreadsheetId, 'THREADS');
  const labels = present.has(TARGET_SHEET)
    ? await readSheet(sheets, config.indexSpreadsheetId, TARGET_SHEET)
    : { headers: TARGET_HEADERS, rows: [] };

  if (!projects.headers.includes('code') || !threads.headers.includes('id') || !threads.headers.includes('projectCode')) {
    throw new Error('Schéma inattendu : PROJECTS.code et THREADS.id/projectCode sont requis.');
  }
  if (labels.headers.length && TARGET_HEADERS.some(header => !labels.headers.includes(header))) {
    throw new Error(`${TARGET_SHEET} ne respecte pas le schéma attendu : ${labels.headers.join(', ')}`);
  }

  const plan = planThreadProjectLabels(
    threads.rows,
    projects.rows.map(project => String(project.code || '').trim()).filter(Boolean),
    labels.rows,
    new Date().toISOString()
  );
  const outputHeaders = labels.headers.length ? labels.headers : TARGET_HEADERS;

  console.log(`[THREADS] ${threads.rows.length} ligne(s) lue(s).`);
  console.log(`[${TARGET_SHEET}] ${plan.toInsert.length} association(s) à ajouter.`);
  if (plan.unassigned) console.log(`[THREADS] ${plan.unassigned} fil(s) sans projection projectCode — ignoré(s).`);
  plan.unknown.forEach(({ threadId, projectCode }) => console.warn(`[THREADS] ${threadId} : projet inconnu ${projectCode} — ignoré (fail closed).`));

  if (!apply) {
    console.log('\nDry-run terminé, aucune écriture effectuée.');
    return;
  }

  if (plan.toInsert.length) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: config.indexSpreadsheetId,
      range: `${TARGET_SHEET}!A1`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: plan.toInsert.map(row => objectAsRow(row, outputHeaders)) }
    });
  }

  console.log('\nOK — les projections historiques connues sont matérialisées comme autorisations projet validées.');
  console.log('Relancer ensuite le scan Gmail pour retrouver les éventuelles associations multi-projets réelles.');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error);
    process.exit(1);
  });
}
