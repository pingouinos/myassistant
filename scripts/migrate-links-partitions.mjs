#!/usr/bin/env node
/**
 * Migration vers les partitions physiques par module écrivain
 * (DECISIONS.md D-015) — voir packages/core/src/links/index.ts et
 * packages/core/src/labels/index.ts.
 *
 * Avant : une feuille `LINKS` unique, écrite par les trois projets Apps
 * Script. Or `LockService` est cloisonné par projet : deux projets
 * enchaînant `getLastRow() → append` sur la même feuille peuvent viser la
 * même ligne physique. Après : une feuille par écrivain, et des façades
 * (`LinkGraph`, `EntityLabels`) qui en lisent l'union.
 *
 * Ce que fait ce script, dans l'ordre :
 *  1. crée les onglets `LINKS_{RAG,BACKLOG,PLANNER}` et
 *     `ENTITY_LABELS_{RAG,BACKLOG,PLANNER}` manquants, avec les en-têtes
 *     de scripts/lib/sheet-schemas.mjs (source unique partagée avec
 *     `npm run templates` et seed-referentiel) ;
 *  2. recopie les lignes de la feuille `LINKS` héritée vers la partition
 *     de leur écrivain, déduite de `createdBy` (le seul écrivain
 *     historique étant le connecteur notes de réunion de `backlog`, tout
 *     ce qui n'est pas explicitement `rag`/`planner` y va).
 *
 * Ce qu'il ne fait PAS, volontairement :
 *  - il ne supprime ni ne renomme la feuille `LINKS` héritée. Règle d'or
 *    #13 (aucune suppression physique), et le code la lit encore en repli,
 *    en dernier : une arête présente des deux côtés porte le même ID
 *    dérivé (D-003) et n'apparaît donc qu'une fois, la partition gagnant.
 *    Le retrait de ce repli est un chantier séparé, une fois la migration
 *    passée partout.
 *  - il ne touche à aucune ligne de `ENTITY_LABELS_RAG` : cette partition
 *    portait déjà le bon nom, ses lignes restent en place.
 *
 * Idempotent : une arête déjà présente dans sa partition cible (même ID)
 * n'est jamais recopiée. Relancer le script est un no-op.
 *
 * Usage :
 *   node scripts/migrate-links-partitions.mjs            # dry-run, aucune écriture
 *   node scripts/migrate-links-partitions.mjs --apply    # applique réellement
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';
import { LINKS_PARTITIONS, ENTITY_LABELS_PARTITIONS } from './lib/sheet-schemas.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

const LEGACY_LINKS_SHEET = 'LINKS';

function loadLocalConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error(`Fichier introuvable : ${CONFIG_PATH} — voir scripts/print-properties.mjs pour le format attendu.`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

/**
 * `createdBy` est un champ libre (ex. 'backlog.sync'). On ne route
 * explicitement que ce qui commence par un nom de module connu ; tout le
 * reste va vers `backlog`, seul écrivain de la feuille héritée avant
 * D-015 — un lien mal routé resterait de toute façon lisible par l'union,
 * mais serait ensuite écrit par le mauvais verrou.
 */
export function partitionFor(createdBy) {
  const value = String(createdBy || '').toLowerCase();
  if (value.startsWith('rag')) return 'LINKS_RAG';
  if (value.startsWith('planner')) return 'LINKS_PLANNER';
  return 'LINKS_BACKLOG';
}

async function existingSheetTitles(sheets, spreadsheetId) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId });
  return new Set(meta.data.sheets.map(s => s.properties.title));
}

async function createMissingPartitions(sheets, spreadsheetId, present, apply) {
  const wanted = [...LINKS_PARTITIONS, ...ENTITY_LABELS_PARTITIONS];
  const missing = wanted.filter(([title]) => !present.has(title));

  if (!missing.length) {
    console.log('[partitions] Les six onglets sont déjà présents — rien à créer.');
    return;
  }
  console.log(`[partitions] À créer : ${missing.map(([t]) => t).join(', ')}`);
  if (!apply) return;

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId,
    requestBody: { requests: missing.map(([title]) => ({ addSheet: { properties: { title } } })) }
  });
  for (const [title, headers] of missing) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `${title}!A1`,
      valueInputOption: 'RAW',
      requestBody: { values: [headers] }
    });
  }
  console.log(`[partitions] OK — ${missing.length} onglet(s) créé(s).`);
}

/** Réordonne une ligne source selon les en-têtes de la cible — jamais par index, une colonne déplacée mélangerait deux champs (même règle que SheetRepository). */
export function reorderRow(row, sourceHeaders, targetHeaders) {
  return targetHeaders.map(column => {
    const index = sourceHeaders.indexOf(column);
    return index === -1 ? '' : (row[index] ?? '');
  });
}

async function readRows(sheets, spreadsheetId, sheetName) {
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range: `${sheetName}!A:Z` });
  const values = res.data.values || [];
  return { headers: values[0] || [], rows: values.slice(1) };
}

async function migrateLegacyLinks(sheets, spreadsheetId, present, apply) {
  if (!present.has(LEGACY_LINKS_SHEET)) {
    console.log(`[${LEGACY_LINKS_SHEET}] Onglet hérité absent — rien à recopier.`);
    return;
  }

  const { headers, rows } = await readRows(sheets, spreadsheetId, LEGACY_LINKS_SHEET);
  if (!headers.length) {
    console.log(`[${LEGACY_LINKS_SHEET}] Onglet sans en-tête — ignoré.`);
    return;
  }
  if (!rows.length) {
    console.log(`[${LEGACY_LINKS_SHEET}] Aucune ligne de données — rien à recopier.`);
    return;
  }

  const idIndex = headers.indexOf('id');
  const createdByIndex = headers.indexOf('createdBy');
  if (idIndex === -1) {
    console.error(`[${LEGACY_LINKS_SHEET}] Colonne "id" absente — migration impossible, en-tête inattendu : ${headers.join(', ')}`);
    process.exit(1);
  }

  // IDs déjà présents dans chaque partition : une relance ne recopie rien.
  const targets = new Map();
  for (const [title, targetHeaders] of LINKS_PARTITIONS) {
    const existing = present.has(title) ? await readRows(sheets, spreadsheetId, title) : { headers: targetHeaders, rows: [] };
    const existingIdIndex = existing.headers.indexOf('id');
    targets.set(title, {
      headers: existing.headers.length ? existing.headers : targetHeaders,
      ids: new Set(existingIdIndex === -1 ? [] : existing.rows.map(r => r[existingIdIndex])),
      toAppend: []
    });
  }

  let skipped = 0;
  for (const row of rows) {
    const id = row[idIndex];
    if (!id) continue;
    const title = partitionFor(createdByIndex === -1 ? '' : row[createdByIndex]);
    const target = targets.get(title);
    if (target.ids.has(id)) {
      skipped++;
      continue;
    }
    target.ids.add(id);
    target.toAppend.push(reorderRow(row, headers, target.headers));
  }

  const planned = [...targets].filter(([, t]) => t.toAppend.length);
  console.log(`[${LEGACY_LINKS_SHEET}] ${rows.length} ligne(s) héritée(s), ${skipped} déjà présente(s) dans leur partition.`);
  if (!planned.length) {
    console.log(`[${LEGACY_LINKS_SHEET}] Rien à recopier.`);
    return;
  }
  planned.forEach(([title, t]) => console.log(`[${LEGACY_LINKS_SHEET}] → ${title} : ${t.toAppend.length} ligne(s)`));
  if (!apply) return;

  for (const [title, t] of planned) {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${title}!A1`,
      valueInputOption: 'RAW',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: t.toAppend }
    });
    console.log(`[${LEGACY_LINKS_SHEET}] OK — ${t.toAppend.length} ligne(s) recopiée(s) vers ${title}.`);
  }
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

  console.log(`\n${apply ? 'APPLICATION' : 'DRY-RUN (aucune écriture — relancer avec --apply pour appliquer)'}\n`);

  const present = await existingSheetTitles(sheets, config.indexSpreadsheetId);
  await createMissingPartitions(sheets, config.indexSpreadsheetId, present, apply);
  // Relit les onglets présents : ceux qu'on vient de créer comptent pour la recopie.
  const afterCreate = apply ? await existingSheetTitles(sheets, config.indexSpreadsheetId) : present;
  await migrateLegacyLinks(sheets, config.indexSpreadsheetId, afterCreate, apply);

  if (!apply) {
    console.log('\nDry-run terminé, aucune écriture effectuée.');
    return;
  }

  console.log('\nOK — migration terminée.');
  console.log(`La feuille ${LEGACY_LINKS_SHEET} est laissée en place et reste lue en repli (en dernier, donc perdante sur une partition portant la même arête).`);
}

// Garde d'entrée (même forme que migrate-project-statuses.mjs) : importer
// ce fichier depuis un test ne doit pas déclencher la migration.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(e => {
    console.error(e);
    process.exit(1);
  });
}
