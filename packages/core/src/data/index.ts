/**
 * Accès Sheets générique (ARCHITECTURE.md §4.2). Règle d'or #2 : aucun
 * accès direct à `SpreadsheetApp` hors de ce fichier — toute lecture/
 * écriture métier passe par un `SheetRepository`.
 *
 * Mapping par nom d'en-tête, jamais par index (une colonne réordonnée ne
 * doit jamais silencieusement mélanger deux champs). `updateMany` calcule
 * la plage minimale englobante des lignes touchées et n'effectue qu'un
 * seul `setValues()`, même pour un lot de correctifs dispersés.
 */

import { SchemaError, ValidationError } from '../errors';

export interface Entity {
  id: string;
  createdAt: string;
  updatedAt: string;
  status?: 'active' | 'deleted';
}

export type FieldType = 'string' | 'number' | 'boolean' | 'date' | 'stringArray' | 'json';

export interface FieldSchema {
  /** En-tête exact de la colonne dans la feuille. */
  column: string;
  type: FieldType;
  /** Autres en-têtes acceptés (insensible à la casse) si `column` est absent — pour une feuille saisie à la main avec ses propres libellés. */
  aliases?: string[];
  /** Si ni `column` ni un alias n'existent, ajoute `column` à droite des en-têtes au lieu de lever une SchemaError. */
  autoCreate?: boolean;
  /** Colonne facultative : absente, le champ reste vide au lieu de lever une SchemaError, et elle n'est jamais créée (ni ici, ni à l'installation). */
  optional?: boolean;
}

export type Schema<T> = { [K in keyof T]: FieldSchema };

/** En-têtes de colonnes d'un `Schema<T>`, dans l'ordre de déclaration — pour poser une ligne 1 sans dupliquer la liste à la main (voir ensureWorkbook). */
export function schemaColumns(schema: Record<string, { column: string; optional?: boolean }>): string[] {
  return Object.values(schema).filter(f => !f.optional).map(f => f.column);
}

// ---------------------------------------------------------------------------
// Partitions physiques par module écrivain (DECISIONS.md D-015).
//
// `PropertiesService` et `LockService` sont cloisonnés par projet Apps
// Script : trois projets standalone, trois verrous mutuellement aveugles.
// Deux d'entre eux ne peuvent donc pas enchaîner `getLastRow() → append`
// sur la même feuille sans risquer d'écraser la ligne de l'autre — et un
// identifiant dérivé du contenu (D-003) n'y change rien, il garantit
// l'idempotence logique, pas l'ordonnancement de deux écritures.
//
// D'où : une feuille physique par écrivain (`LINKS_RAG`, `LINKS_BACKLOG`,
// ...), chacune avec un seul projet écrivain donc un verrou suffisant, et
// des façades (`LinkGraph`, `EntityLabels`) qui exposent l'union. Les
// appelants ne manipulent jamais les noms physiques.
// ---------------------------------------------------------------------------

export const MODULE_WRITERS = ['rag', 'backlog', 'planner'] as const;

export type ModuleWriter = typeof MODULE_WRITERS[number];

/** `LINKS` + `backlog` → `LINKS_BACKLOG`. Un seul endroit construit ces noms. */
export function partitionSheetName(base: string, writer: ModuleWriter): string {
  return `${base}_${writer.toUpperCase()}`;
}

/**
 * Union de partitions, dédupliquée par identifiant dérivé — cœur pur,
 * testable hors GAS.
 *
 * Deux subtilités qui ne sont pas cosmétiques :
 *
 * 1. Les groupes sont lus **`includeDeleted`**, et le filtrage des
 *    `deleted` n'a lieu qu'ici, après déduplication. Sinon une arête
 *    soft-deletée dans une partition laisserait réapparaître son jumeau
 *    encore actif dans une autre (typiquement la feuille `LINKS` héritée) :
 *    un `unlink` semblerait ne pas prendre.
 * 2. La première occurrence gagne, d'où l'ordre des groupes passé par
 *    l'appelant : partitions d'abord, feuille héritée en dernier.
 */
export function mergePartitionRows<T extends Entity>(groups: T[][]): T[] {
  const byId = new Map<string, T>();
  groups.forEach(rows => {
    rows.forEach(row => {
      if (!byId.has(row.id)) byId.set(row.id, row);
    });
  });
  return Array.from(byId.values()).filter(row => row.status !== 'deleted');
}

/**
 * Filtre une liste de noms d'onglets sur ceux qui existent réellement, en
 * un seul `openById`. Permet à une façade de lire l'union sans exiger que
 * les trois partitions soient déjà créées (un module qui n'a jamais écrit
 * n'a pas de feuille), tout en laissant une `SchemaError` remonter si une
 * feuille existante a de mauvais en-têtes — ce qu'un simple try/catch
 * autour de la lecture masquerait.
 */
export function existingSheetNames(spreadsheetId: string, candidates: string[]): string[] {
  const present = new Set(SpreadsheetApp.openById(spreadsheetId).getSheets().map(sheet => sheet.getName()));
  return candidates.filter(name => present.has(name));
}

/** État d'un onglet attendu, tel que le rapporte `describeSheets` (bouton « Vérifier l'installation »). */
export interface SheetCheck {
  sheet: string;
  status: 'ok' | 'missing' | 'columns';
  /** En-têtes attendus absents de la ligne 1 — vide sauf pour `columns`. */
  missingColumns: string[];
  rows: number;
}

/** Cœur pur de `describeSheets` — testable hors GAS. `actualHeaders` null = onglet absent. */
export function checkSheetHeaders(sheet: string, expected: string[], actualHeaders: string[] | null, rows = 0): SheetCheck {
  if (actualHeaders === null) return { sheet, status: 'missing', missingColumns: [], rows: 0 };
  const present = new Set(actualHeaders.map(h => String(h || '').trim()));
  const missingColumns = expected.filter(column => !present.has(column));
  return { sheet, status: missingColumns.length ? 'columns' : 'ok', missingColumns, rows };
}

/** Compare chaque onglet attendu (nom + en-têtes) au classeur réel, sans rien modifier. */
export function describeSheets(spreadsheetId: string, sheets: Array<[string, string[]]>): SheetCheck[] {
  const ss = SpreadsheetApp.openById(spreadsheetId);
  return sheets.map(([name, expected]) => {
    const sheet = ss.getSheetByName(name);
    if (!sheet) return checkSheetHeaders(name, expected, null);
    const lastCol = sheet.getLastColumn();
    const headers = lastCol ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '')) : [];
    return checkSheetHeaders(name, expected, headers, Math.max(sheet.getLastRow() - 1, 0));
  });
}

/**
 * Lecture brute d'un onglet tel qu'affiché (`getDisplayValues` : dates et
 * nombres déjà formatés comme à l'écran) — pour importer un classeur au
 * format libre, dont on ne connaît pas le schéma. Prend `preferredSheet`
 * s'il existe, sinon le premier onglet.
 */
export function readSheetDisplayRows(spreadsheetId: string, preferredSheet: string): { sheet: string; headers: string[]; rows: string[][] } {
  const ss = SpreadsheetApp.openById(spreadsheetId);
  const sheet = ss.getSheetByName(preferredSheet) || ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 1 || lastCol < 1) return { sheet: sheet.getName(), headers: [], rows: [] };
  const values = sheet.getRange(1, 1, lastRow, lastCol).getDisplayValues();
  return { sheet: sheet.getName(), headers: values[0], rows: values.slice(1) };
}

/**
 * Recopie l'onglet `sheetName` de `sourceId` vers `targetId`, seulement si
 * la cible n'a encore aucune donnée (absente, ou réduite à sa ligne
 * d'en-têtes) — jamais d'écrasement. La source n'est jamais modifiée :
 * c'est ce qui permet de revenir à l'ancien découpage en vidant
 * `DATA_SPREADSHEET_ID`. `false` si rien n'a été copié (source sans cet
 * onglet, ou cible déjà remplie).
 */
export function copySheetIfEmpty(sourceId: string, targetId: string, sheetName: string): boolean {
  const source = SpreadsheetApp.openById(sourceId).getSheetByName(sheetName);
  if (!source || source.getLastRow() < 2) return false;
  const target = SpreadsheetApp.openById(targetId);
  const existing = target.getSheetByName(sheetName);
  if (existing && existing.getLastRow() > 1) return false;
  const copy = source.copyTo(target);
  if (existing) target.deleteSheet(existing);
  copy.setName(sheetName);
  return true;
}

/**
 * Cherche un classeur par NOM dans `parentFolderId`, pour ne jamais créer
 * de doublon quand `spreadsheetId` est vide mais qu'un classeur du même
 * nom existe déjà dans ce dossier (ex: `RAG_SPREADSHEET_ID` non enregistré
 * après une première installation interrompue, puis Installation relancée)
 * — voir ensureWorkbook. Lève si le nom est ambigu (plusieurs fichiers)
 * plutôt que de résoudre au hasard vers potentiellement le mauvais classeur,
 * même logique que DriveIndex.discoverSharedConfig pour le fichier partagé.
 */
function findWorkbookInFolder_(parentFolderId: string, title: string): string {
  const matches = DriveApp.getFolderById(parentFolderId).getFilesByName(title);
  if (!matches.hasNext()) return '';
  const file = matches.next();
  if (matches.hasNext()) {
    throw new ValidationError(`Multiple files named "${title}" found in this folder — remove the duplicates before installing again.`);
  }
  return file.getId();
}

/**
 * Crée un classeur si `spreadsheetId` est vide, puis s'assure que chaque
 * onglet listé existe avec ses en-têtes en ligne 1 — jamais destructif, un
 * onglet dont la ligne 1 est déjà posée n'est jamais retouché. Utilisé par
 * l'installation "un clic" de chaque module (voir `rag`/`backlog`/`planner`
 * `src/install/`, ARCHITECTURE.md §3.8) : seul point d'entrée
 * `SpreadsheetApp` en dehors des méthodes `SheetRepository` déjà présentes
 * dans ce fichier (règle d'or #2).
 *
 * Avec `parentFolderId` fourni et `spreadsheetId` vide, cherche d'abord un
 * classeur du même nom dans ce dossier avant d'en créer un nouveau — sans
 * ça, relancer l'installation avant que son ID soit effectivement enregistré
 * (ex: deux onglets ouverts, ou un premier essai resté sur un écran
 * obsolète) crée un doublon silencieux au lieu de réutiliser l'existant.
 *
 * Ne déplace le classeur que s'il vient d'être créé (`SpreadsheetApp.create`
 * le pose toujours à la racine de "Mon Drive") — un classeur déjà existant
 * (ID déjà configuré, ou retrouvé par nom ci-dessus) n'est jamais déplacé,
 * même si `parentFolderId` change d'un appel à l'autre.
 */
export function ensureWorkbook(spreadsheetId: string, title: string, sheets: Array<[string, string[]]>, parentFolderId?: string): string {
  const resolvedId = spreadsheetId || (parentFolderId ? findWorkbookInFolder_(parentFolderId, title) : '');
  const isNew = !resolvedId;
  const ss = isNew ? SpreadsheetApp.create(title) : SpreadsheetApp.openById(resolvedId);

  sheets.forEach(([name, headers]) => {
    const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    }
  });

  if (isNew) {
    // Le classeur fraîchement créé a toujours un onglet par défaut ("Feuille 1"/"Sheet1") : retiré une fois les vrais onglets posés.
    const defaultSheet = ss.getSheets().find(s => /^(Feuille ?1|Sheet1)$/i.test(s.getName()));
    if (defaultSheet && ss.getSheets().length > 1) ss.deleteSheet(defaultSheet);
    if (parentFolderId) DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(parentFolderId));
  }

  return ss.getId();
}

/**
 * Pose (ou remplace) une liste fermée sur une colonne identifiée par son
 * en-tête. La validation commence à la ligne 2 et couvre aussi les lignes
 * encore vides, afin que les éditions manuelles du référentiel respectent le
 * même contrat que les formulaires applicatifs.
 */
export function ensureColumnListValidation(
  spreadsheetId: string,
  sheetName: string,
  headerName: string,
  allowedValues: readonly string[],
  helpText?: string
): void {
  if (!allowedValues.length) throw new ValidationError(`No allowed values configured for ${sheetName}.${headerName}.`);

  const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName(sheetName);
  if (!sheet) throw new SchemaError(`Sheet "${sheetName}" not found.`);

  const lastColumn = sheet.getLastColumn();
  if (lastColumn === 0) throw new SchemaError(`Sheet "${sheetName}" has no headers.`);
  const headers = sheet.getRange(1, 1, 1, lastColumn).getValues()[0].map(value => String(value).trim());
  const columnIndex = headers.indexOf(headerName);
  if (columnIndex === -1) throw new SchemaError(`Column "${headerName}" not found in sheet "${sheetName}".`);

  let builder = SpreadsheetApp.newDataValidation()
    .requireValueInList([...allowedValues], true)
    .setAllowInvalid(false);
  if (helpText) builder = builder.setHelpText(helpText);

  const dataRowCount = Math.max(sheet.getMaxRows() - 1, 1);
  sheet.getRange(2, columnIndex + 1, dataRowCount, 1).setDataValidation(builder.build());
}

interface MappedColumn {
  column: string;
  index: number;
  type: FieldType;
}

type ColumnMap = Record<string, MappedColumn>;

/** Exportée pour être testable directement (vitest) — reste un détail d'implémentation de SheetRepository pour le reste du code. */
export function serializeValue(value: unknown, type: FieldType): string | number | boolean {
  if (value === undefined || value === null) return '';
  switch (type) {
    case 'stringArray':
      return Array.isArray(value) ? value.join(', ') : String(value);
    case 'json':
      return JSON.stringify(value);
    case 'boolean':
      return !!value;
    case 'number':
      return Number(value);
    case 'date':
    case 'string':
    default:
      return String(value);
  }
}

/** Exportée pour être testable directement (vitest) — reste un détail d'implémentation de SheetRepository pour le reste du code. */
export function deserializeValue(raw: unknown, type: FieldType): unknown {
  switch (type) {
    case 'stringArray':
      return String(raw ?? '')
        .split(',')
        .map(s => s.trim())
        .filter(Boolean);
    case 'json':
      try {
        return raw ? JSON.parse(String(raw)) : null;
      } catch {
        return null;
      }
    case 'boolean':
      return raw === true || String(raw).trim().toLowerCase() === 'true';
    case 'number':
      return raw === '' || raw === null || raw === undefined ? null : Number(raw);
    case 'date':
    case 'string':
    default:
      return raw === null || raw === undefined ? '' : String(raw);
  }
}

export class SheetRepository<T extends Entity> {
  private columnMapCache: ColumnMap | null = null;
  /** Une instance vit le temps d'un appel : l'onglet n'est ouvert qu'une fois (chaque openById coûte un aller-retour). */
  private sheetCache: GoogleAppsScript.Spreadsheet.Sheet | null = null;

  constructor(
    private readonly spreadsheetId: string,
    private readonly sheetName: string,
    private readonly schema: Schema<T>,
    private readonly idGenerator?: () => string
  ) {}

  private getSheet(): GoogleAppsScript.Spreadsheet.Sheet {
    if (this.sheetCache) return this.sheetCache;
    // Un ID vide ferait échouer openById avec un message opaque, sans dire quel onglet était attendu.
    if (!this.spreadsheetId) throw new SchemaError(`No workbook configured for sheet "${this.sheetName}" — check this module's Settings.`);
    const ss = SpreadsheetApp.openById(this.spreadsheetId);
    const sheet = ss.getSheetByName(this.sheetName);
    if (!sheet) throw new SchemaError(`Sheet "${this.sheetName}" not found in workbook "${ss.getName()}" (${this.spreadsheetId}).`);
    this.sheetCache = sheet;
    return sheet;
  }

  private getColumnMap(sheet: GoogleAppsScript.Spreadsheet.Sheet): ColumnMap {
    if (this.columnMapCache) return this.columnMapCache;
    const lastCol = sheet.getLastColumn();
    if (lastCol === 0) throw new SchemaError(`Sheet "${this.sheetName}" has no header row.`);
    const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());

    const lowerHeaders = headers.map(h => h.toLowerCase());
    const claimed = new Set<number>();
    const created: string[] = [];

    const map: ColumnMap = {};
    (Object.keys(this.schema) as Array<keyof T & string>).forEach(field => {
      const fieldSchema = this.schema[field as keyof T] as FieldSchema;
      let index = headers.indexOf(fieldSchema.column);
      if (index === -1 && fieldSchema.aliases) {
        // Une colonne déjà revendiquée par un autre champ n'est jamais partagée (ex: « Status » ↔ statusCode, pas `status`).
        index = lowerHeaders.findIndex((h, i) => !claimed.has(i) && fieldSchema.aliases!.some(a => a.toLowerCase() === h));
      }
      if (index === -1 && fieldSchema.autoCreate) {
        index = lastCol + created.length;
        created.push(fieldSchema.column);
      }
      if (index === -1 && fieldSchema.optional) return;
      if (index === -1) {
        throw new SchemaError(
          `Column "${fieldSchema.column}" (field "${field}") not found in sheet "${this.sheetName}". Headers: ${headers.join(', ')}`
        );
      }
      claimed.add(index);
      map[field] = { column: fieldSchema.column, index, type: fieldSchema.type };
    });
    if (created.length) sheet.getRange(1, lastCol + 1, 1, created.length).setValues([created]);
    this.columnMapCache = map;
    return map;
  }

  private rowToEntity(row: unknown[], map: ColumnMap): T {
    const entity: Record<string, unknown> = {};
    for (const field in map) {
      entity[field] = deserializeValue(row[map[field].index], map[field].type);
    }
    return entity as T;
  }

  private entityToRow(entity: Record<string, unknown>, map: ColumnMap, columnCount: number, existingRow?: unknown[]): unknown[] {
    const row = existingRow ? existingRow.slice() : new Array(columnCount).fill('');
    for (const field in map) {
      if (Object.prototype.hasOwnProperty.call(entity, field)) {
        row[map[field].index] = serializeValue(entity[field], map[field].type);
      }
    }
    return row;
  }

  /** Un seul getValues(). Exclut par défaut les entités à `status: 'deleted'` (voir softDelete). */
  findAll(includeDeleted = false): T[] {
    const sheet = this.getSheet();
    const map = this.getColumnMap(sheet);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];

    const idIndex = map['id']?.index ?? 0;
    const values = sheet.getRange(2, 1, lastRow - 1, sheet.getLastColumn()).getValues();
    const entities = values.filter(row => row[idIndex] !== '' && row[idIndex] !== null).map(row => this.rowToEntity(row, map));

    if (includeDeleted) return entities;
    return entities.filter(e => (e as Entity).status !== 'deleted');
  }

  /**
   * Attribue un id (et createdAt/updatedAt/status s'ils sont vides) aux lignes
   * saisies à la main dans la feuille, qui comportent des données mais pas
   * d'id — `findAll` les ignore sinon, silencieusement. Une seule écriture ;
   * retourne le nombre de lignes complétées.
   */
  backfillMissingIds(): number {
    return this.readBackfilled().filled;
  }

  /** `findAll` après `backfillMissingIds`, en une seule lecture. */
  findAllBackfilled(includeDeleted = false): T[] {
    const { values, map } = this.readBackfilled();
    if (!map) return [];
    const idIndex = map['id'].index;
    const entities = values.filter(row => row[idIndex] !== '' && row[idIndex] !== null).map(row => this.rowToEntity(row, map));
    return includeDeleted ? entities : entities.filter(e => (e as Entity).status !== 'deleted');
  }

  private readBackfilled(): { values: unknown[][]; map: ColumnMap | null; filled: number } {
    if (!this.idGenerator) throw new SchemaError(`No id generator configured for sheet "${this.sheetName}".`);
    const sheet = this.getSheet();
    const map = this.getColumnMap(sheet);
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return { values: [], map, filled: 0 };

    const columnCount = sheet.getLastColumn();
    const idIndex = map['id'].index;
    const values = sheet.getRange(2, 1, lastRow - 1, columnCount).getValues();
    const now = new Date().toISOString();
    let filled = 0;

    values.forEach(row => {
      const hasId = row[idIndex] !== '' && row[idIndex] !== null;
      const hasContent = row.some(cell => String(cell ?? '').trim() !== '');
      if (hasId || !hasContent) return;
      const patch: Record<string, unknown> = { id: this.idGenerator!() };
      (['createdAt', 'updatedAt'] as const).forEach(f => {
        if (map[f] && String(row[map[f].index] ?? '') === '') patch[f] = now;
      });
      if (map['status'] && String(row[map['status'].index] ?? '') === '') patch['status'] = 'active';
      Object.keys(patch).forEach(f => {
        row[map[f].index] = serializeValue(patch[f], map[f].type);
      });
      filled++;
    });

    if (filled > 0) sheet.getRange(2, 1, values.length, columnCount).setValues(values);
    return { values, map, filled };
  }

  findById(id: string): T | null {
    return this.findAll(true).find(e => e.id === id) || null;
  }

  findBy(predicate: (row: T) => boolean): T[] {
    return this.findAll().filter(predicate);
  }

  insert(entity: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): T {
    return this.insertMany([entity])[0];
  }

  /**
   * Insertion à identifiant déjà connu (ex: `LNK-{hash}` dérivé du contenu,
   * voir core/links) — n'appelle jamais l'idGenerator. Toujours mappé par
   * en-tête comme le reste de la classe, jamais par ordre de colonnes.
   */
  insertWithId(entity: Omit<T, 'createdAt' | 'updatedAt'>): T {
    const sheet = this.getSheet();
    const map = this.getColumnMap(sheet);
    const columnCount = sheet.getLastColumn();
    const now = new Date().toISOString();

    const fullEntity = { ...(entity as Record<string, unknown>), createdAt: now, updatedAt: now, status: 'active' } as unknown as T;
    const row = this.entityToRow(fullEntity as unknown as Record<string, unknown>, map, columnCount);
    sheet.getRange(sheet.getLastRow() + 1, 1, 1, columnCount).setValues([row]);
    return fullEntity;
  }

  /** Une seule écriture (bloc de lignes en fin de feuille) même pour plusieurs entités. */
  insertMany(entities: Array<Omit<T, 'id' | 'createdAt' | 'updatedAt'>>): T[] {
    if (entities.length === 0) return [];
    if (!this.idGenerator) throw new SchemaError(`No id generator configured for sheet "${this.sheetName}".`);

    const sheet = this.getSheet();
    const map = this.getColumnMap(sheet);
    const columnCount = sheet.getLastColumn();
    const now = new Date().toISOString();

    const fullEntities: T[] = entities.map(
      e =>
        ({
          ...(e as Record<string, unknown>),
          id: this.idGenerator!(),
          createdAt: now,
          updatedAt: now,
          status: 'active'
        } as unknown as T)
    );

    const rows = fullEntities.map(e => this.entityToRow(e as unknown as Record<string, unknown>, map, columnCount));
    const startRow = sheet.getLastRow() + 1;
    sheet.getRange(startRow, 1, rows.length, columnCount).setValues(rows);
    return fullEntities;
  }

  /**
   * Insertion en lot à identifiants déjà connus (ex: `CHK` alloués par
   * `Ids.nextBatch` avant l'appel, `CRV` dérivés d'un hash) — n'appelle
   * jamais l'idGenerator, une seule écriture pour tout le lot comme
   * `insertMany`. Pendant `insertWithId` (une ligne à la fois) pour un lot :
   * évite N allers-retours Sheets quand une seule source produit plusieurs
   * nouvelles entités d'un coup (ex: un chunk par onglet d'un classeur).
   */
  insertManyWithId(entities: Array<Omit<T, 'createdAt' | 'updatedAt'>>): T[] {
    if (entities.length === 0) return [];
    const sheet = this.getSheet();
    const map = this.getColumnMap(sheet);
    const columnCount = sheet.getLastColumn();
    const now = new Date().toISOString();

    const fullEntities: T[] = entities.map(
      e => ({ ...(e as Record<string, unknown>), createdAt: now, updatedAt: now, status: 'active' } as unknown as T)
    );

    const rows = fullEntities.map(e => this.entityToRow(e as unknown as Record<string, unknown>, map, columnCount));
    const startRow = sheet.getLastRow() + 1;
    sheet.getRange(startRow, 1, rows.length, columnCount).setValues(rows);
    return fullEntities;
  }

  update(id: string, patch: Partial<T>): T {
    const [updated] = this.updateMany([{ id, ...patch } as { id: string } & Partial<T>]);
    if (!updated) throw new SchemaError(`Entity "${id}" not found after update in sheet "${this.sheetName}".`);
    return updated;
  }

  /** Calcule la plage minimale englobante des lignes touchées, une seule lecture + une seule écriture. */
  updateMany(patches: Array<{ id: string } & Partial<T>>): T[] {
    if (patches.length === 0) return [];
    const sheet = this.getSheet();
    const map = this.getColumnMap(sheet);
    const columnCount = sheet.getLastColumn();
    const lastRow = sheet.getLastRow();
    if (lastRow < 2) throw new SchemaError(`Sheet "${this.sheetName}" has no data rows to update.`);

    const idIndex = map['id']?.index;
    if (idIndex === undefined) throw new SchemaError(`Schema for "${this.sheetName}" has no "id" field mapped.`);

    const allValues = sheet.getRange(2, 1, lastRow - 1, columnCount).getValues();
    const localIndexById: Record<string, number> = {};
    allValues.forEach((row, i) => {
      localIndexById[String(row[idIndex])] = i;
    });

    const now = new Date().toISOString();
    let minRow = Infinity;
    let maxRow = -Infinity;

    patches.forEach(patch => {
      const localIndex = localIndexById[patch.id];
      if (localIndex === undefined) throw new SchemaError(`Entity "${patch.id}" not found in sheet "${this.sheetName}".`);
      const patchWithTimestamp = { ...patch, updatedAt: now } as Record<string, unknown>;
      allValues[localIndex] = this.entityToRow(patchWithTimestamp, map, columnCount, allValues[localIndex]);
      minRow = Math.min(minRow, localIndex);
      maxRow = Math.max(maxRow, localIndex);
    });

    const slice = allValues.slice(minRow, maxRow + 1);
    sheet.getRange(2 + minRow, 1, slice.length, columnCount).setValues(slice);
    // Les lignes écrites, relues sans nouvel aller-retour.
    return patches.map(patch => this.rowToEntity(allValues[localIndexById[patch.id]], map));
  }

  /** Suppression logique uniquement — jamais de suppression physique (règle d'or #13). */
  softDelete(id: string): void {
    this.updateMany([{ id, status: 'deleted' } as unknown as { id: string } & Partial<T>]);
  }

  /** À appeler si le schéma de colonnes a pu changer sous nos pieds (réordonnancement manuel de la feuille). */
  invalidateColumnMap(): void {
    this.columnMapCache = null;
  }
}
