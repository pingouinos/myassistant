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
    this.sheet.book.gas.sheetCalls++;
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
  setWrap(): FakeRange { return this; }
  setVerticalAlignment(): FakeRange { return this; }
  setNumberFormat(): FakeRange { return this; }
  getNumberFormats(): string[][] { return this.getValues().map(r => r.map(() => '')); }
  setNumberFormats(): FakeRange { this.sheet.book.assertCanWrite(); return this; }
}

class FakeSheet {
  data: Cell[][] = [];
  constructor(public book: FakeBook, private name: string) {}
  getName(): string { return this.name; }
  trim(): void {
    while (this.data.length && this.data[this.data.length - 1].every(v => v === '' || v === undefined)) this.data.pop();
  }
  getLastRow(): number { this.book.gas.sheetCalls++; this.trim(); return this.data.length; }
  getLastColumn(): number { this.book.gas.sheetCalls++; return this.width(); }
  private width(): number { return this.data.reduce((m, r) => Math.max(m, r.length), 0); }
  /** Comme Apps Script : une plage de A1 à la dernière cellule remplie (A1 seule si l'onglet est vide). */
  getDataRange(): FakeRange { this.book.gas.sheetCalls++; this.trim(); return new FakeRange(this, 1, 1, Math.max(1, this.data.length), Math.max(1, this.width())); }
  getRange(row: number, col: number, rows = 1, cols = 1): FakeRange { return new FakeRange(this, row, col, rows, cols); }
  setFrozenRows(): void { /* sans effet */ }
  hidden = false;
  hideSheet(): void { this.hidden = true; }
  isSheetHidden(): boolean { return this.hidden; }
  getIndex(): number { return this.book.sheets.indexOf(this) + 1; }
  setColumnWidth(): FakeSheet { return this; }
  clearContents(): FakeSheet { this.book.assertCanWrite(); this.data = []; return this; }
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
  getSheetByName(name: string): FakeSheet | null { this.gas.sheetCalls++; return this.sheets.find(s => s.getName() === name) || null; }
  getSheets(): FakeSheet[] { return this.sheets.slice(); }
  insertSheet(name: string, index?: number): FakeSheet {
    this.assertCanWrite();
    const sheet = new FakeSheet(this, name);
    if (index === undefined) this.sheets.push(sheet);
    else this.sheets.splice(index, 0, sheet);
    return sheet;
  }
  private active: FakeSheet | null = null;
  setActiveSheet(sheet: FakeSheet): FakeSheet { this.active = sheet; return sheet; }
  /** Position à partir de 1, comme Apps Script. */
  moveActiveSheet(pos: number): void {
    this.assertCanWrite();
    const sheet = this.active || this.sheets[0];
    this.sheets = this.sheets.filter(s => s !== sheet);
    this.sheets.splice(pos - 1, 0, sheet);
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
  minutes?: number;
  /** Déclencheur quotidien : heure de passage. */
  hour?: number;
}

/** Un dossier Drive (sans droits propres : les tests n'en ont pas besoin). */
export interface FakeFolder {
  id: string;
  name: string;
  parent: string;
  description: string;
  trashed: boolean;
}

/** Un fichier Drive qui n'est pas un classeur (manifeste d'une sauvegarde). */
export interface FakeFile {
  id: string;
  name: string;
  parent: string;
  content: string;
}

export class FakeGas {
  user = '';
  books = new Map<string, FakeBook>();
  properties: Record<string, string> = {};
  /** Listes Google Tasks de chaque compte : l'API ne voit que celles du compte courant. */
  taskLists = new Map<string, FakeTaskList[]>();
  /** Déclencheurs de chaque compte : getProjectTriggers ne voit que ceux du compte courant. */
  triggers = new Map<string, FakeTrigger[]>();
  folders = new Map<string, FakeFolder>();
  files: FakeFile[] = [];
  private seq = 0;
  /** Millisecondes passées dans Utilities.sleep (attente d'un verrou). */
  slept = 0;
  /** E-mails partis par MailApp (invitations de l'app). */
  mails: Array<{ from: string; to: string; subject: string; body: string; htmlBody?: string }> = [];
  /** E-mails de partage que Google aurait envoyés (DriveApp addEditor / addViewer). */
  googleShareMails: string[] = [];
  /** Service avancé Drive ajouté dans l'éditeur ? */
  driveService = true;
  /** Utilisateurs pour qui SpreadsheetApp refuse tout (autorisation Sheets non accordée). */
  sheetsUnauthorized = new Set<string>();
  /** Utilisateurs qui n'ont pas accordé l'envoi d'e-mails (scope script.send_mail). */
  mailUnauthorized = new Set<string>();
  /** Le projet Apps Script, un fichier Drive comme un autre (voir `deployedBy`). */
  scriptId = '';
  /** Cache du script, partagé par tous les comptes (vider = attendre qu'il expire). */
  scriptCache: Record<string, string> = {};
  /** Appels à Google Sheets qui font un aller-retour (ouvrir, chercher un onglet, mesurer, lire) : la mesure des performances. */
  sheetCalls = 0;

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

  /** Change de compte : comme un nouvel appel au serveur, les classeurs déjà ouverts sont oubliés (core openSpreadsheet). */
  as(email: string): this {
    this.user = email;
    const g = globalThis as Record<string, unknown>;
    if (g.SpreadsheetApp) g.SpreadsheetApp = { ...(g.SpreadsheetApp as object) };
    return this;
  }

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

  /** Un dossier, créé à la volée pour les ID déjà cités comme parents (« root », dossier partagé…). */
  folder(id: string): FakeFolder {
    let f = this.folders.get(id);
    if (!f) {
      f = { id, name: id, parent: '', description: '', trashed: false };
      this.folders.set(id, f);
    }
    return f;
  }

  createFolder(name: string, parent: string): FakeFolder {
    const f: FakeFolder = { id: 'folder' + String(++this.seq).padStart(8, '0'), name, parent, description: '', trashed: false };
    this.folders.set(f.id, f);
    return f;
  }

  /** Copie d'un classeur (onglets et valeurs), propriété du compte courant, rangée dans `parent`. */
  copyBook(source: FakeBook, name: string, parent: string): FakeBook {
    const b = this.createBook(name);
    b.parent = parent;
    b.sheets = source.sheets.map(sh => {
      const copy = new FakeSheet(b, sh.getName());
      copy.data = sh.data.map(r => r.slice());
      copy.hidden = sh.hidden;
      return copy;
    });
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
    g.SpreadsheetApp = {
      openById: (id: string) => {
        if (gas.sheetsUnauthorized.has(gas.user)) throw new Error('You do not have permission to call SpreadsheetApp.openById. Required permissions: https://www.googleapis.com/auth/spreadsheets');
        gas.sheetCalls++;
        return open(id);
      },
      create: (name: string) => gas.createBook(name) };
    g.Logger = { log: () => undefined };
    const Permission = { OWNER: 'OWNER', ORGANIZER: 'ORGANIZER', FILE_ORGANIZER: 'FILE_ORGANIZER', EDIT: 'EDIT', VIEW: 'VIEW', NONE: 'NONE' };
    const Access = { PRIVATE: 'PRIVATE', DOMAIN_WITH_LINK: 'DOMAIN_WITH_LINK', DOMAIN: 'DOMAIN', ANYONE_WITH_LINK: 'ANYONE_WITH_LINK' };
    const iterator = <T>(items: T[]) => {
      let i = 0;
      return { hasNext: () => i < items.length, next: () => items[i++] };
    };
    const folderView = (f: FakeFolder): Record<string, unknown> => ({
      getId: () => f.id,
      getName: () => f.name,
      getUrl: () => 'https://drive.google.com/drive/folders/' + f.id,
      isTrashed: () => f.trashed,
      setTrashed: (v: boolean) => { f.trashed = v; },
      getDescription: () => f.description,
      setDescription: (d: string) => { f.description = d; },
      createFolder: (name: string) => folderView(gas.createFolder(name, f.id)),
      getFolders: () => iterator(Array.from(gas.folders.values()).filter(x => x.parent === f.id).map(folderView)),
      getFoldersByName: (name: string) => iterator(Array.from(gas.folders.values()).filter(x => x.parent === f.id && x.name === name).map(folderView)),
      createFile: (name: string, content: string) => {
        const file = { id: 'file' + ++gas.seq, name, parent: f.id, content };
        gas.files.push(file);
        return { getId: () => file.id };
      },
      getFilesByName: (name: string) => iterator(gas.files.filter(x => x.parent === f.id && x.name === name)
        .map(x => ({ getBlob: () => ({ getDataAsString: () => x.content }) })))
    });
    g.DriveApp = {
      Permission,
      Access,
      getRootFolder: () => folderView(gas.folder('root')),
      getFolderById: (id: string) => {
        if (!gas.folders.has(id) && !Array.from(gas.books.values()).some(b => b.parent === id)) throw new Error('No item with the given ID could be found.');
        return folderView(gas.folder(id));
      },
      getFileById: (id: string) => {
        const b = open(id);
        const share = (fn: () => void) => {
          if (!b.canWrite(gas.user)) throw new Error('Access denied: DriveApp.');
          fn();
        };
        return {
          getParents: () => iterator([folderView(gas.folder(b.parent))]),
          getName: () => b.name,
          getUrl: () => b.getUrl(),
          makeCopy: (name: string, folder: { getId: () => string }) => {
            const copy = gas.copyBook(b, name, folder.getId());
            return { getId: () => copy.id, getUrl: () => copy.getUrl(), getName: () => copy.name };
          },
          getAccess: (e: string) => e === b.owner ? Permission.OWNER : b.editors.has(e) ? Permission.EDIT : b.viewers.has(e) ? Permission.VIEW : Permission.NONE,
          moveTo: (folder: { getId: () => string }) => { b.parent = folder.getId(); },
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
      // Consentement partiel : l'envoi d'e-mails et l'accès aux classeurs se refusent séparément.
      getAuthorizationInfo: (_mode: unknown, scopes?: string[]) => {
        const asks = (part: string) => !scopes || scopes.some(s => s.indexOf(part) >= 0);
        const missing = (asks('send_mail') && gas.mailUnauthorized.has(gas.user))
          || ((asks('spreadsheets') || asks('auth/drive')) && gas.sheetsUnauthorized.has(gas.user));
        return {
          getAuthorizationStatus: () => (missing ? 'REQUIRED' : 'NOT_REQUIRED'),
          getAuthorizationUrl: () => (missing ? 'https://script.google.com/macros/s/APP/auth' : null)
        };
      },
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
          }),
          everyDays: () => ({
            atHour: (hour: number) => ({
              create: () => {
                const t = { id: 'trg' + ++gas.seq, handler, hour };
                own().push(t);
                return view(t);
              }
            })
          })
        })
      })
    };
    g.LockService = { getScriptLock: () => ({ waitLock: () => undefined, tryLock: () => true, releaseLock: () => undefined }) };
    const caches: Record<string, Record<string, string>> = {};
    const scriptCache = this.scriptCache;
    g.CacheService = {
      getScriptCache: () => ({
        get: (k: string) => scriptCache[k] || null,
        getAll: (keys: string[]) => {
          const out: Record<string, string> = {};
          keys.forEach(k => { if (scriptCache[k]) out[k] = scriptCache[k]; });
          return out;
        },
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
        deleteProperty: (k: string) => { delete gas.properties[k]; },
        getProperties: () => ({ ...gas.properties })
      })
    };
    let uuid = 0;
    const U = (g.Utilities = (g.Utilities || {}) as Record<string, unknown>);
    U.getUuid = () => (++uuid).toString(16).padStart(8, '0') + '-0000-4000-8000-000000000000';
    // Dans le fuseau de la machine, comme les dates du faux Sheets (asSheetsStores) :
    // le fuseau du script et celui des classeurs sont le même, comme en vrai.
    // `u` jour de la semaine (1 = lundi), `H` heure, sinon la date (et l'heure).
    const p2 = (n: number) => String(n).padStart(2, '0');
    U.formatDate = (d: Date, _tz: string, format: string) => {
      if (format === 'u') return String(d.getDay() || 7);
      if (format === 'H') return String(d.getHours());
      const day = `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
      const hm = `${p2(d.getHours())}:${p2(d.getMinutes())}`;
      if (format === 'yyyy-MM-dd HH:mm') return `${day} ${hm}`;
      if (format === "yyyy-MM-dd'T'HH:mm:ss") return `${day}T${hm}:${p2(d.getSeconds())}`;
      return day;
    };
    U.sleep = (ms: number) => { gas.slept += ms; };
  }
}
