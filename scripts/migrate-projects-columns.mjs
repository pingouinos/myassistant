#!/usr/bin/env node
/**
 * Ajoute les colonnes `spreadsheetId`/`parentCode`/`milestonesSpreadsheetId`
 * à l'onglet PROJECTS (classeur `referentielSpreadsheetId`) — voir
 * packages/core/src/referentiel/types.ts (PROJECTS_SCHEMA) et issue #9/#22.
 *
 * Purement additif : les colonnes manquantes sont ajoutées à la fin de la
 * ligne d'en-tête, aucune colonne existante n'est déplacée, aucune ligne de
 * données n'est réécrite (les nouvelles cellules restent vides — un projet
 * garde son comportement actuel tant qu'elles ne sont pas renseignées).
 *
 * `SheetRepository.getColumnMap` lève une `SchemaError` si une colonne
 * déclarée dans PROJECTS_SCHEMA est absente de la feuille réelle — cette
 * migration DOIT tourner avec --apply AVANT de déployer un `.gs` construit
 * avec le nouveau schéma, sous peine de casser tout accès à PROJECTS dans
 * les trois modules en direct.
 *
 * Usage :
 *   node scripts/migrate-projects-columns.mjs            # dry-run, aucune écriture
 *   node scripts/migrate-projects-columns.mjs --apply     # applique réellement
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

// Ordre voulu en fin de ligne — voir REFERENTIEL_SHEETS_SPEC dans lib/sheet-schemas.mjs.
const NEW_COLUMNS = ['spreadsheetId', 'parentCode', 'milestonesSpreadsheetId'];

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
  if (!config.referentielSpreadsheetId) {
    console.error('referentielSpreadsheetId manquant dans plm-toolkit.local.json.');
    process.exit(1);
  }

  const auth = await getAuthorizedClient(SCOPES.SHEETS);
  const sheets = google.sheets({ version: 'v4', auth });
  const spreadsheetId = config.referentielSpreadsheetId;

  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'PROJECTS!A1:Z1' });
  const headers = (res.data.values || [])[0] || [];
  if (headers.length === 0) {
    console.log('Onglet PROJECTS vide ou introuvable — rien à migrer.');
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

  const backupPath = path.join(ROOT, `.projects-header-backup-${Date.now()}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({ spreadsheetId, sheet: 'PROJECTS', headers }, null, 2));
  console.log(`\nSauvegarde de l'en-tête écrite avant modification : ${backupPath}`);

  const lastCol = columnLetter(newHeaders.length);
  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `PROJECTS!A1:${lastCol}1`,
    valueInputOption: 'RAW',
    requestBody: { values: [newHeaders] }
  });

  console.log(`\nOK — PROJECTS migré (${missing.length} colonne(s) ajoutée(s)).`);
  console.log('Pensez à invalider le cache référentiel (Referentiel.invalidateCache()) dans les projets Apps Script pour voir ces changements sans attendre le TTL de 6h.');
  console.log('Vous pouvez maintenant redéployer les .gs construits avec le nouveau schéma PROJECTS.');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
