/**
 * Faux Apps Script en mémoire pour tester les services de `projects` de bout
 * en bout : classeurs, onglets, partages Drive, utilisateur connecté. Les
 * droits suivent Drive : ouvrir un classeur exige d'y avoir accès, écrire
 * exige d'en être éditeur — c'est ce qui porte les droits réels (D-030).
 * Réservé aux tests ; seuls les appels utilisés par les services existent.
 */

type Cell = unknown;

class FakeRange {
  constructor(private sheet: FakeSheet, private row: number, private col: number, private rows: number, private cols: number) {}
  getValues(): Cell[][] {
    const out: Cell[][] = [];
    for (let r = 0; r < this.rows; r++) {
      const line: Cell[] = [];
      for (let c = 0; c < this.cols; c++) {
        const v = (this.sheet.data[this.row - 1 + r] || [])[this.col - 1 + c];
        line.push(v === undefined ? '' : v);
      }
      out.push(line);
    }
    return out;
  }
  setValues(values: Cell[][]): FakeRange {
    this.sheet.book.assertCanWrite();
    if (values.length !== this.rows || values.some(v => v.length !== this.cols)) throw new Error('The number of rows or columns in the data does not match the range.');
    values.forEach((line, r) => {
      const target = (this.sheet.data[this.row - 1 + r] = this.sheet.data[this.row - 1 + r] || []);
      line.forEach((v, c) => { target[this.col - 1 + c] = v; });
    });
    return this;
  }
  clearContent(): FakeRange {
    this.sheet.book.assertCanWrite();
    for (let r = 0; r < this.rows; r++) {
      const line = this.sheet.data[this.row - 1 + r];
      if (line) for (let c = 0; c < this.cols; c++) line[this.col - 1 + c] = '';
    }
    this.sheet.trim();
    return this;
  }
  setFontWeight(): FakeRange { return this; }
}

class FakeSheet {
  data: Cell[][] = [];
  constructor(public book: FakeBook, private name: string) {}
  getName(): string { return this.name; }
  trim(): void {
    while (this.data.length && this.data[this.data.length - 1].every(v => v === '' || v === undefined)) this.data.pop();
  }
  getLastRow(): number { this.trim(); return this.data.length; }
  getLastColumn(): number { return this.data.reduce((m, r) => Math.max(m, r.length), 0); }
  getRange(row: number, col: number, rows = 1, cols = 1): FakeRange { return new FakeRange(this, row, col, rows, cols); }
  setFrozenRows(): void { /* sans effet */ }
  hidden = false;
  hideSheet(): void { this.hidden = true; }
}

export class FakeBook {
  sheets: FakeSheet[] = [];
  editors = new Set<string>();
  viewers = new Set<string>();
  parent = 'root';
  constructor(public gas: FakeGas, public id: string, public name: string, public owner: string) {
    this.sheets.push(new FakeSheet(this, 'Sheet1'));
  }
  canRead(email: string): boolean { return email === this.owner || this.editors.has(email) || this.viewers.has(email); }
  canWrite(email: string): boolean { return email === this.owner || this.editors.has(email); }
  assertCanWrite(): void {
    if (!this.canWrite(this.gas.user)) throw new Error(`You do not have permission to edit "${this.name}".`);
  }
  // API Spreadsheet
  getId(): string { return this.id; }
  getName(): string { return this.name; }
  getUrl(): string { return 'https://docs.google.com/spreadsheets/d/' + this.id; }
  getSheetByName(name: string): FakeSheet | null { return this.sheets.find(s => s.getName() === name) || null; }
  getSheets(): FakeSheet[] { return this.sheets.slice(); }
  insertSheet(name: string): FakeSheet {
    this.assertCanWrite();
    const sheet = new FakeSheet(this, name);
    this.sheets.push(sheet);
    return sheet;
  }
  deleteSheet(sheet: FakeSheet): void { this.assertCanWrite(); this.sheets = this.sheets.filter(s => s !== sheet); }
}

export class FakeGas {
  user = '';
  books = new Map<string, FakeBook>();
  properties: Record<string, string> = {};
  private seq = 0;

  as(email: string): this { this.user = email; return this; }

  book(id: string): FakeBook {
    const b = this.books.get(id);
    if (!b) throw new Error('Unknown file ' + id);
    return b;
  }

  createBook(name: string, owner = this.user): FakeBook {
    const id = 'wb' + ++this.seq;
    const b = new FakeBook(this, id, name, owner);
    this.books.set(id, b);
    return b;
  }

  /** Installe les globals Apps Script sur globalThis. */
  install(): void {
    const gas = this;
    const g = globalThis as Record<string, unknown>;
    const open = (id: string): FakeBook => {
      const b = gas.books.get(id);
      if (!b || !b.canRead(gas.user)) throw new Error('You do not have permission to access the requested document.');
      return b;
    };
    g.SpreadsheetApp = { openById: open, create: (name: string) => gas.createBook(name) };
    g.DriveApp = {
      getFileById: (id: string) => {
        const b = open(id);
        const share = (fn: () => void) => {
          if (!b.canWrite(gas.user)) throw new Error('Access denied: DriveApp.');
          fn();
        };
        return {
          getParents: () => {
            let done = false;
            return { hasNext: () => !done, next: () => { done = true; return { id: b.parent }; } };
          },
          moveTo: (folder: { id: string }) => { b.parent = folder.id; },
          addEditor: (e: string) => share(() => { b.viewers.delete(e); b.editors.add(e); }),
          addViewer: (e: string) => share(() => { if (!b.editors.has(e)) b.viewers.add(e); }),
          removeEditor: (e: string) => share(() => { b.editors.delete(e); }),
          removeViewer: (e: string) => share(() => { b.viewers.delete(e); })
        };
      }
    };
    g.Session = { getActiveUser: () => ({ getEmail: () => gas.user }), getScriptTimeZone: () => 'Europe/Paris' };
    g.LockService = { getScriptLock: () => ({ waitLock: () => undefined, releaseLock: () => undefined }) };
    const caches: Record<string, Record<string, string>> = {};
    g.CacheService = {
      getUserCache: () => {
        const c = (caches[gas.user] = caches[gas.user] || {});
        return { get: (k: string) => c[k] || null, put: (k: string, v: string) => { c[k] = v; }, remove: (k: string) => { delete c[k]; } };
      }
    };
    g.PropertiesService = {
      getScriptProperties: () => ({
        getProperty: (k: string) => (k in gas.properties ? gas.properties[k] : null),
        setProperty: (k: string, v: string) => { gas.properties[k] = v; },
        getProperties: () => ({ ...gas.properties })
      })
    };
    let uuid = 0;
    const U = (g.Utilities = (g.Utilities || {}) as Record<string, unknown>);
    U.getUuid = () => (++uuid).toString(16).padStart(8, '0') + '-0000-4000-8000-000000000000';
    U.formatDate = (d: Date) => d.toISOString().slice(0, 10);
  }
}
