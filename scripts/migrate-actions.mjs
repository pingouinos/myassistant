#!/usr/bin/env node
/**
 * Migre l'onglet ACTIONS (classeur `backlogSpreadsheetId`) vers le nouveau
 * schéma anglais de packages/backlog/src/service/index.ts : renomme la
 * ligne d'en-tête ET traduit les valeurs des deux SEULES colonnes à
 * vocabulaire contrôlé (statusCode/priority). Tout le reste (description,
 * comments, owner, type, frequency, dueDate) est du texte libre et n'est
 * JAMAIS réécrit.
 *
 * Opération sur des données réelles de production — dry-run par défaut,
 * sauvegarde JSON locale avant toute écriture, valeurs non reconnues
 * signalées mais jamais écrasées.
 *
 * Usage :
 *   node scripts/migrate-actions.mjs            # dry-run, aucune écriture
 *   node scripts/migrate-actions.mjs --apply     # applique réellement
 *
 * Après un --apply réussi : redéployer packages/backlog/dist/backlog.gs
 * dans l'éditeur Apps Script (le code attend désormais ce schéma — ne pas
 * déployer AVANT d'avoir migré, sous peine de casser l'app en direct).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

// Ancien en-tête -> nouveau (voir packages/backlog/src/service/index.ts).
// id, description, frequency, sourceId, createdAt, updatedAt, status : inchangés.
const HEADER_MAP = {
  projetCode: 'projectCode',
  porteur: 'owner',
  dateEcheance: 'dueDate',
  statutCode: 'statusCode',
  priorite: 'priority',
  nature: 'type',
  commentaires: 'comments'
};

// Seules valeurs réécrites — vocabulaire contrôlé, déjà énuméré dans l'UI
// (packages/backlog/src/ui/client.js STATUSES/STATUS_LABEL_KEYS/PRIORITY_LABEL_KEYS).
const STATUS_VALUE_MAP = {
  'Non commencé': 'Not started',
  'En cours': 'In progress',
  'En attente': 'Waiting',
  'Bloqué': 'Blocked',
  'Terminé': 'Done'
};
const PRIORITY_VALUE_MAP = {
  'Haute': 'High',
  'Moyenne': 'Medium',
  'Basse': 'Low'
};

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
  if (!config.backlogSpreadsheetId) {
    console.error('backlogSpreadsheetId manquant dans plm-toolkit.local.json.');
    process.exit(1);
  }

  const auth = await getAuthorizedClient(SCOPES.SHEETS);
  const sheets = google.sheets({ version: 'v4', auth });
  const spreadsheetId = config.backlogSpreadsheetId;

  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'ACTIONS!A1:Z' });
  const rows = res.data.values || [];
  if (rows.length === 0) {
    console.log('Onglet ACTIONS vide ou introuvable — rien à migrer.');
    return;
  }

  const headers = rows[0];
  const dataRows = rows.slice(1);
  const statusColIndex = headers.indexOf('statutCode');
  const priorityColIndex = headers.indexOf('priorite');
  const headersToRename = headers.filter(h => HEADER_MAP[h]);

  if (headersToRename.length === 0 && statusColIndex === -1 && priorityColIndex === -1) {
    console.log('En-têtes déjà en anglais — rien à migrer.');
    return;
  }

  const newHeaders = headers.map(h => HEADER_MAP[h] || h);

  let statusChanges = 0;
  const unmappedStatus = new Set();
  let priorityChanges = 0;
  const unmappedPriority = new Set();

  const newDataRows = dataRows.map(row => {
    const newRow = row.slice();
    if (statusColIndex !== -1) {
      const v = row[statusColIndex];
      if (v) {
        if (STATUS_VALUE_MAP[v]) {
          newRow[statusColIndex] = STATUS_VALUE_MAP[v];
          statusChanges++;
        } else {
          unmappedStatus.add(v);
        }
      }
    }
    if (priorityColIndex !== -1) {
      const v = row[priorityColIndex];
      if (v) {
        if (PRIORITY_VALUE_MAP[v]) {
          newRow[priorityColIndex] = PRIORITY_VALUE_MAP[v];
          priorityChanges++;
        } else {
          unmappedPriority.add(v);
        }
      }
    }
    return newRow;
  });

  console.log(`\n${apply ? 'APPLICATION' : 'DRY-RUN (aucune écriture — relancer avec --apply pour appliquer)'}`);
  console.log(`${dataRows.length} ligne(s) de données dans ACTIONS.`);
  console.log(`En-têtes à renommer : ${headersToRename.length ? headersToRename.map(h => `${h} → ${HEADER_MAP[h]}`).join(', ') : '(aucun)'}`);
  console.log(`statusCode : ${statusChanges} valeur(s) traduite(s).`);
  if (unmappedStatus.size) console.log(`  ⚠️  Valeurs non reconnues, laissées telles quelles : ${[...unmappedStatus].join(', ')}`);
  console.log(`priority : ${priorityChanges} valeur(s) traduite(s).`);
  if (unmappedPriority.size) console.log(`  ⚠️  Valeurs non reconnues, laissées telles quelles : ${[...unmappedPriority].join(', ')}`);

  if (!apply) {
    console.log('\nDry-run terminé, aucune écriture effectuée.');
    return;
  }

  const backupPath = path.join(ROOT, `.actions-backup-${Date.now()}.json`);
  fs.writeFileSync(backupPath, JSON.stringify({ spreadsheetId, sheet: 'ACTIONS', rows }, null, 2));
  console.log(`\nSauvegarde écrite avant modification : ${backupPath}`);

  const lastCol = columnLetter(headers.length);
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: {
      valueInputOption: 'RAW',
      data: [
        { range: `ACTIONS!A1:${lastCol}1`, values: [newHeaders] },
        ...(newDataRows.length ? [{ range: `ACTIONS!A2:${lastCol}${rows.length}`, values: newDataRows }] : [])
      ]
    }
  });

  console.log(`\nOK — ACTIONS migré (${dataRows.length} ligne(s)). Sauvegarde conservée dans ${backupPath} au cas où.`);
  console.log('Redéployez maintenant packages/backlog/dist/backlog.gs dans l\'éditeur Apps Script — le code attend désormais ce schéma.');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
