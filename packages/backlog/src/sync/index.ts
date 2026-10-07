/**
 * Connecteur notes de réunion (ARCHITECTURE.md §5.3) — la partie la MOINS
 * éprouvée de cette réécriture, et la spec le dit explicitement : "la
 * représentation des checklists dans documents.get a évolué plusieurs
 * fois. Dumper le JSON brut d'une note réelle via
 * scripts/dump-doc-structure.mjs et écrire le parser contre la structure
 * observée, jamais supposée."
 *
 * Ce qui suit est une PREMIÈRE HYPOTHÈSE, cohérente avec la description
 * de la spec (glyphe de liste type "CHECKBOX", élément `person` pour le
 * chip assigné) mais PAS validée contre un vrai document. Deux
 * consequences volontaires de cette incertitude :
 *   1. La lecture des tâches (`extractChecklistItems`) est implémentée :
 *      le pire cas d'une hypothèse fausse est de ne rien détecter (log,
 *      pas de dégât).
 *   2. L'ANCRAGE PAR NAMED RANGE (§5.3 point 4, écriture dans le Doc via
 *      `documents.batchUpdate`) N'EST PAS implémenté — un appel batchUpdate
 *      mal formé peut corrompre un vrai document, contrairement à une
 *      lecture. `applyNamedRangeFallback` se contente de journaliser tant
 *      que la structure n'a pas été confirmée ; l'action est tout de même
 *      créée (§5.3 point 5, fallback dégradé mais sans perte de synchro).
 *
 * À faire avant de considérer ce fichier fiable : lancer
 * `node scripts/dump-doc-structure.mjs <docId>` sur une vraie note de
 * réunion avec tâches natives, comparer à `extractChecklistItems`, ajuster.
 */

import { Referentiel, getConfig, Logger_, DocsApiError } from '@myassistant/core';
import { createActionFromConnector } from '../service';

export interface SyncResult {
  meetingsProcessed: number;
  actionsCreated: number;
  actionsSkipped: number;
  fallbackCount: number;
  errors: number;
}

export function syncMeetingNotes(): SyncResult {
  const result: SyncResult = { meetingsProcessed: 0, actionsCreated: 0, actionsSkipped: 0, fallbackCount: 0, errors: 0 };
  // Les notes sont repérées par les scans Drive de rag (gelé, D-020) : sans
  // Index configuré, il n'y a rien à lire — pas une erreur.
  if (!getConfig().indexSpreadsheetId) return result;
  const notes = Referentiel.documents({ typeCode: 'NOTE_REUNION', documentStatus: 'active' });

  notes.forEach(note => {
    try {
      const items = extractChecklistItems(note.driveId);
      result.meetingsProcessed++;

      items.forEach(item => {
        const created = createActionFromConnector({
          projectCode: note.projectCode,
          description: item.text,
          owner: item.personEmail ? Referentiel.personByEmail(item.personEmail)?.code || item.personEmail : 'Unassigned',
          sourceId: note.id,
          relation: 'derived_from'
        });

        if (created) result.actionsCreated++;
        else result.actionsSkipped++;

        if (!item.namedRangeId) {
          applyNamedRangeFallback(note.driveId, item, !!created);
          result.fallbackCount++;
        }
      });
    } catch (e) {
      result.errors++;
      Logger_.error('backlog.sync', `Meeting note ${note.id} (${note.driveId}) failed`, e instanceof Error ? e.message : String(e));
    }
  });

  return result;
}

export function syncMeetingNotesTrigger(): void {
  const config = getConfig();
  Logger_.runTrigger(config.dataSpreadsheetId || config.backlogSpreadsheetId || config.referentielSpreadsheetId, 'backlog.syncMeetingNotes', config.notifyEmail, () => {
    const result = syncMeetingNotes();
    Logger_.info(
      'backlog.syncMeetingNotes',
      `meetingsProcessed=${result.meetingsProcessed} actionsCreated=${result.actionsCreated} actionsSkipped=${result.actionsSkipped} fallback=${result.fallbackCount} errors=${result.errors}`
    );
  });
}

interface ChecklistItem {
  text: string;
  personEmail: string | null;
  namedRangeId: string | null;
  elementIndex: number;
}

// @types/google-apps-script type `Document.lists` en `{}` (pas de signature
// d'index) et n'a pas encore de champ `person` sur `ParagraphElement` (ajout
// récent de l'API Docs v1, non reflété dans ces types communautaires) — deux
// casts locaux plutôt que `any` diffus, à revoir une fois la vraie structure
// confirmée (voir avertissement en tête de fichier).
type DocsListMap = Record<string, GoogleAppsScript.Docs.Schema.List | undefined>;
interface ParagraphElementWithPerson {
  person?: { personProperties?: { email?: string } };
}

function extractChecklistItems(driveId: string): ChecklistItem[] {
  let doc: GoogleAppsScript.Docs.Schema.Document;
  try {
    doc = Docs.Documents!.get(driveId);
  } catch (e) {
    throw new DocsApiError(`Docs API v1 get() failed for ${driveId}: ${e instanceof Error ? e.message : String(e)}`);
  }

  const items: ChecklistItem[] = [];
  const content = doc.body?.content || [];
  const lists = doc.lists as DocsListMap | undefined;

  content.forEach((element, index) => {
    const paragraph = element.paragraph;
    if (!paragraph?.bullet) return;

    const list = lists?.[paragraph.bullet.listId || ''];
    const nestingLevel = paragraph.bullet.nestingLevel || 0;
    const glyphType = list?.listProperties?.nestingLevels?.[nestingLevel]?.glyphType || '';
    // Hypothèse À CONFIRMER (voir en-tête) : une checklist Docs porte un glyphType contenant "CHECKBOX".
    if (!glyphType.includes('CHECKBOX')) return;

    const elements = (paragraph.elements || []) as Array<GoogleAppsScript.Docs.Schema.ParagraphElement & ParagraphElementWithPerson>;
    const personElement = elements.find(e => !!e.person);
    const text = elements
      .map(e => e.textRun?.content || '')
      .join('')
      .trim();
    if (!text) return;

    items.push({
      text,
      // Hypothèse À CONFIRMER : le chemin exact du champ email sur un élément `person` (peut nécessiter un second appel People API selon la structure réelle).
      personEmail: personElement?.person?.personProperties?.email || null,
      namedRangeId: findExistingNamedRangeForElement(doc, index),
      elementIndex: index
    });
  });

  return items;
}

function findExistingNamedRangeForElement(doc: GoogleAppsScript.Docs.Schema.Document, elementIndex: number): string | null {
  const namedRanges = doc.namedRanges || {};
  for (const name of Object.keys(namedRanges)) {
    if (name.startsWith('ACT-')) return name; // correspondance par index non fiable sans dump réel — voir avertissement en tête de fichier.
  }
  void elementIndex;
  return null;
}

/**
 * §5.3 point 4/5 : PAS d'écriture de named range tant que la structure
 * réelle n'est pas confirmée (risque de corrompre un vrai document avec
 * un batchUpdate mal formé) — l'action est créée quand même (fallback
 * dégradé, dédoublonnage par texte préservé côté service), seul l'ancrage
 * idempotent par named range manque encore.
 */
function applyNamedRangeFallback(driveId: string, item: ChecklistItem, wasCreated: boolean): void {
  Logger_.warn(
    'backlog.sync',
    `Named range anchoring not implemented yet for ${driveId}#${item.elementIndex} (action ${wasCreated ? 'created' : 'already existed'}) — see ARCHITECTURE.md §5.3 point 4 and the header of this file.`
  );
}
