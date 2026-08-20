#!/usr/bin/env node
/**
 * Associe un label Gmail à chaque projet de PROJECTS (ARCHITECTURE.md
 * §4.3.1) — stocke l'ID du label (jamais son nom, règle d'or #4) dans
 * `gmailLabelId`. Un projet peut avoir plusieurs labels associés (colonne
 * `gmailLabelId`/`gmailLabelName` lue/écrite comme une liste séparée par
 * des virgules, voir issue #9 — l'écran d'administration permet d'en
 * associer manuellement en plus de celui géré ici) : ce script ne touche
 * jamais qu'UNE seule entrée de cette liste, celle qu'il reconnaît comme
 * la sienne (voir canonicalLabelIndex ci-dessous), pour ne jamais écraser
 * un label associé à la main. Deux modes, par projet :
 *
 * 1. **Mapping explicite** (`gmailLabelMapping` dans plm-toolkit.local.json,
 *    voir scripts/print-properties.mjs) : associe un label Gmail déjà
 *    existant, avec SON nom actuel — jamais créé, jamais renommé. Pensé
 *    pour qui a déjà son propre classement Gmail et ne veut pas le
 *    perturber pour adopter l'outil.
 * 2. **Convention par défaut** (tout projet absent du mapping) : crée ou
 *    renomme un label `{mailLabelPrefix}{code}` — comportement historique,
 *    le référentiel est la source, Gmail est la projection.
 *
 * Signale les labels orphelins (préfixés selon la convention mais sans
 * correspondance côté référentiel) sans jamais les supprimer.
 *
 * Usage : node scripts/sync-gmail-labels.mjs
 * Lit plm-toolkit.local.json (voir scripts/print-properties.mjs) pour
 * referentielSpreadsheetId / mailLabelPrefix / gmailLabelMapping.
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

const PROJECTS_HEADERS = ['code', 'label', 'scope', 'projectStatus', 'startDate', 'endDate', 'gmailLabelId', 'gmailLabelName'];

function splitList(raw) {
  return String(raw || '').split(',').map(s => s.trim()).filter(Boolean);
}

async function readProjects(sheets, spreadsheetId) {
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'PROJECTS!A1:Z' });
  const rows = res.data.values || [];
  if (rows.length < 2) return { headerIndex: {}, projects: [] };

  const headers = rows[0];
  const headerIndex = {};
  PROJECTS_HEADERS.forEach(h => {
    headerIndex[h] = headers.indexOf(h);
  });

  const projects = rows.slice(1).map((row, i) => ({
    rowNumber: i + 2,
    code: row[headerIndex.code] || '',
    label: row[headerIndex.label] || '',
    gmailLabelIds: splitList(row[headerIndex.gmailLabelId]),
    gmailLabelNames: splitList(row[headerIndex.gmailLabelName])
  })).filter(p => p.code);

  return { headerIndex, projects };
}

async function main() {
  const config = loadLocalConfig();
  const prefix = config.mailLabelPrefix || 'PLM/';
  const mapping = config.gmailLabelMapping || {};
  const auth = await getAuthorizedClient([...SCOPES.SHEETS, ...SCOPES.GMAIL_LABELS]);
  const sheets = google.sheets({ version: 'v4', auth });
  const gmail = google.gmail({ version: 'v1', auth });

  const { headerIndex, projects } = await readProjects(sheets, config.referentielSpreadsheetId);
  if (projects.length === 0) {
    console.log('Aucun projet dans PROJECTS — rien à synchroniser.');
    return;
  }

  const labelList = await gmail.users.labels.list({ userId: 'me' });
  const labelsById = new Map((labelList.data.labels || []).map(l => [l.id, l]));
  const labelsByName = new Map((labelList.data.labels || []).map(l => [l.name, l]));

  const updates = []; // { rowNumber, gmailLabelIds, gmailLabelNames }

  for (const project of projects) {
    const mappedName = mapping[project.code];
    const desiredName = mappedName || `${prefix}${project.code}`;

    // Repère, parmi les labels DÉJÀ associés à ce projet, celui que ce script gère
    // (mapping explicite : nom exact ; convention : préfixe) — jamais un label
    // ajouté à la main depuis le cockpit d'administration (issue #9), qui doit
    // rester intouché même si ce script tourne ensuite.
    let canonicalIndex = -1;
    for (let i = 0; i < project.gmailLabelIds.length; i++) {
      const known = labelsById.get(project.gmailLabelIds[i]);
      if (!known) continue;
      if (mappedName ? known.name === mappedName : known.name.startsWith(prefix)) {
        canonicalIndex = i;
        break;
      }
    }

    let label;
    if (mappedName) {
      // Mapping explicite : le label doit déjà exister — jamais créé, jamais renommé,
      // pour ne pas perturber un classement Gmail existant.
      label = labelsByName.get(mappedName) || null;
      if (!label) {
        console.log(`⚠️  ${project.code} : label mappé "${mappedName}" introuvable dans Gmail — vérifie l'orthographe exacte (chemin complet, ex. "Parent/Enfant"). Ignoré.`);
        continue;
      }
    } else {
      label = canonicalIndex !== -1 ? labelsById.get(project.gmailLabelIds[canonicalIndex]) : null;
      if (!label) {
        // Pas d'entrée canonique connue (ou ID stocké invalide/label supprimé) : cherche par nom avant de créer, pour ne pas dupliquer un label déjà présent.
        label = labelsByName.get(desiredName) || null;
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
    }

    const gmailLabelIds = project.gmailLabelIds.slice();
    const gmailLabelNames = project.gmailLabelNames.slice();
    if (canonicalIndex !== -1) {
      gmailLabelIds[canonicalIndex] = label.id;
      gmailLabelNames[canonicalIndex] = label.name;
    } else {
      gmailLabelIds.push(label.id);
      gmailLabelNames.push(label.name);
    }

    if (gmailLabelIds.join(',') !== project.gmailLabelIds.join(',') || gmailLabelNames.join(',') !== project.gmailLabelNames.join(',')) {
      updates.push({ rowNumber: project.rowNumber, gmailLabelIds, gmailLabelNames });
      if (mappedName) console.log(`Label associé : "${label.name}" (${label.id}) → ${project.code}`);
    }
  }

  if (updates.length > 0) {
    const data = updates.flatMap(u => [
      { range: `PROJECTS!${colLetter(headerIndex.gmailLabelId)}${u.rowNumber}`, values: [[u.gmailLabelIds.join(', ')]] },
      { range: `PROJECTS!${colLetter(headerIndex.gmailLabelName)}${u.rowNumber}`, values: [[u.gmailLabelNames.join(', ')]] }
    ]);
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId: config.referentielSpreadsheetId,
      requestBody: { valueInputOption: 'RAW', data }
    });
    console.log(`PROJECTS mis à jour pour ${updates.length} ligne(s).`);
  }

  // Labels orphelins : préfixés mais sans correspondance dans PROJECTS. Signalés, jamais supprimés.
  const knownIds = new Set(projects.flatMap(p => p.gmailLabelIds).concat(updates.flatMap(u => u.gmailLabelIds)));
  const orphans = (labelList.data.labels || []).filter(l => l.name?.startsWith(prefix) && !knownIds.has(l.id));
  if (orphans.length > 0) {
    console.log(`\n⚠️  Labels sous "${prefix}" sans correspondance dans PROJECTS (non supprimés) :`);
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
