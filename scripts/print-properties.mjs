#!/usr/bin/env node
/**
 * Génère le bloc de ScriptProperties à recopier manuellement dans chacun
 * des trois projets Apps Script (ARCHITECTURE.md §3.6) — coller ces
 * valeurs dans l'éditeur : Paramètres du projet > Propriétés du script.
 *
 * Lit `plm-toolkit.local.json` à la racine du repo (jamais commité — voir
 * .gitignore) pour les vraies valeurs (IDs de classeurs/dossiers Drive).
 * Créez ce fichier à partir de l'exemple ci-dessous si absent :
 *
 * {
 *   "referentielSpreadsheetId": "...",
 *   "indexSpreadsheetId": "...",
 *   "ragSpreadsheetId": "...",
 *   "backlogSpreadsheetId": "...",
 *   "plannerSpreadsheetId": "...",
 *   "markdownFolderId": "...",
 *   "contentFolderId": "...",
 *   "scanFolderIds": ["...", "..."],
 *   "meetingNotesFolderId": "...",
 *   "curatedFolderId": "...",
 *   "mailWindowDays": 120,
 *   "mailPermanentLabel": "PLM/Permanent",
 *   "mailLabelPrefix": "PLM/",
 *   "mailSenderWhitelist": ["@entreprise.com", "quelquun@partenaire.com"],
 *   "notifyEmail": "vous@exemple.com",
 *   "environment": "prod",
 *   "gmailLabelMapping": { "CODE_PROJET": "Label Gmail existant/Sous-label" }
 * }
 *
 * `gmailLabelMapping` est optionnel, lu par scripts/sync-gmail-labels.mjs
 * uniquement (voir son en-tête) : associe un label Gmail déjà existant à un
 * projet sans le créer ni le renommer — un projet absent de ce mapping
 * garde le comportement par défaut (création/renommage selon la convention
 * mailLabelPrefix + code).
 *
 * Usage : node scripts/print-properties.mjs [rag|backlog|planner]
 * (sans argument : affiche les trois blocs)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CONFIG_PATH = path.join(ROOT, 'plm-toolkit.local.json');

function loadLocalConfig() {
  if (!fs.existsSync(CONFIG_PATH)) {
    console.error(`Fichier introuvable : ${CONFIG_PATH}\nVoir l'en-tête de ce script pour le format attendu.`);
    process.exit(1);
  }
  return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
}

function propertiesFor(moduleName, config) {
  const prefix = config.environment === 'dev' ? 'DEV_' : '';
  const common = {
    ENVIRONMENT: config.environment || 'prod',
    [`${prefix}REFERENTIEL_SPREADSHEET_ID`]: config.referentielSpreadsheetId,
    [`${prefix}NOTIFY_EMAIL`]: config.notifyEmail
  };

  if (moduleName === 'rag') {
    return {
      ...common,
      [`${prefix}INDEX_SPREADSHEET_ID`]: config.indexSpreadsheetId,
      [`${prefix}RAG_SPREADSHEET_ID`]: config.ragSpreadsheetId,
      [`${prefix}MARKDOWN_FOLDER_ID`]: config.markdownFolderId,
      [`${prefix}CONTENT_FOLDER_ID`]: config.contentFolderId,
      [`${prefix}SCAN_FOLDER_IDS`]: (config.scanFolderIds || []).join(','),
      [`${prefix}MEETING_NOTES_FOLDER_ID`]: config.meetingNotesFolderId || '',
      [`${prefix}CURATED_FOLDER_ID`]: config.curatedFolderId || '',
      [`${prefix}MAIL_WINDOW_DAYS`]: String(config.mailWindowDays ?? 120),
      [`${prefix}MAIL_PERMANENT_LABEL`]: config.mailPermanentLabel || 'PLM/Permanent',
      [`${prefix}MAIL_LABEL_PREFIX`]: config.mailLabelPrefix || 'PLM/',
      [`${prefix}MAIL_SENDER_WHITELIST`]: (config.mailSenderWhitelist || []).join(',')
    };
  }
  if (moduleName === 'backlog') {
    return {
      ...common,
      [`${prefix}INDEX_SPREADSHEET_ID`]: config.indexSpreadsheetId,
      [`${prefix}BACKLOG_SPREADSHEET_ID`]: config.backlogSpreadsheetId
    };
  }
  if (moduleName === 'planner') {
    return { ...common, [`${prefix}PLANNER_SPREADSHEET_ID`]: config.plannerSpreadsheetId };
  }
  throw new Error(`Unknown module: ${moduleName}`);
}

function printBlock(moduleName, config) {
  const props = propertiesFor(moduleName, config);
  console.log(`\n=== ${moduleName} — Paramètres du projet > Propriétés du script ===`);
  Object.entries(props).forEach(([key, value]) => {
    console.log(`${key}\t${value ?? ''}`);
  });
}

const config = loadLocalConfig();
const requested = process.argv[2];
const modules = requested ? [requested] : ['rag', 'backlog', 'planner'];
modules.forEach(m => printBlock(m, config));
console.log('\n(Collez chaque ligne "clé<TAB>valeur" — la plupart des éditeurs de Propriétés du script Apps Script acceptent le collage direct depuis une plage à deux colonnes.)');
