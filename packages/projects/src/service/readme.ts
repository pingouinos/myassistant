/**
 * Écrit l'onglet `README` d'un classeur projet (model/readme.ts), en premier
 * onglet, pour qui lit le classeur sans l'appli (Gemini avec @). Il est réécrit
 * en entier quand la description, les tags, les champs ou le modèle changent ;
 * on n'y lit jamais rien : la description vit dans l'onglet Settings.
 */

import { parseWorkingDays } from '../model/calendar';
import { parseFields } from '../model/fields';
import { DESCRIPTION_KEY, README_LANG_KEY, README_SHEET, ReadmeLang, asText, buildReadme, readmeLang } from '../model/readme';
import { FIELDS_HEADERS, FIELDS_SHEET, PROJECT_WORKBOOK_PREFIX, SETTINGS_HEADERS, SETTINGS_SHEET, TAGS_HEADERS, TAGS_SHEET } from '../model/schema';
import { SCHEMA_VERSION } from '../model/upgrades';
import { readRows } from './sheets';

type Spreadsheet = GoogleAppsScript.Spreadsheet.Spreadsheet;

const WORKING_DAYS_KEY = 'workingDays';

function setting(ss: Spreadsheet, key: string): string {
  const row = readRows(ss, SETTINGS_SHEET, SETTINGS_HEADERS).find(r => String(r[0] || '').trim() === key);
  return row ? String(row[1] === undefined || row[1] === null ? '' : row[1]) : '';
}

export interface ProjectDescription {
  description: string;
  lang: ReadmeLang;
}

export function readDescription(ss: Spreadsheet): ProjectDescription {
  return { description: setting(ss, DESCRIPTION_KEY), lang: readmeLang(setting(ss, README_LANG_KEY)) };
}

/**
 * Réécrit l'onglet README. `project` donne le code et le nom du registre ;
 * sans lui (mise à niveau à l'ouverture), le code vient du nom du classeur.
 * À appeler avec le droit d'écrire.
 */
export function refreshReadme(ss: Spreadsheet, project?: { code: string; name: string }): void {
  const fileName = ss.getName();
  const code = project ? project.code : fileName.indexOf(PROJECT_WORKBOOK_PREFIX) === 0 ? fileName.slice(PROJECT_WORKBOOK_PREFIX.length) : fileName;
  const { description, lang } = readDescription(ss);
  const rows = buildReadme({
    code,
    name: project ? project.name : '',
    description,
    lang,
    generatedOn: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd'),
    schemaVersion: SCHEMA_VERSION,
    workingDays: parseWorkingDays(setting(ss, WORKING_DAYS_KEY)),
    fields: parseFields(readRows(ss, FIELDS_SHEET, FIELDS_HEADERS)),
    tags: readRows(ss, TAGS_SHEET, TAGS_HEADERS).map(r => String(r[1] || '').trim()).filter(Boolean)
  });
  let sheet = ss.getSheetByName(README_SHEET);
  if (!sheet) sheet = ss.insertSheet(README_SHEET, 0);
  else if (sheet.getIndex() !== 1) {
    ss.setActiveSheet(sheet);
    ss.moveActiveSheet(1);
  }
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, 2).setValues(rows.map(r => [asText(r.label), asText(r.text)]));
  sheet.getRange(1, 1, rows.length, 2).setWrap(true).setVerticalAlignment('top').setFontWeight('normal');
  rows.forEach((r, i) => { if (r.section) sheet!.getRange(i + 1, 1).setFontWeight('bold'); });
  sheet.setColumnWidth(1, 220);
  sheet.setColumnWidth(2, 720);
}
