#!/usr/bin/env node
/**
 * Crée (ou migre) le classeur référentiel MYASSISTANT-REFERENCE avec l'ensemble
 * des onglets attendus par packages/core/src/referentiel (ARCHITECTURE.md
 * §4.3, §8 étape 5). Idempotent : un onglet déjà présent n'est jamais
 * recréé ni vidé — seuls les en-têtes manquants sont posés.
 *
 * Usage :
 *   node scripts/seed-referentiel.mjs                  # crée un nouveau classeur
 *   node scripts/seed-referentiel.mjs <spreadsheetId>   # migre un classeur existant (ajoute les onglets manquants)
 *
 * Le script Google Cloud/CGC créé n'est qu'un client OAuth pour parler
 * aux API depuis ce poste — voir scripts/lib/google-auth.mjs. Rien de
 * cela ne fait partie du runtime déployé (100% Apps Script).
 */

import { google } from 'googleapis';
import { getAuthorizedClient, SCOPES } from './lib/google-auth.mjs';

const REFERENTIEL_TITLE = 'MYASSISTANT-REFERENCE';

// (nom d'onglet, en-têtes) — les noms de colonnes DOIVENT correspondre
// exactement à `column` dans packages/core/src/referentiel/types.ts.
const SHEETS_SPEC = [
  ['PROJETS', ['code', 'libelle', 'perimetre', 'statut', 'pilote', 'dateDebut', 'dateFin', 'gmailLabelId', 'gmailLabelName']],
  ['THEMES', ['code', 'libelle']],
  ['SOUS_THEMES', ['code', 'libelle', 'themeCode']],
  ['LOGICIELS', ['code', 'libelle', 'editeur', 'role', 'statutMigration']],
  ['PERSONNES', ['code', 'nom', 'email', 'entite', 'role']],
  ['STATUTS', ['code', 'domaine', 'libelle', 'ordre']],
  ['TYPES_DOC', ['code', 'libelle', 'mimeTypes', 'extracteur']],
  [
    'DOCUMENTS',
    [
      'id', 'driveId', 'url', 'titre', 'mimeType', 'typeCode', 'projetCode', 'themes', 'sousThemes', 'logiciels',
      'dateDocument', 'auteur', 'contentHash', 'dateScan', 'statutScan', 'statutDocument', 'remplacePar',
      'confidentialite', 'inscriptible', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  ['REUNIONS', ['id', 'docId', 'serie', 'date', 'participants', 'projetCode', 'eventId', 'createdAt', 'updatedAt', 'status']],
  [
    'THREADS',
    [
      'id', 'gmailThreadId', 'sujet', 'resume', 'projetCode', 'themes', 'sousThemes', 'logiciels', 'participants',
      'dateDebut', 'dateDernierMessage', 'nbMessages', 'dernierHistoryId', 'contentFileId', 'regime',
      'confidentialite', 'statutScan', 'dateScan', 'createdAt', 'updatedAt', 'status'
    ]
  ],
  ['MAILS', ['id', 'threadId', 'gmailMessageId', 'expediteur', 'date', 'hasAttachments', 'dateExtraction', 'createdAt', 'updatedAt', 'status']],
  ['LIENS', ['id', 'sourceId', 'targetId', 'relation', 'createdBy', 'createdAt', 'updatedAt', 'status']],
  ['REGLES_CLASSIFICATION', ['id', 'pattern', 'champ', 'valeur', 'actif']],
  ['REGLES_NETTOYAGE', ['type', 'pattern', 'actif', 'commentaire']]
];

// Jeu initial de logiciels connus (§8 étape 5) — à ajuster à la main une
// fois le classeur créé (rôles/statuts de migration réels).
const SEED_LOGICIELS = [
  ['WINDCHILL', 'Windchill', 'PTC', 'cible', 'en_cours'],
  ['CATIA_V5R33', 'CATIA V5 R33', 'Dassault Systèmes', 'peripherique', 'stable'],
  ['VPM', 'VPM', 'Dassault Systèmes', 'peripherique', 'stable'],
  ['CIRCE', 'CIRCE', '', 'source', 'a_remplacer'],
  ['CAPITAL', 'Siemens Capital', 'Siemens', 'cible', 'en_cours']
];

async function main() {
  const targetId = process.argv[2];
  const auth = await getAuthorizedClient([...SCOPES.SHEETS, ...SCOPES.DRIVE]);
  const sheets = google.sheets({ version: 'v4', auth });

  let spreadsheetId = targetId;
  if (!spreadsheetId) {
    const created = await sheets.spreadsheets.create({
      requestBody: { properties: { title: REFERENTIEL_TITLE } }
    });
    spreadsheetId = created.data.spreadsheetId;
    console.log(`Classeur créé : ${REFERENTIEL_TITLE} (${spreadsheetId})`);
  }

  const current = await sheets.spreadsheets.get({ spreadsheetId });
  const existingTitles = new Set(current.data.sheets.map(s => s.properties.title));
  // Le classeur créé par l'API a toujours un onglet par défaut ("Feuille 1"/"Sheet1") : à retirer une fois qu'au moins un autre onglet existe.
  const defaultSheetId = current.data.sheets[0]?.properties?.title?.match(/^(Feuille ?1|Sheet1)$/i) ? current.data.sheets[0].properties.sheetId : null;

  const addRequests = [];
  const missing = SHEETS_SPEC.filter(([title]) => !existingTitles.has(title));
  missing.forEach(([title]) => {
    addRequests.push({ addSheet: { properties: { title } } });
  });

  if (addRequests.length > 0) {
    await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: addRequests } });
    console.log(`Onglets créés : ${missing.map(([t]) => t).join(', ')}`);
  } else {
    console.log('Tous les onglets existent déjà — aucune création.');
  }

  // En-têtes : posés sur TOUS les onglets attendus, y compris ceux qui
  // existaient déjà (idempotent : écrase la ligne 1 avec les mêmes valeurs
  // si elle était déjà correcte, ne touche jamais les lignes de données).
  const headerUpdates = SHEETS_SPEC.map(([title, headers]) => ({
    range: `${title}!A1:${columnLetter(headers.length)}1`,
    values: [headers]
  }));
  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId,
    requestBody: { valueInputOption: 'RAW', data: headerUpdates }
  });
  console.log('En-têtes posés sur tous les onglets.');

  // Jeu initial de logiciels — seulement si l'onglet LOGICIELS est vide (pas de ré-écriture destructive à chaque relance).
  const logicielsValues = await sheets.spreadsheets.values.get({ spreadsheetId, range: 'LOGICIELS!A2:A' });
  if (!logicielsValues.data.values || logicielsValues.data.values.length === 0) {
    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: 'LOGICIELS!A1',
      valueInputOption: 'RAW',
      requestBody: { values: SEED_LOGICIELS }
    });
    console.log(`Jeu initial de logiciels inséré (${SEED_LOGICIELS.length} lignes) — à revoir/compléter à la main.`);
  }

  if (defaultSheetId !== null && current.data.sheets.length > 1) {
    try {
      await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: [{ deleteSheet: { sheetId: defaultSheetId } }] } });
      console.log('Onglet par défaut ("Feuille 1") supprimé.');
    } catch {
      // pas bloquant : l'onglet par défaut vide ne gêne rien s'il reste.
    }
  }

  console.log(`\nOK — REFERENTIEL_SPREADSHEET_ID = ${spreadsheetId}`);
  console.log('Ajoutez cette valeur dans les ScriptProperties des trois modules (voir scripts/print-properties.mjs).');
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

main().catch(e => {
  console.error(e);
  process.exit(1);
});
