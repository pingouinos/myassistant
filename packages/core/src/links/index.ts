/**
 * Le graphe inter-entités (ARCHITECTURE.md §4.5) — dans le classeur
 * partagé `MyAssistant_Index` (§4.3bis, `indexSpreadsheetId` — pas le
 * référentiel curaté `MyAssistant_Reference`). C'est la pièce qui casse
 * les silos : une action pointe vers le fil de mail qui l'a produite, une
 * tâche de planning vers la note qui justifie un report, une décision vers
 * les révisions de chunks qui l'étayent.
 *
 * `LINKS` est une **vue logique** : physiquement, chaque module écrit dans
 * sa propre partition (`LINKS_RAG`, `LINKS_BACKLOG`, `LINKS_PLANNER`,
 * D-015), ce qui laisse un seul projet Apps Script écrivain par feuille —
 * donc un `LockService` suffisant, là où une feuille commune resterait
 * exposée à deux `getLastRow() → append` concurrents. La règle d'or #7
 * tient donc ici comme ailleurs : ce module n'y fait aucune exception.
 *
 * L'ID de classeur est passé en paramètre par l'appelant (jamais résolu
 * ici via core/config) pour garder ce module pur/testable hors GAS.
 */

import { Ids } from '../ids';
import {
  SheetRepository,
  Entity,
  Schema,
  ModuleWriter,
  MODULE_WRITERS,
  partitionSheetName,
  mergePartitionRows,
  existingSheetNames,
  ensureWorkbook,
  schemaColumns
} from '../data';

/**
 * Les onze relations de ARCHITECTURE.md §4.5, dans l'ordre de la spec.
 * Deux familles, que le type ne distingue pas mais que les appelants
 * doivent respecter :
 *
 * - **probatoires** (`derived_from`, `confirmed_by`, `supports`,
 *   `contradicts`) — elles affirment qu'un texte précis étaye ou infirme
 *   une entité métier. Elles ciblent donc une révision immuable `CRV`,
 *   jamais un `CHK` dont le contenu courant peut encore changer (§4.3.9bis) :
 *   une preuve dont le texte bouge après coup n'est plus une preuve.
 * - **structurelles** (`supersedes`, `implements`, `addresses`, `blocks`,
 *   `documents`, `replaces`, `mentions`) — elles relient deux entités sans
 *   prétendre à un ancrage textuel.
 *
 * Une relation affirme toujours quelque chose de plus précis que « les deux
 * entités parlent du même sujet » : les rapprochements par projet ou par
 * thème passent par `ENTITY_LABELS` (règle d'or #7 ter), jamais par une
 * arête, sans quoi le graphe explose sans gagner de sens.
 */
export const RELATIONS = [
  'derived_from',
  'confirmed_by',
  'supports',
  'contradicts',
  'supersedes',
  'implements',
  'addresses',
  'blocks',
  'documents',
  'replaces',
  'mentions'
] as const;

export type Relation = typeof RELATIONS[number];

export interface Link extends Entity {
  sourceId: string;
  targetId: string;
  relation: Relation;
  createdBy: string;
}

export interface LinkedEntity {
  id: string;
  relation: Relation;
}

export const LINKS_SHEET_BASE = 'LINKS';

/**
 * Feuille unique d'avant D-015. Encore **lue** (en dernier, donc perdante
 * sur une partition portant la même arête) pour qu'un déploiement pas
 * encore migré ne voie pas ses liens disparaître de l'affichage ; plus
 * jamais écrite. À retirer une fois `scripts/migrate-links-partitions.mjs`
 * passé partout.
 */
export const LEGACY_LINKS_SHEET_NAME = 'LINKS';

/** Nom physique de la partition d'un écrivain — `LINKS_BACKLOG`, etc. */
export function linksSheetName(writer: ModuleWriter): string {
  return partitionSheetName(LINKS_SHEET_BASE, writer);
}

/** Partitions puis feuille héritée : l'ordre de préséance de `mergePartitionRows`. */
export function linksReadOrder(): string[] {
  return [...MODULE_WRITERS.map(linksSheetName), LEGACY_LINKS_SHEET_NAME];
}

/** Les trois partitions à poser à l'installation (rag crée le classeur partagé, §3.8) — pour que backlog et planner n'aient jamais à créer une feuille chez le voisin. */
export function linksPartitionSheets(): Array<[string, Schema<Link>]> {
  return MODULE_WRITERS.map(writer => [linksSheetName(writer), LINKS_SCHEMA]);
}

export const LINKS_SCHEMA: Schema<Link> = {
  id: { column: 'id', type: 'string' },
  sourceId: { column: 'sourceId', type: 'string' },
  targetId: { column: 'targetId', type: 'string' },
  relation: { column: 'relation', type: 'string' },
  createdBy: { column: 'createdBy', type: 'string' },
  createdAt: { column: 'createdAt', type: 'date' },
  updatedAt: { column: 'updatedAt', type: 'date' },
  status: { column: 'status', type: 'string' }
};

/** Titre dupliqué depuis core/referentiel — éviter un import circulaire, même raison que dans core/labels. */
const INDEX_WORKBOOK_TITLE = 'MyAssistant_Index';

const ensuredSheets = new Set<string>();

/** La partition d'un module n'existe pas tant qu'il n'a rien écrit : on la crée à la première écriture, jamais à la lecture. */
function ensurePartition_(spreadsheetId: string, sheetName: string): void {
  const key = `${spreadsheetId}|${sheetName}`;
  if (ensuredSheets.has(key)) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (!ensuredSheets.has(key)) {
      ensureWorkbook(spreadsheetId, INDEX_WORKBOOK_TITLE, [[sheetName, schemaColumns(LINKS_SCHEMA)]]);
      ensuredSheets.add(key);
    }
  } finally {
    lock.releaseLock();
  }
}

function writeRepo_(spreadsheetId: string, writer: ModuleWriter): SheetRepository<Link> {
  const sheetName = linksSheetName(writer);
  ensurePartition_(spreadsheetId, sheetName);
  return new SheetRepository<Link>(spreadsheetId, sheetName, LINKS_SCHEMA);
}

/**
 * Union des partitions présentes + feuille héritée. Lue `includeDeleted`
 * puis dédupliquée : c'est `mergePartitionRows` qui écarte les `deleted`,
 * afin qu'une arête retirée dans une partition ne réapparaisse pas depuis
 * la feuille héritée.
 */
function readAll_(spreadsheetId: string): Link[] {
  const groups = existingSheetNames(spreadsheetId, linksReadOrder()).map(sheetName =>
    new SheetRepository<Link>(spreadsheetId, sheetName, LINKS_SCHEMA).findAll(true)
  );
  return mergePartitionRows(groups);
}

export class LinkGraph {
  /**
   * Idempotent : la même arête (source, relation, cible) ne crée jamais de
   * doublon, l'ID étant dérivé du contenu — un second passage du
   * connecteur qui relie deux fois les mêmes entités est donc un no-op.
   * `writer` désigne la partition écrite, jamais l'auteur métier (c'est
   * `createdBy`) : un module n'écrit que dans la sienne.
   */
  static link(
    indexSpreadsheetId: string,
    writer: ModuleWriter,
    sourceId: string,
    targetId: string,
    relation: Relation,
    createdBy = ''
  ): Link {
    const repo = writeRepo_(indexSpreadsheetId, writer);
    const id = Ids.linkId(sourceId, relation, targetId);
    const existing = repo.findById(id);
    if (existing) return existing;
    return repo.insertWithId({ id, sourceId, targetId, relation, createdBy, status: 'active' });
  }

  /**
   * Toutes les arêtes, une seule lecture de l'union. Pour les appelants qui
   * doivent résoudre le voisinage de N entités : `neighbors` relit les
   * feuilles à chaque appel, donc l'appeler en boucle coûte N lectures là
   * où celle-ci en coûte une (voir listDecisions côté backlog).
   */
  static list(indexSpreadsheetId: string): Link[] {
    return readAll_(indexSpreadsheetId);
  }

  /** Entités que `id` référence (arêtes sortantes), optionnellement filtrées par relation. */
  static neighbors(indexSpreadsheetId: string, id: string, relation?: Relation): LinkedEntity[] {
    return readAll_(indexSpreadsheetId)
      .filter(l => l.sourceId === id && (!relation || l.relation === relation))
      .map(l => ({ id: l.targetId, relation: l.relation }));
  }

  /** Entités qui référencent `id` (arêtes entrantes), optionnellement filtrées par relation. */
  static backlinks(indexSpreadsheetId: string, id: string, relation?: Relation): LinkedEntity[] {
    return readAll_(indexSpreadsheetId)
      .filter(l => l.targetId === id && (!relation || l.relation === relation))
      .map(l => ({ id: l.sourceId, relation: l.relation }));
  }

  /**
   * Retire l'arête de la partition de `writer`. Une arête encore présente
   * dans la feuille héritée est masquée par le `deleted` de la partition
   * (voir `mergePartitionRows`), pas supprimée sur place : ce module
   * n'écrit jamais hors de sa partition.
   */
  static unlink(indexSpreadsheetId: string, writer: ModuleWriter, sourceId: string, targetId: string, relation: Relation): void {
    const repo = writeRepo_(indexSpreadsheetId, writer);
    const id = Ids.linkId(sourceId, relation, targetId);
    if (repo.findById(id)) {
      repo.softDelete(id);
      return;
    }
    // L'arête vient de la feuille héritée (ou d'une autre partition) : on
    // pose une pierre tombale dans la nôtre plutôt que d'aller la modifier
    // là où elle est — seul retrait possible sans écrire chez un autre
    // écrivain, et `mergePartitionRows` la fera gagner. Conditionné à son
    // existence réelle : retirer une arête qui n'existe nulle part reste
    // un no-op, jamais une ligne fantôme.
    if (readAll_(indexSpreadsheetId).some(l => l.id === id)) {
      repo.insertWithId({ id, sourceId, targetId, relation, createdBy: writer, status: 'deleted' });
    }
  }
}
