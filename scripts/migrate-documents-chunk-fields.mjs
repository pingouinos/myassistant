#!/usr/bin/env node
/**
 * Ajoute les colonnes `extractorVersion`/`chunkerVersion`/`contentFormatVersion`
 * à l'onglet DOCUMENTS (classeur `indexSpreadsheetId`) — voir
 * packages/core/src/referentiel/types.ts (DOCUMENTS_SCHEMA) et
 * ARCHITECTURE.md §4.3.9 (modèle CHUNKS/CHUNK_REVISIONS).
 *
 * Purement additif : les colonnes manquantes sont ajoutées à la fin de la
 * ligne d'en-tête, aucune colonne existante n'est déplacée, aucune ligne de
 * données n'est réécrite. Les nouvelles cellules restent vides à dessein sur
 * les lignes déjà existantes : une valeur vide ne correspond jamais à
 * EXTRACTOR_VERSION/CHUNKER_VERSION (voir rag/extractors, rag/chunker), ce
 * qui force chaque document déjà scanné à être reconstruit une fois sous le
 * nouveau modèle CHUNKS à son prochain passage dans le job de scan Drive —
 * pas de backfill séparé à écrire.
 *
 * `SheetRepository.getColumnMap` lève une `SchemaError` si une colonne
 * déclarée dans DOCUMENTS_SCHEMA est absente de la feuille réelle — cette
 * migration DOIT tourner avec --apply AVANT de déployer un `rag.gs` construit
 * avec le nouveau schéma, sous peine de casser tout accès à DOCUMENTS en direct.
 *
 * Usage :
 *   node scripts/migrate-documents-chunk-fields.mjs            # dry-run, aucune écriture
 *   node scripts/migrate-documents-chunk-fields.mjs --apply     # applique réellement
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

// Ordre voulu en fin de ligne — voir INDEX_SHEETS_SPEC dans lib/sheet-schemas.mjs.
const NEW_COLUMNS = ['extractorVersion', 'chunkerVersion', 'contentFormatVersion'];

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

async function main() {
  const apply = process.argv.includes('--apply');
  const config = loadLocalConfig();
  if (!config.indexSpreadsheetId) {
    console.error('indexSpreadsheetId manquant dans plm-toolkit.local.json.');
    process.exit(1);
  }

  const auth = await getAuthorizedClient(SCOPES.SHEETS);
  const sheets = google.sheets({ version: 'v4', auth });
  const spreadsheetId = config.indexSpreadsheetId;

  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'DOCUMENTS!A1:Z1' });
  const headers = (res.data.values || [])[0] || [];
  if (headers.length === 0) {
    console.log('Onglet DOCUMENTS vide ou introuvable — rien à migrer.');
    return;
  }

  const missing = NEW_COLUMNS.filter(c => !headers.includes(c));
  if (missing.length === 0) {
    console.log('Colonnes déjà présentes — rien à migrer.');
    return;
  }

  const newHeaders = [...headers, ...missing];

  console.log(`\n${apply ? 'APPLICATION' : 'DRY-RUN (aucune écriture — relancer avec --apply pour appliquer)'}`);
  console.log(`En-tête actuel (${headers.length} colonne(s)) : ${headers.join(', ')}`);
  console.log(`Colonnes à ajouter : ${missing.join(', ')}`);

  if (!apply) {
    console.log('\nDry-run terminé, aucune écriture effectuée.');
    return;
  }

  const backupPath = path.join(ROOT, `.documents-header-backup-${Date.now()}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({ spreadsheetId, sheet: 'DOCUMENTS', headers }, null, 2));
  console.log(`\nSauvegarde de l'en-tête écrite avant modification : ${backupPath}`);

  const lastCol = columnLetter(newHeaders.length);
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `DOCUMENTS!A1:${lastCol}1`,
    valueInputOption: 'RAW',
    requestBody: { values: [newHeaders] }
  });

  console.log(`\nOK — DOCUMENTS migré (${missing.length} colonne(s) ajoutée(s)).`);
  console.log('Chaque document déjà scanné sera reconstruit une fois sous le modèle CHUNKS à son prochain passage dans le job de scan Drive (colonnes de version vides = reconstruction forcée).');
  console.log('Vous pouvez maintenant redéployer packages/rag/dist/rag.gs construit avec le nouveau schéma DOCUMENTS — les onglets CHUNKS/CHUNK_REVISIONS se créent eux-mêmes au premier accès.');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
