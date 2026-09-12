#!/usr/bin/env node
/**
 * Migre un ou plusieurs classeurs Planner de l'onglet historique `Admins`
 * vers l'onglet structuré `Users` (Email, Role, Updated At, Updated By).
 *
 * Usage :
 *   npm run migrate:planner-users -- <spreadsheet-id-ou-url> [...]
 *   npm run migrate:planner-users -- --apply <spreadsheet-id-ou-url> [...]
 *
 * Le dry-run n'écrit rien. Les classeurs sans onglet `Admins`, ou avec une
 * liste vide, restent volontairement en mode ouvert : créer un `Users` vide
 * verrouillerait tous les comptes et changerait la compatibilité historique.
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

const USERS_HEADERS = ['Email', 'Role', 'Updated At', 'Updated By'];

export function extractSpreadsheetId(value) {
  const input = String(value || '').trim();
  const urlMatch = /\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/.exec(input);
  if (urlMatch) return urlMatch[1];
  if (/^[a-zA-Z0-9-_]{20,}$/.test(input)) return input;
  throw new Error(`ID ou URL Google Sheets invalide : "${input}".`);
}

export function normalizeLegacyAdminRows(rows) {
  const seen = new Set();
  return rows.flatMap((row, index) => {
    const raw = String(row[0] || '').trim();
    if (!raw) return [];
    const email = raw.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+$/.test(email)) {
      throw new Error(`Adresse invalide dans Admins, ligne ${index + 2} : "${raw}".`);
    }
    if (seen.has(email)) {
      throw new Error(`Adresse en double dans Admins : "${email}".`);
    }
    seen.add(email);
    return [email];
  });
}

async function inspectWorkbook(sheets, spreadsheetId) {
  const metadata = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: 'properties.title,sheets.properties(sheetId,title)'
  });
  const tabs = metadata.data.sheets || [];
  const users = tabs.find(tab => tab.properties?.title === 'Users');
  const admins = tabs.find(tab => tab.properties?.title === 'Admins');
  const title = metadata.data.properties?.title || spreadsheetId;

  if (users && admins) {
    throw new Error(`${title}: les onglets Users et Admins coexistent ; résolution manuelle requise.`);
  }
  if (users) return { spreadsheetId, title, state: 'already-migrated' };
  if (!admins) return { spreadsheetId, title, state: 'open' };

  const response = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: 'Admins!A2:A'
  });
  const members = normalizeLegacyAdminRows(response.data.values || []);
  if (!members.length) return { spreadsheetId, title, state: 'open' };
  return {
    spreadsheetId,
    title,
    state: 'legacy',
    sheetId: admins.properties.sheetId,
    legacyRowCount: (response.data.values || []).length,
    members
  };
}

async function migrateWorkbook(sheets, workbook) {
  const timestamp = new Date().toISOString();
  const values = [USERS_HEADERS].concat(
    workbook.members.map(email => [email, 'admin', timestamp, 'migration-script'])
  );

  // Écrit d'abord le schéma complet sous l'ancien nom : si le renommage
  // échoue, l'ancien runtime continue de lire la colonne A sans élargir les
  // droits. Le nouveau runtime ne verra `Users` qu'une fois la migration finie.
  await sheets.spreadsheets.values.update({
    spreadsheetId: workbook.spreadsheetId,
    range: `Admins!A1:D${values.length}`,
    valueInputOption: 'RAW',
    requestBody: { values }
  });
  if (workbook.legacyRowCount > workbook.members.length) {
    await sheets.spreadsheets.values.clear({
      spreadsheetId: workbook.spreadsheetId,
      range: `Admins!A${values.length + 1}:D${workbook.legacyRowCount + 1}`
    });
  }
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: workbook.spreadsheetId,
    requestBody: {
      requests: [{
        updateSheetProperties: {
          properties: { sheetId: workbook.sheetId, title: 'Users', frozenRowCount: 1 },
          fields: 'title,frozenRowCount'
        }
      }]
    }
  });
}

async function main() {
  const apply = process.argv.includes('--apply');
  const inputs = process.argv.slice(2).filter(argument => argument !== '--apply');
  if (!inputs.length) {
    throw new Error('Indiquez au moins un ID ou une URL de classeur Planner.');
  }

  const spreadsheetIds = inputs.map(extractSpreadsheetId);
  const auth = await getAuthorizedClient(SCOPES.SHEETS);
  const sheets = google.sheets({ version: 'v4', auth });
  const workbooks = [];
  for (const spreadsheetId of spreadsheetIds) {
    workbooks.push(await inspectWorkbook(sheets, spreadsheetId));
  }

  console.log(apply ? 'APPLICATION' : 'DRY-RUN (aucune écriture — relancer avec --apply pour appliquer)');
  for (const workbook of workbooks) {
    if (workbook.state === 'already-migrated') {
      console.log(`${workbook.title}: déjà migré (Users existe).`);
    } else if (workbook.state === 'open') {
      console.log(`${workbook.title}: mode ouvert conservé (aucune liste Admins non vide).`);
    } else {
      console.log(`${workbook.title}: ${workbook.members.length} administrateur(s) à migrer vers Users.`);
    }
  }
  if (!apply) return;

  for (const workbook of workbooks.filter(item => item.state === 'legacy')) {
    await migrateWorkbook(sheets, workbook);
    console.log(`${workbook.title}: migration terminée.`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error);
    process.exit(1);
  });
}
