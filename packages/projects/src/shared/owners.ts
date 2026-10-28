/**
 * Porteurs d'une action : des personnes (nom + email de l'annuaire) ou du
 * texte libre. Dans le Sheet, une personne avec email devient un vrai chip
 * « personne » Google Sheets (API Sheets, chipRuns) ; la colonne `owner`
 * garde aussi les noms en texte, `ownerPeople` la liste exacte (JSON).
 *
 * Les écritures ligne entière de SheetRepository (setValues) effacent les
 * chips : `syncOwnerChips` les remet à la lecture des actions, et reprend un
 * chip ajouté à la main dans le Sheet.
 */

import { Logger_ } from '@myassistant/core';

export interface OwnerPerson {
  name: string;
  email: string;
}

/** Nettoie la liste saisie : noms vides retirés, une personne par email (ou par nom sans email). */
export function cleanOwners(people: OwnerPerson[] | undefined): OwnerPerson[] {
  const seen = new Set<string>();
  const out: OwnerPerson[] = [];
  (people || []).forEach(p => {
    const name = String((p && p.name) || '').trim();
    const email = String((p && p.email) || '').trim();
    const key = (email || name).toLowerCase();
    if (!name && !email) return;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ name: name || email, email });
  });
  return out;
}

/** « Diana, Seb » → personnes sans email (ancienne saisie texte). */
export function ownersFromText(text: string): OwnerPerson[] {
  return String(text || '').split(/[,;]/).map(v => v.trim()).filter(Boolean).map(name => ({ name, email: '' }));
}

/** Personnes avec email présentes dans `after` mais pas dans `before`, sauf `self`. */
export function addedOwners(before: OwnerPerson[], after: OwnerPerson[], self: string): OwnerPerson[] {
  const key = (e: string) => String(e || '').trim().toLowerCase();
  const had = new Set(before.map(p => key(p.email)).filter(Boolean));
  const seen = new Set<string>();
  return after.filter(p => {
    const e = key(p.email);
    if (!e || e === key(self) || had.has(e) || seen.has(e)) return false;
    seen.add(e);
    return true;
  });
}

export function ownerText(people: OwnerPerson[]): string {
  return people.map(p => p.name).join(', ');
}

export interface ChipCell {
  text: string;
  runs: { startIndex: number; email: string }[];
}

/** Contenu de cellule : « @ » à la place de chaque personne avec email, nom en clair sinon. `null` si aucun email. */
export function chipCell(people: OwnerPerson[]): ChipCell | null {
  if (!people.some(p => p.email)) return null;
  let text = '';
  const runs: ChipCell['runs'] = [];
  people.forEach((p, i) => {
    if (i) text += ', ';
    if (p.email) {
      runs.push({ startIndex: text.length, email: p.email });
      text += '@';
    } else {
      text += p.name;
    }
  });
  return { text, runs };
}

export interface OwnerChipRow {
  id: string;
  people: OwnerPerson[];
  /** Emails des chips présents dans la cellule, dans l'ordre. */
  chipEmails: string[];
}

export interface OwnerChipPlan {
  /** Chips à (ré)écrire : effacés par une écriture texte. */
  write: { id: string; people: OwnerPerson[] }[];
  /** Chips posés à la main dans le Sheet : deviennent les porteurs de l'action. */
  adopt: { id: string; people: OwnerPerson[] }[];
}

const sameEmails = (a: string[], b: string[]) =>
  a.length === b.length && a.every((e, i) => e.toLowerCase() === b[i].toLowerCase());

export function planOwnerChips(rows: OwnerChipRow[]): OwnerChipPlan {
  const plan: OwnerChipPlan = { write: [], adopt: [] };
  rows.forEach(row => {
    const stored = row.people.filter(p => p.email).map(p => p.email);
    if (row.chipEmails.length) {
      if (sameEmails(stored, row.chipEmails)) return;
      const people = row.chipEmails.map(email =>
        row.people.find(p => p.email.toLowerCase() === email.toLowerCase()) || { name: email, email });
      plan.adopt.push({ id: row.id, people });
    } else if (stored.length) {
      plan.write.push({ id: row.id, people: row.people });
    }
  });
  return plan;
}

// --- Apps Script (Sheets avancé) ---------------------------------------------

interface OwnerColumn {
  sheetId: number;
  /** 0-based. */
  column: number;
  /** Ligne (1-based) de chaque id. */
  rows: Map<string, number>;
}

function locate(spreadsheetId: string, sheetName: string): OwnerColumn | null {
  const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return null;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(h => String(h).trim());
  const idCol = headers.indexOf('id');
  const ownerCol = headers.findIndex(h => ['owner', 'Owner/ Involved Persons', 'Owner'].indexOf(h) !== -1);
  if (idCol === -1 || ownerCol === -1) return null;
  const ids = sheet.getRange(2, idCol + 1, sheet.getLastRow() - 1, 1).getValues();
  const rows = new Map<string, number>();
  ids.forEach((r, i) => { if (r[0]) rows.set(String(r[0]), i + 2); });
  return { sheetId: sheet.getSheetId(), column: ownerCol, rows };
}

function columnLetter(index: number): string {
  let n = index + 1;
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

/** Écrit les chips des porteurs avec email ; une erreur (service Sheets absent…) est journalisée, pas levée. */
export function writeOwnerChips(spreadsheetId: string, sheetName: string, entries: { id: string; people: OwnerPerson[] }[]): void {
  const cells = entries.map(e => ({ id: e.id, cell: chipCell(e.people) })).filter(e => e.cell);
  if (!cells.length) return;
  try {
    const where = locate(spreadsheetId, sheetName);
    if (!where) return;
    const requests = cells.filter(c => where.rows.has(c.id)).map(c => {
      const row = where.rows.get(c.id)! - 1;
      return {
        updateCells: {
          range: { sheetId: where.sheetId, startRowIndex: row, endRowIndex: row + 1, startColumnIndex: where.column, endColumnIndex: where.column + 1 },
          rows: [{ values: [{
            userEnteredValue: { stringValue: c.cell!.text },
            chipRuns: c.cell!.runs.map(r => ({ startIndex: r.startIndex, chip: { personProperties: { email: r.email } } }))
          }] }],
          fields: 'userEnteredValue,chipRuns'
        }
      };
    });
    if (requests.length) Sheets.Spreadsheets!.batchUpdate({ requests } as GoogleAppsScript.Sheets.Schema.BatchUpdateSpreadsheetRequest, spreadsheetId);
  } catch (e) {
    Logger_.warn('backlog.owners', 'Chips porteurs non écrits', e instanceof Error ? e.message : String(e));
  }
}

/** Emails des chips « personne » de la colonne porteur, par id d'action ; `null` si illisible. */
export function readOwnerChipEmails(spreadsheetId: string, sheetName: string): Map<string, string[]> | null {
  try {
    const where = locate(spreadsheetId, sheetName);
    if (!where) return null;
    const letter = columnLetter(where.column);
    const res = Sheets.Spreadsheets!.get(spreadsheetId, {
      ranges: [`'${sheetName.replace(/'/g, "''")}'!${letter}2:${letter}`],
      fields: 'sheets.data.rowData.values.chipRuns'
    });
    const rowData = (((res.sheets || [])[0] || {}).data || [])[0]?.rowData || [];
    const byRow = new Map<number, string[]>();
    rowData.forEach((r, i) => {
      const value = (r.values || [])[0] as { chipRuns?: { chip?: { personProperties?: { email?: string } } }[] } | undefined;
      const emails = ((value && value.chipRuns) || []).map(c => c.chip?.personProperties?.email || '').filter(Boolean);
      if (emails.length) byRow.set(i + 2, emails);
    });
    const out = new Map<string, string[]>();
    where.rows.forEach((row, id) => out.set(id, byRow.get(row) || []));
    return out;
  } catch (e) {
    Logger_.warn('backlog.owners', 'Chips porteurs illisibles', e instanceof Error ? e.message : String(e));
    return null;
  }
}

const foldName = (value: string) => value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

/** Clé de recherche d'un nom (casse, accents et espaces ignorés). */
export function ownerNameKey(name: string): string {
  return foldName(String(name || ''));
}

/**
 * Personne de l'annuaire qui correspond sans ambiguïté à un nom saisi à la
 * main : un seul résultat, ou un seul dont le nom affiché est le même.
 * Sinon `null` : mieux vaut un nom sans email qu'un mauvais destinataire.
 */
export function pickDirectoryMatch(name: string, results: OwnerPerson[]): OwnerPerson | null {
  const withEmail = results.filter(p => p.email);
  if (withEmail.length === 1) return withEmail[0];
  const key = ownerNameKey(name);
  const same = withEmail.filter(p => ownerNameKey(p.name) === key);
  return same.length === 1 ? same[0] : null;
}

/** Porteurs dont l'email a été retrouvé ; une action sans changement n'apparaît pas. */
export function planOwnerResolution(
  actions: { id: string; people: OwnerPerson[] }[],
  found: Map<string, OwnerPerson>
): { id: string; people: OwnerPerson[] }[] {
  const out: { id: string; people: OwnerPerson[] }[] = [];
  actions.forEach(a => {
    let changed = false;
    const people = a.people.map(p => {
      if (p.email) return p;
      const match = found.get(ownerNameKey(p.name));
      if (!match) return p;
      changed = true;
      return { name: match.name, email: match.email };
    });
    if (changed) out.push({ id: a.id, people: cleanOwners(people) });
  });
  return out;
}

/** Noms sans email, une fois chacun (clé : `ownerNameKey`). */
export function ownersWithoutEmail(actions: { people: OwnerPerson[] }[]): string[] {
  const seen = new Map<string, string>();
  actions.forEach(a => a.people.forEach(p => {
    if (!p.email && p.name && !seen.has(ownerNameKey(p.name))) seen.set(ownerNameKey(p.name), p.name);
  }));
  return Array.from(seen.values());
}
