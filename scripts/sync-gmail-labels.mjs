#!/usr/bin/env node
/**
 * Crée/renomme les labels Gmail `{mailLabelPrefix}{code}` à partir de
 * PROJETS (ARCHITECTURE.md §4.3.1) : le référentiel est la source, Gmail
 * est la projection. Stocke l'ID du label (jamais son nom) dans
 * `gmailLabelId`. Signale les labels orphelins (préfixés mais sans
 * correspondance côté référentiel) sans jamais les supprimer.
 *
 * Usage : node scripts/sync-gmail-labels.mjs
 * Lit plm-toolkit.local.json (voir scripts/print-properties.mjs) pour
 * referentielSpreadsheetId / mailLabelPrefix.
 */

import { google } from 'googleapis';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

function loadLocalConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error(`Fichier introuvable : ${CONFIG_PATH} — voir scripts/print-properties.mjs pour le format attendu.`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

const PROJETS_HEADERS = ['code', 'libelle', 'perimetre', 'statut', 'pilote', 'dateDebut', 'dateFin', 'gmailLabelId', 'gmailLabelName'];

async function readProjets(sheets, spreadsheetId) {
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'PROJETS!A1:Z' });
  const rows = res.data.values || [];
  if (rows.length < 2) return { headerIndex: {}, projets: [] };

  const headers = rows[0];
  const headerIndex = {};
  PROJETS_HEADERS.forEach(h => {
    headerIndex[h] = headers.indexOf(h);
  });

  const projets = rows.slice(1).map((row, i) => ({
    rowNumber: i + 2,
    code: row[headerIndex.code] || '',
    libelle: row[headerIndex.libelle] || '',
    gmailLabelId: row[headerIndex.gmailLabelId] || '',
    gmailLabelName: row[headerIndex.gmailLabelName] || ''
  })).filter(p => p.code);

  return { headerIndex, projets };
}

async function main() {
  const config = loadLocalConfig();
  const prefix = config.mailLabelPrefix || 'PLM/';
  const auth = await getAuthorizedClient([...SCOPES.SHEETS, ...SCOPES.GMAIL_LABELS]);
  const sheets = google.sheets({ version: 'v4', auth });
  const gmail = google.gmail({ version: 'v1', auth });

  const { headerIndex, projets } = await readProjets(sheets, config.referentielSpreadsheetId);
  if (projets.length === 0) {
    console.log('Aucun projet dans PROJETS — rien à synchroniser.');
    return;
  }

  const labelList = await gmail.users.labels.list({ userId: 'me' });
  const labelsById = new Map((labelList.data.labels || []).map(l => [l.id, l]));

  const updates = []; // { rowNumber, gmailLabelId, gmailLabelName }

  for (const projet of projets) {
    const desiredName = `${prefix}${projet.code}`;

    let label = projet.gmailLabelId ? labelsById.get(projet.gmailLabelId) : null;

    if (!label) {
      // Pas d'ID connu (ou ID stocké invalide/label supprimé) : cherche par nom avant de créer, pour ne pas dupliquer un label déjà présent.
      label = (labelList.data.labels || []).find(l => l.name === desiredName) || null;
    }

    if (!label) {
      const created = await gmail.users.labels.create({
        userId: 'me',
        requestBody: { name: desiredName, labelListVisibility: 'labelShow', messageListVisibility: 'show' }
      });
      label = created.data;
      console.log(`Label créé : ${desiredName} (${label.id})`);
    } else if (label.name !== desiredName) {
      const patched = await gmail.users.labels.patch({ userId: 'me', id: label.id, requestBody: { name: desiredName } });
      label = patched.data;
      console.log(`Label renommé : ${label.id} → ${desiredName}`);
    }

    if (projet.gmailLabelId !== label.id || projet.gmailLabelName !== label.name) {
      updates.push({ rowNumber: projet.rowNumber, gmailLabelId: label.id, gmailLabelName: label.name });
    }
  }

  if (updates.length > 0) {
    const data = updates.flatMap(u => [
      { range: `PROJETS!${colLetter(headerIndex.gmailLabelId)}${u.rowNumber}`, values: [[u.gmailLabelId]] },
      { range: `PROJETS!${colLetter(headerIndex.gmailLabelName)}${u.rowNumber}`, values: [[u.gmailLabelName]] }
    ]);
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: config.referentielSpreadsheetId,
      requestBody: { valueInputOption: 'RAW', data }
    });
    console.log(`PROJETS mis à jour pour ${updates.length} ligne(s).`);
  }

  // Labels orphelins : préfixés mais sans correspondance dans PROJETS. Signalés, jamais supprimés.
  const knownIds = new Set(projets.map(p => p.gmailLabelId).filter(Boolean).concat(updates.map(u => u.gmailLabelId)));
  const orphans = (labelList.data.labels || []).filter(l => l.name?.startsWith(prefix) && !knownIds.has(l.id));
  if (orphans.length > 0) {
    console.log(`\n⚠️  Labels sous "${prefix}" sans correspondance dans PROJETS (non supprimés) :`);
    orphans.forEach(l => console.log(`  - ${l.name} (${l.id})`));
  }

  console.log('\nTerminé. Pensez à invalider le cache référentiel (Referentiel.invalidateCache()) dans les projets Apps Script pour voir ces changements sans attendre le TTL de 6h.');
}

function colLetter(zeroBasedIndex) {
  let n = zeroBasedIndex + 1;
  let letter = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
