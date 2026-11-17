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

import { SchemaError } from '../errors';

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

/** En-têtes de colonnes d'un `Schema<T>`, dans l'ordre de déclaration — pour poser une ligne 1 sans dupliquer la liste à la main. */
export function schemaColumns(schema: Record<string, { column: string; optional?: boolean }>): string[] {
  return Object.values(schema).filter(f => !f.optional).map(f => f.column);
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

// Ouvrir un classeur coûte un aller-retour : le même classeur, ouvert plusieurs
// fois dans un appel (le projet, puis chaque onglet lu), ne l'est qu'une fois.
// Une exécution Apps Script ne sert qu'un compte ; la clé le contient quand même,
// et l'objet SpreadsheetApp change d'une exécution (ou d'un test) à l'autre.
const opened = new WeakMap<object, Map<string, GoogleAppsScript.Spreadsheet.Spreadsheet>>();

/** `SpreadsheetApp.openById`, une fois par classeur et par appel au serveur. */
export function openSpreadsheet(id: string): GoogleAppsScript.Spreadsheet.Spreadsheet {
  const app = SpreadsheetApp as unknown as object;
  let byId = opened.get(app);
  if (!byId) opened.set(app, (byId = new Map()));
  let who = '';
  try {
    who = Session.getEffectiveUser().getEmail();
  } catch {
    // Sans compte connu, la clé reste l'ID seul.
  }
  const key = who + '|' + id;
  const hit = byId.get(key);
  if (hit) return hit;
  const ss = SpreadsheetApp.openById(id);
  byId.set(key, ss);
  return ss;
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
    const ss = openSpreadsheet(this.spreadsheetId);
    const sheet = ss.getSheetByName(this.sheetName);
    if (!sheet) throw new SchemaError(`Sheet "${this.sheetName}" not found in workbook "${ss.getName()}" (${this.spreadsheetId}).`);
    this.sheetCache = sheet;
    return sheet;
  }

  /** `headerRow` : la ligne 1 déjà lue (par `readSheet`), sinon elle est lue ici. */
  private getColumnMap(sheet: GoogleAppsScript.Spreadsheet.Sheet, headerRow?: unknown[]): ColumnMap {
    if (this.columnMapCache) return this.columnMapCache;
    const lastCol = headerRow ? headerRow.length : sheet.getLastColumn();
    if (lastCol === 0 || (headerRow && headerRow.every(h => String(h ?? '').trim() === ''))) throw new SchemaError(`Sheet "${this.sheetName}" has no header row.`);
    const headers = (headerRow || sheet.getRange(1, 1, 1, lastCol).getValues()[0]).map(h => String(h || '').trim());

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

  /**
   * Tout l'onglet en une lecture (en-têtes compris) : chaque appel à Sheets
   * est un aller-retour. Si des colonnes manquantes viennent d'être créées,
   * l'onglet est relu pour que chaque ligne ait sa largeur.
   */
  private readSheet(): { sheet: GoogleAppsScript.Spreadsheet.Sheet; map: ColumnMap; rows: unknown[][]; width: number } {
    const sheet = this.getSheet();
    let all = sheet.getDataRange().getValues();
    const known = !!this.columnMapCache;
    const map = this.getColumnMap(sheet, all[0] || []);
    if (!known && Object.keys(map).some(f => map[f].index >= (all[0] || []).length)) all = sheet.getDataRange().getValues();
    const width = all.length ? all[0].length : 0;
    return { sheet, map, rows: all.slice(1), width };
  }

  /** Une seule lecture. Exclut par défaut les entités à `status: 'deleted'` (voir softDelete). */
  findAll(includeDeleted = false): T[] {
    const { map, rows: values } = this.readSheet();
    if (!values.length) return [];

    const idIndex = map['id']?.index ?? 0;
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
    const { sheet, map, rows: values, width: columnCount } = this.readSheet();
    if (!values.length) return { values: [], map, filled: 0 };

    const idIndex = map['id'].index;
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
