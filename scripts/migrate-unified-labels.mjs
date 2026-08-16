#!/usr/bin/env node
/**
 * Migration structurelle pour le modèle de labels unifié (remplace
 * THEMES/SUBTHEMES) — voir packages/core/src/referentiel/types.ts
 * (`Label`, `DocumentEntry.labels`, `ThreadEntry.labels`,
 * `DriveSourceEntry.labelCodes`) et packages/core/src/labels/index.ts.
 *
 * Deux classeurs, quatre changements, tous additifs :
 *  - `MyAssistant_Reference` (referentielSpreadsheetId) : crée l'onglet
 *    `LABELS` (code, label, gmailLabelId) s'il n'existe pas encore, ou
 *    ajoute `gmailLabelId` s'il existe déjà sans (relance de cette
 *    migration après une première passe plus ancienne). `gmailLabelId`
 *    permet à l'import Gmail de renommer une ligne déjà importée au lieu
 *    d'en créer une seconde — sans cette colonne, chaque renommage de
 *    label dans Gmail duplique l'entrée au prochain import.
 *    `THEMES`/`SUBTHEMES` ne sont jamais supprimés — onglets morts
 *    inoffensifs si présents.
 *  - `MyAssistant_Index` (indexSpreadsheetId) : ajoute la colonne
 *    `labelCodes` à DRIVE_SOURCES et `labels` à DOCUMENTS/THREADS si
 *    absentes. Aucune colonne existante déplacée, aucune ligne de données
 *    réécrite — les anciennes colonnes `themeCodes`/`subThemeCodes`/
 *    `themes`/`subThemes`, si présentes, restent en place, orphelines. Les
 *    documents/threads déjà scannés repartent à vide sur `labels` jusqu'au
 *    prochain scan/édition (décision produit assumée, pas un oubli).
 *
 * `SheetRepository.getColumnMap` lève une `SchemaError` si une colonne
 * déclarée dans un `*_SCHEMA` est absente de la feuille réelle — cette
 * migration DOIT tourner avec --apply AVANT de déployer un `rag.gs`
 * construit avec le nouveau schéma.
 *
 * Usage :
 *   node scripts/migrate-unified-labels.mjs            # dry-run, aucune écriture
 *   node scripts/migrate-unified-labels.mjs --apply     # applique réellement
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

const COLUMN_ADDITIONS = [
  { sheet: 'DRIVE_SOURCES', columns: ['labelCodes'] },
  { sheet: 'DOCUMENTS', columns: ['labels'] },
  { sheet: 'THREADS', columns: ['labels'] }
];

function loadLocalConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error(`Fichier introuvable : ${CONFIG_PATH} — voir scripts/print-properties.mjs pour le format attendu.`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

function columnLetter(count) {
  let letter = '';
  let n = count;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

async function addMissingColumns(sheets, spreadsheetId, sheetName, wantedColumns, apply, backups) {
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${sheetName}!A1:Z1` });
  const headers = (res.data.values || [])[0] || [];
  if (headers.length === 0) {
    console.log(`[${sheetName}] Onglet vide ou introuvable — rien à migrer.`);
    return;
  }

  const missing = wantedColumns.filter(c => !headers.includes(c));
  if (missing.length === 0) {
    console.log(`[${sheetName}] Colonnes déjà présentes — rien à migrer.`);
    return;
  }

  const newHeaders = [...headers, ...missing];
  console.log(`[${sheetName}] En-tête actuel (${headers.length} colonne(s)) : ${headers.join(', ')}`);
  console.log(`[${sheetName}] Colonnes à ajouter : ${missing.join(', ')}`);

  if (!apply) return;

  backups.push({ spreadsheetId, sheet: sheetName, headers });
  const lastCol = columnLetter(newHeaders.length);
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `${sheetName}!A1:${lastCol}1`,
    valueInputOption: 'RAW',
    requestBody: { values: [newHeaders] }
  });
  console.log(`[${sheetName}] OK — ${missing.length} colonne(s) ajoutée(s).`);
}

async function ensureLabelsSheet(sheets, spreadsheetId, apply) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  if (meta.data.sheets.some(s => s.properties.title === 'LABELS')) {
    console.log('[LABELS] Onglet déjà présent — rien à migrer.');
    return;
  }
  console.log('[LABELS] Onglet absent — sera créé avec les en-têtes code, label, gmailLabelId.');
  if (!apply) return;

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: [{ addSheet: { properties: { title: 'LABELS' } } }] }
  });
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: 'LABELS!A1:C1',
    valueInputOption: 'RAW',
    requestBody: { values: [['code', 'label', 'gmailLabelId']] }
  });
  console.log('[LABELS] OK — onglet créé.');
}

async function main() {
  const apply = process.argv.includes('--apply');
  const config = loadLocalConfig();
  if (!config.referentielSpreadsheetId) {
    console.error('referentielSpreadsheetId manquant dans plm-toolkit.local.json.');
    process.exit(1);
  }
  if (!config.indexSpreadsheetId) {
    console.error('indexSpreadsheetId manquant dans plm-toolkit.local.json.');
    process.exit(1);
  }

  const auth = await getAuthorizedClient(SCOPES.SHEETS);
  const sheets = google.sheets({ version: 'v4', auth });

  console.log(`\n${apply ? 'APPLICATION' : 'DRY-RUN (aucune écriture — relancer avec --apply pour appliquer)'}\n`);

  const backups = [];
  await ensureLabelsSheet(sheets, config.referentielSpreadsheetId, apply);
  // Onglet déjà existant depuis une passe plus ancienne de cette migration : ajoute gmailLabelId s'il manque encore.
  await addMissingColumns(sheets, config.referentielSpreadsheetId, 'LABELS', ['gmailLabelId'], apply, backups);

  for (const { sheet, columns } of COLUMN_ADDITIONS) {
    await addMissingColumns(sheets, config.indexSpreadsheetId, sheet, columns, apply, backups);
  }

  if (!apply) {
    console.log('\nDry-run terminé, aucune écriture effectuée.');
    return;
  }

  if (backups.length) {
    const backupPath = path.join(ROOT, `.unified-labels-header-backup-${Date.now()}.json`);
    fs.writeFileSync(backupPath, JSON.stringify(backups, null, 2));
    console.log(`\nSauvegarde des en-têtes écrite avant modification : ${backupPath}`);
  }

  console.log('\nOK — migration terminée. Vous pouvez maintenant redéployer packages/rag/dist/rag.gs.');
  console.log('ENTITY_LABELS_RAG se crée lui-même au premier accès (self-heal) — aucune migration séparée nécessaire pour cet onglet.');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
