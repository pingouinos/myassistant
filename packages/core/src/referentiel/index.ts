/**
 * Façade de lecture du référentiel partagé (ARCHITECTURE.md §4.3), mise en
 * cache (`CacheService`, TTL 6h, clé versionnée). Les tables de référence
 * simples (PROJETS, THEMES...) ont une clé naturelle (`code`), pas d'ID
 * généré : elles sont lues directement, pas via `SheetRepository<Entity>`.
 * Les registres applicatifs (DOCUMENTS, REUNIONS, THREADS, MAILS) ont un ID
 * généré et sont exposés à la fois en lecture ici et via les fabriques de
 * `SheetRepository` en bas de fichier, pour les modules qui doivent y
 * écrire (rag découvre/scanne, backlog transforme une note en réunion).
 *
 * Invalidation : tout écrivain Apps Script doit appeler
 * `Referentiel.invalidateCache()` après une écriture dans une table de
 * référence (les registres à ID généré n'ont pas ce problème, ils ne sont
 * jamais mis en cache ici — un getValues() de plus par lecture reste bon
 * marché face au risque de servir des données périmées). Les scripts
 * Node (`scripts/*.mjs`) qui modifient le référentiel n'ont, eux, aucun
 * accès à CacheService : après un `seed-referentiel.mjs` ou un
 * `sync-gmail-labels.mjs`, relancer manuellement `invalidateCache()` depuis
 * l'éditeur Apps Script de chaque module (ou attendre l'expiration du TTL).
 */

import { SheetRepository } from '../data';
import { getConfig } from '../config';
import { ReferentielError } from '../errors';
import { Ids } from '../ids';
import {
  Projet, PROJETS_SHEET_NAME, PROJETS_SCHEMA,
  Theme, THEMES_SHEET_NAME, THEMES_SCHEMA,
  SousTheme, SOUS_THEMES_SHEET_NAME, SOUS_THEMES_SCHEMA,
  Logiciel, RoleLogiciel, LOGICIELS_SHEET_NAME, LOGICIELS_SCHEMA,
  Personne, PERSONNES_SHEET_NAME, PERSONNES_SCHEMA,
  Statut, Domaine, STATUTS_SHEET_NAME, STATUTS_SCHEMA,
  TypeDoc, TYPES_DOC_SHEET_NAME, TYPES_DOC_SCHEMA,
  DocumentEntry, DocFiltre, DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA,
  ReunionEntry, REUNIONS_SHEET_NAME, REUNIONS_SCHEMA,
  ThreadEntry, ThreadFiltre, THREADS_SHEET_NAME, THREADS_SCHEMA,
  MailEntry, MAILS_SHEET_NAME, MAILS_SCHEMA,
  RegleClassification, REGLES_CLASSIFICATION_SHEET_NAME, REGLES_CLASSIFICATION_SCHEMA,
  RegleNettoyage, REGLES_NETTOYAGE_SHEET_NAME, REGLES_NETTOYAGE_SCHEMA
} from './types';

export * from './types';

const CACHE_TTL_SECONDS = 21600; // 6h — voir §4.3
const CACHE_VERSION = 'v1';
const REFERENCE_TABLE_CACHE_KEYS = [
  'projets', 'themes', 'sousThemes', 'logiciels', 'personnes', 'statuts', 'typesDoc', 'reglesClassification', 'reglesNettoyage'
];

function referentielId(): string {
  const id = getConfig().referentielSpreadsheetId;
  if (!id) throw new ReferentielError('REFERENTIEL_SPREADSHEET_ID not configured — see scripts/print-properties.mjs.');
  return id;
}

function coerce(raw: unknown, type: string): unknown {
  if (type === 'stringArray') {
    return String(raw ?? '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
  }
  if (type === 'boolean') return raw === true || String(raw).trim().toLowerCase() === 'true';
  if (type === 'number') return raw === '' || raw === null || raw === undefined ? null : Number(raw);
  return raw === null || raw === undefined ? '' : String(raw);
}

/** Lecture générique et mise en cache d'une table de référence à clé naturelle `code`. */
function readReferenceTable<T>(sheetName: string, columnMap: Record<string, { column: string; type: string }>, cacheKey: string): T[] {
  const cache = CacheService.getScriptCache();
  const key = `referentiel:${cacheKey}:${CACHE_VERSION}`;
  const cached = cache.get(key);
  if (cached) {
    try {
      return JSON.parse(cached) as T[];
    } catch {
      // cache corrompu : on retombe sur une lecture fraîche ci-dessous.
    }
  }

  const ss = SpreadsheetApp.openById(referentielId());
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) throw new ReferentielError(`Sheet "${sheetName}" not found in referentiel.`);

  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2) return [];

  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(h => String(h || '').trim());
  const fieldByIndex: Array<{ field: string; type: string } | null> = headers.map(header => {
    const entry = Object.entries(columnMap).find(([, def]) => def.column === header);
    return entry ? { field: entry[0], type: entry[1].type } : null;
  });

  const values = sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
  const rows: T[] = [];
  values.forEach(row => {
    const obj: Record<string, unknown> = {};
    let hasKey = false;
    fieldByIndex.forEach((mapping, index) => {
      if (!mapping) return;
      const raw = row[index];
      obj[mapping.field] = coerce(raw, mapping.type);
      if (mapping.field === 'code' && raw) hasKey = true;
    });
    if (hasKey) rows.push(obj as T);
  });

  cache.put(key, JSON.stringify(rows), CACHE_TTL_SECONDS);
  return rows;
}

export class Referentiel {
  static projets(): Projet[] {
    return readReferenceTable<Projet>(PROJETS_SHEET_NAME, PROJETS_SCHEMA, 'projets');
  }

  /** Résolution par ID de label Gmail — jamais par nom (règle d'or #4). */
  static projetByGmailLabelId(labelId: string): Projet | null {
    return Referentiel.projets().find(p => p.gmailLabelId === labelId) || null;
  }

  static themes(): Theme[] {
    return readReferenceTable<Theme>(THEMES_SHEET_NAME, THEMES_SCHEMA, 'themes');
  }

  static sousThemes(themeCode?: string): SousTheme[] {
    const all = readReferenceTable<SousTheme>(SOUS_THEMES_SHEET_NAME, SOUS_THEMES_SCHEMA, 'sousThemes');
    return themeCode ? all.filter(s => s.themeCode === themeCode) : all;
  }

  static logiciels(role?: RoleLogiciel): Logiciel[] {
    const all = readReferenceTable<Logiciel>(LOGICIELS_SHEET_NAME, LOGICIELS_SCHEMA, 'logiciels');
    return role ? all.filter(l => l.role === role) : all;
  }

  static personnes(): Personne[] {
    return readReferenceTable<Personne>(PERSONNES_SHEET_NAME, PERSONNES_SCHEMA, 'personnes');
  }

  static personneByEmail(email: string): Personne | null {
    const needle = email.trim().toLowerCase();
    return Referentiel.personnes().find(p => p.email.trim().toLowerCase() === needle) || null;
  }

  static statuts(domaine: Domaine): Statut[] {
    return readReferenceTable<Statut>(STATUTS_SHEET_NAME, STATUTS_SCHEMA, 'statuts').filter(s => s.domaine === domaine);
  }

  static typesDoc(): TypeDoc[] {
    return readReferenceTable<TypeDoc>(TYPES_DOC_SHEET_NAME, TYPES_DOC_SCHEMA, 'typesDoc');
  }

  /** Pré-classification par regex (§5.1) — seules les règles actives sont retournées. */
  static reglesClassification(): RegleClassification[] {
    return readReferenceTable<RegleClassification>(REGLES_CLASSIFICATION_SHEET_NAME, REGLES_CLASSIFICATION_SCHEMA, 'reglesClassification').filter(
      r => r.actif
    );
  }

  /** Motifs de coupure des mails (§5.2.3) — seules les règles actives sont retournées. */
  static reglesNettoyage(): RegleNettoyage[] {
    return readReferenceTable<RegleNettoyage>(REGLES_NETTOYAGE_SHEET_NAME, REGLES_NETTOYAGE_SCHEMA, 'reglesNettoyage').filter(r => r.actif);
  }

  static documents(filtre?: DocFiltre): DocumentEntry[] {
    let all = documentsRepo().findAll();
    if (filtre?.projetCode) all = all.filter(d => d.projetCode === filtre.projetCode);
    if (filtre?.typeCode) all = all.filter(d => d.typeCode === filtre.typeCode);
    if (filtre?.confidentialite) all = all.filter(d => d.confidentialite === filtre.confidentialite);
    if (filtre?.statutDocument) all = all.filter(d => d.statutDocument === filtre.statutDocument);
    return all;
  }

  static threads(filtre?: ThreadFiltre): ThreadEntry[] {
    let all = threadsRepo().findAll();
    if (filtre?.projetCode) all = all.filter(t => t.projetCode === filtre.projetCode);
    if (filtre?.regime) all = all.filter(t => t.regime === filtre.regime);
    if (filtre?.confidentialite) all = all.filter(t => t.confidentialite === filtre.confidentialite);
    return all;
  }

  /** Résolution générique par code contre l'une des tables de référence. */
  static resolve<T>(collection: 'projets' | 'themes' | 'sousThemes' | 'logiciels' | 'personnes', code: string): T | null {
    const needle = code.trim().toUpperCase();
    switch (collection) {
      case 'projets':
        return (Referentiel.projets().find(p => p.code === needle) as unknown as T) || null;
      case 'themes':
        return (Referentiel.themes().find(t => t.code === needle) as unknown as T) || null;
      case 'sousThemes':
        return (Referentiel.sousThemes().find(s => s.code === needle) as unknown as T) || null;
      case 'logiciels':
        return (Referentiel.logiciels().find(l => l.code === needle) as unknown as T) || null;
      case 'personnes':
        return (Referentiel.personnes().find(p => p.code === needle) as unknown as T) || null;
      default:
        return null;
    }
  }

  /** À appeler après toute écriture dans une table de référence — les registres à ID généré (DOCUMENTS...) ne sont jamais mis en cache ici. */
  static invalidateCache(): void {
    const cache = CacheService.getScriptCache();
    REFERENCE_TABLE_CACHE_KEYS.forEach(key => cache.remove(`referentiel:${key}:${CACHE_VERSION}`));
  }
}

// ---------------------------------------------------------------------------
// Fabriques de repository pour les modules écrivains — règle d'or #2 :
// aucun accès direct à SpreadsheetApp hors de core/data. rag écrit
// DOCUMENTS/THREADS/MAILS, backlog écrit REUNIONS ; les deux passent par
// ici plutôt que d'ouvrir le référentiel eux-mêmes.
// ---------------------------------------------------------------------------

export function documentsRepo(): SheetRepository<DocumentEntry> {
  return new SheetRepository<DocumentEntry>(referentielId(), DOCUMENTS_SHEET_NAME, DOCUMENTS_SCHEMA, () => Ids.next('DOC'));
}

export function reunionsRepo(): SheetRepository<ReunionEntry> {
  return new SheetRepository<ReunionEntry>(referentielId(), REUNIONS_SHEET_NAME, REUNIONS_SCHEMA, () => Ids.next('MTG'));
}

export function threadsRepo(): SheetRepository<ThreadEntry> {
  return new SheetRepository<ThreadEntry>(referentielId(), THREADS_SHEET_NAME, THREADS_SCHEMA, () => Ids.next('THR'));
}

export function mailsRepo(): SheetRepository<MailEntry> {
  return new SheetRepository<MailEntry>(referentielId(), MAILS_SHEET_NAME, MAILS_SCHEMA, () => Ids.next('MSG'));
}
