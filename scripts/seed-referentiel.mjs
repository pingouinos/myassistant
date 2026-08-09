#!/usr/bin/env node
/**
 * Crée (ou migre) les deux classeurs partagés attendus par
 * packages/core/src/referentiel (ARCHITECTURE.md §4.3/§4.3bis, §8 étape 5) :
 * `MyAssistant_Reference` (config curatée à la main) et `MyAssistant_Index`
 * (registres générés par les scans rag/backlog). Idempotent : un onglet
 * déjà présent n'est jamais recréé ni vidé — seuls les en-têtes manquants
 * sont posés.
 *
 * Pour tout créer d'un coup (les deux classeurs ci-dessous, plus
 * l'arborescence Drive et les classeurs propres à backlog/planner), voir
 * `scripts/bootstrap-myassistant.mjs` à la place — ce script-ci reste utile
 * pour ne (re)créer/migrer que le référentiel/index isolément.
 *
 * Usage :
 *   node scripts/seed-referentiel.mjs                                # crée les deux classeurs
 *   node scripts/seed-referentiel.mjs <referentielId>                # migre un référentiel existant, crée un nouvel index
 *   node scripts/seed-referentiel.mjs <referentielId> <indexId>      # migre les deux classeurs existants
 *
 * Le script Google Cloud/CGC créé n'est qu'un client OAuth pour parler
 * aux API depuis ce poste — voir scripts/lib/google-auth.mjs. Rien de
 * cela ne fait partie du runtime déployé (100% Apps Script).
 */

import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';
import { ensureWorkbook } from './lib/sheets-bootstrap.mjs';
import { REFERENTIEL_TITLE, REFERENTIEL_SHEETS_SPEC, INDEX_TITLE, INDEX_SHEETS_SPEC, SEED_SOFTWARE } from './lib/sheet-schemas.mjs';

async function main() {
  const [referentielArg, indexArg] = process.argv.slice(2);
  const auth = await getAuthorizedClient([...SCOPES.SHEETS, ...SCOPES.DRIVE]);
  const sheets = google.sheets({ version: 'v4', auth });
  const drive = google.drive({ version: 'v3', auth });

  const referentielId = await ensureWorkbook(sheets, drive, {
    targetId: referentielArg || null,
    title: REFERENTIEL_TITLE,
    sheetsSpec: REFERENTIEL_SHEETS_SPEC,
    seeds: [{ sheetName: 'SOFTWARE', rows: SEED_SOFTWARE }]
  });

  const indexId = await ensureWorkbook(sheets, drive, {
    targetId: indexArg || null,
    title: INDEX_TITLE,
    sheetsSpec: INDEX_SHEETS_SPEC
  });

  console.log(`\nOK — REFERENTIEL_SPREADSHEET_ID = ${referentielId}`);
  console.log(`OK — INDEX_SPREADSHEET_ID = ${indexId}`);
  console.log('Ajoutez ces deux valeurs dans les ScriptProperties de rag et backlog (voir scripts/print-properties.mjs).');
}

main().catch(e => {
  console.error(e);
  process.exit(1);
});
