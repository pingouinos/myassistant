/**
 * Faux Apps Script en mémoire pour tester les services de `projects` de bout
 * en bout : classeurs, onglets, partages Drive, utilisateur connecté. Les
 * droits suivent Drive : ouvrir un classeur exige d'y avoir accès, écrire
 * exige d'en être éditeur — c'est ce qui porte les droits réels (D-030).
 * Réservé aux tests ; seuls les appels utilisés par les services existent.
 */

type Cell = unknown;

/** Comme Google Sheets : un texte « 2026-12-22 » écrit dans une cellule y devient une date. */
function asSheetsStores(v: Cell): Cell {
  const m = typeof v === 'string' ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(v) : null;
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : v;
}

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
      line.forEach((v, c) => { target[this.col - 1 + c] = asSheetsStores(v); });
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
  setNumberFormat(): FakeRange { return this; }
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
  /** Accès général « domaine avec le lien », en lecture (tous les comptes de test sont du domaine). */
  domainRead = false;
  parent = 'root';
  constructor(public gas: FakeGas, public id: string, public name: string, public owner: string) {
    this.sheets.push(new FakeSheet(this, 'Sheet1'));
  }
  canRead(email: string): boolean { return email === this.owner || this.editors.has(email) || this.viewers.has(email) || this.domainRead; }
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

/** Une tâche du faux service avancé `Tasks`, telle que l'API la renvoie. */
export interface FakeGTask {
  id: string;
  title: string;
  notes?: string;
  due?: string;
  status: 'needsAction' | 'completed';
  completed?: string | null;
  updated: string;
  deleted?: boolean;
  links?: Array<{ type: string; link: string }>;
  webViewLink?: string;
}

export interface FakeTaskList {
  id: string;
  title: string;
  items: FakeGTask[];
}

export interface FakeTrigger {
  id: string;
  handler: string;
  minutes: number;
}

export class FakeGas {
  user = '';
  books = new Map<string, FakeBook>();
  properties: Record<string, string> = {};
  /** Listes Google Tasks de chaque compte : l'API ne voit que celles du compte courant. */
  taskLists = new Map<string, FakeTaskList[]>();
  /** Déclencheurs de chaque compte : getProjectTriggers ne voit que ceux du compte courant. */
  triggers = new Map<string, FakeTrigger[]>();
  private seq = 0;
  /** Millisecondes passées dans Utilities.sleep (attente d'un verrou). */
  slept = 0;
  /** E-mails partis par MailApp (invitations de l'app). */
  mails: Array<{ from: string; to: string; subject: string; body: string; htmlBody?: string }> = [];
  /** E-mails de partage que Google aurait envoyés (DriveApp addEditor / addViewer). */
  googleShareMails: string[] = [];
  /** Service avancé Drive ajouté dans l'éditeur ? */
  driveService = true;
  /** Utilisateurs qui n'ont pas accordé l'envoi d'e-mails (scope script.send_mail). */
  mailUnauthorized = new Set<string>();
  /** Le projet Apps Script, un fichier Drive comme un autre (voir `deployedBy`). */
  scriptId = '';

  addTaskList(owner: string, title: string): FakeTaskList {
    const list: FakeTaskList = { id: 'L' + ++this.seq, title, items: [] };
    this.taskLists.set(owner, (this.taskLists.get(owner) || []).concat([list]));
    return list;
  }

  addGTask(list: FakeTaskList, fields: Partial<FakeGTask> & { title: string }): FakeGTask {
    const id = 'G' + ++this.seq;
    const task: FakeGTask = { status: 'needsAction', updated: new Date().toISOString(), webViewLink: 'https://tasks.google.com/task/' + id, ...fields, id };
    list.items.push(task);
    return task;
  }

  gtask(owner: string, id: string): FakeGTask | undefined {
    for (const l of this.taskLists.get(owner) || []) {
      const t = l.items.find(x => x.id === id);
      if (t) return t;
    }
    return undefined;
  }

  as(email: string): this { this.user = email; return this; }

  /** Crée le fichier du projet Apps Script : son propriétaire est celui qui l'a déployé. */
  deployedBy(owner: string): FakeBook {
    const b = this.createBook('MyAssistant-Projects', owner);
    this.scriptId = b.id;
    return b;
  }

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
    const Permission = { OWNER: 'OWNER', ORGANIZER: 'ORGANIZER', FILE_ORGANIZER: 'FILE_ORGANIZER', EDIT: 'EDIT', VIEW: 'VIEW', NONE: 'NONE' };
    const Access = { PRIVATE: 'PRIVATE', DOMAIN_WITH_LINK: 'DOMAIN_WITH_LINK', DOMAIN: 'DOMAIN', ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' };
    g.DriveApp = {
      Permission,
      Access,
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
          getAccess: (e: string) => e === b.owner ? Permission.OWNER : b.editors.has(e) ? Permission.EDIT : b.viewers.has(e) ? Permission.VIEW : Permission.NONE,
          moveTo: (folder: { id: string }) => { b.parent = folder.id; },
          addEditor: (e: string) => share(() => { b.viewers.delete(e); b.editors.add(e); gas.googleShareMails.push(e); }),
          addViewer: (e: string) => share(() => { if (!b.editors.has(e)) b.viewers.add(e); gas.googleShareMails.push(e); }),
          removeEditor: (e: string) => share(() => { b.editors.delete(e); }),
          removeViewer: (e: string) => share(() => { b.viewers.delete(e); }),
          setSharing: (access: string, permission: string) => share(() => {
            b.domainRead = access === Access.DOMAIN_WITH_LINK && permission === Permission.VIEW;
          })
        };
      }
    };
    g.Drive = gas.driveService ? {
      Permissions: {
        create: (res: { role: string; emailAddress: string }, fileId: string, opts: { sendNotificationEmail: boolean }) => {
          const b = open(fileId);
          if (!b.canWrite(gas.user)) throw new Error('Access denied: Drive.');
          if (res.role === 'writer') { b.viewers.delete(res.emailAddress); b.editors.add(res.emailAddress); }
          else if (!b.editors.has(res.emailAddress)) b.viewers.add(res.emailAddress);
          if (opts.sendNotificationEmail !== false) gas.googleShareMails.push(res.emailAddress);
          return { id: 'perm' + ++gas.seq };
        }
      }
    } : undefined;
    g.MailApp = {
      sendEmail: (m: { to: string; subject: string; body: string; htmlBody?: string }) => {
        if (gas.mailUnauthorized.has(gas.user)) {
          throw new Error('Vous n\'êtes pas autorisé à appeler MailApp.sendEmail. Autorisations requises : https://www.googleapis.com/auth/script.send_mail');
        }
        gas.mails.push({ from: gas.user, ...m });
      }
    };
    g.Session = {
      getActiveUser: () => ({ getEmail: () => gas.user }),
      getEffectiveUser: () => ({ getEmail: () => gas.user }),
      getScriptTimeZone: () => 'Europe/Paris'
    };
    const listOf = (listId: string): FakeTaskList => {
      const list = (gas.taskLists.get(gas.user) || []).find(l => l.id === listId);
      if (!list) throw new Error('API call to tasks.tasks failed with error: Not Found');
      return list;
    };
    const taskOf = (listId: string, taskId: string): FakeGTask => {
      const task = listOf(listId).items.find(t => t.id === taskId && !t.deleted);
      if (!task) throw new Error('API call to tasks.tasks failed with error: Not Found');
      return task;
    };
    const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
    g.Tasks = {
      Tasklists: {
        list: () => ({ items: (gas.taskLists.get(gas.user) || []).map(l => ({ id: l.id, title: l.title })) }),
        insert: (resource: { title: string }) => {
          const l = gas.addTaskList(gas.user, resource.title);
          return { id: l.id, title: l.title };
        }
      },
      Tasks: {
        list: (listId: string, options: { showCompleted?: boolean } = {}) => ({
          items: listOf(listId).items.filter(t => options.showCompleted !== false || t.status !== 'completed').map(copy)
        }),
        insert: (resource: Partial<FakeGTask>, listId: string) => copy(gas.addGTask(listOf(listId), { ...resource, title: resource.title || '' })),
        patch: (resource: Partial<FakeGTask>, listId: string, taskId: string) => {
          const task = taskOf(listId, taskId);
          Object.assign(task, resource, { updated: new Date().toISOString() });
          if (resource.status === 'completed' && !task.completed) task.completed = task.updated;
          return copy(task);
        },
        remove: (listId: string, taskId: string) => {
          taskOf(listId, taskId).deleted = true;
        }
      }
    };
    const own = (): FakeTrigger[] => {
      if (!gas.triggers.has(gas.user)) gas.triggers.set(gas.user, []);
      return gas.triggers.get(gas.user) as FakeTrigger[];
    };
    const view = (t: FakeTrigger) => ({ getHandlerFunction: () => t.handler, getUniqueId: () => t.id });
    g.ScriptApp = {
      getScriptId: () => gas.scriptId,
      AuthMode: { FULL: 'FULL' },
      AuthorizationStatus: { REQUIRED: 'REQUIRED', NOT_REQUIRED: 'NOT_REQUIRED' },
      getAuthorizationInfo: () => ({
        getAuthorizationStatus: () => (gas.mailUnauthorized.has(gas.user) ? 'REQUIRED' : 'NOT_REQUIRED'),
        getAuthorizationUrl: () => (gas.mailUnauthorized.has(gas.user) ? 'https://script.google.com/macros/s/APP/auth' : null)
      }),
      getService: () => ({ getUrl: () => 'https://script.google.com/macros/s/APP/exec' }),
      getProjectTriggers: () => own().map(view),
      deleteTrigger: (t: { getUniqueId: () => string }) => {
        gas.triggers.set(gas.user, own().filter(x => x.id !== t.getUniqueId()));
      },
      newTrigger: (handler: string) => ({
        timeBased: () => ({
          everyMinutes: (minutes: number) => ({
            create: () => {
              const t = { id: 'trg' + ++gas.seq, handler, minutes };
              own().push(t);
              return view(t);
            }
          })
        })
      })
    };
    g.LockService = { getScriptLock: () => ({ waitLock: () => undefined, tryLock: () => true, releaseLock: () => undefined }) };
    const caches: Record<string, Record<string, string>> = {};
    const scriptCache: Record<string, string> = {};
    g.CacheService = {
      getScriptCache: () => ({
        get: (k: string) => scriptCache[k] || null,
        put: (k: string, v: string) => { scriptCache[k] = v; },
        remove: (k: string) => { delete scriptCache[k]; }
      }),
      getUserCache: () => {
        const c = (caches[gas.user] = caches[gas.user] || {});
        return { get: (k: string) => c[k] || null, put: (k: string, v: string) => { c[k] = v; }, remove: (k: string) => { delete c[k]; } };
      }
    };
    const userProps: Record<string, Record<string, string>> = {};
    g.PropertiesService = {
      getUserProperties: () => {
        const p = (userProps[gas.user] = userProps[gas.user] || {});
        return { getProperty: (k: string) => (k in p ? p[k] : null), setProperty: (k: string, v: string) => { p[k] = v; } };
      },
      getScriptProperties: () => ({
        getProperty: (k: string) => (k in gas.properties ? gas.properties[k] : null),
        setProperty: (k: string, v: string) => { gas.properties[k] = v; },
        getProperties: () => ({ ...gas.properties })
      })
    };
    let uuid = 0;
    const U = (g.Utilities = (g.Utilities || {}) as Record<string, unknown>);
    U.getUuid = () => (++uuid).toString(16).padStart(8, '0') + '-0000-4000-8000-000000000000';
    // En UTC : `u` jour de la semaine (1 = lundi), `H` heure, sinon la date.
    U.formatDate = (d: Date, _tz: string, format: string) =>
      format === 'u' ? String(d.getUTCDay() || 7) : format === 'H' ? String(d.getUTCHours()) : d.toISOString().slice(0, 10);
    U.sleep = (ms: number) => { gas.slept += ms; };
  }
}
