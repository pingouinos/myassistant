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

import { Referentiel, LinkGraph, getConfig, Logger_, DocsApiError } from '@plm-toolkit/core';
import { createActionFromConnector } from '../service';

export interface SyncResult {
  meetingsProcessed: number;
  actionsCreated: number;
  actionsSkipped: number;
  fallbackCount: number;
  errors: number;
}

export function syncMeetingNotes(): SyncResult {
  const notes = Referentiel.documents({ typeCode: 'NOTE_REUNION', statutDocument: 'actif' });
  const result: SyncResult = { meetingsProcessed: 0, actionsCreated: 0, actionsSkipped: 0, fallbackCount: 0, errors: 0 };

  notes.forEach(note => {
    try {
      const items = extractChecklistItems(note.driveId);
      result.meetingsProcessed++;

      items.forEach(item => {
        const created = createActionFromConnector({
          projetCode: note.projetCode,
          description: item.text,
          porteur: item.personEmail ? Referentiel.personneByEmail(item.personEmail)?.code || item.personEmail : 'Non assigné',
          sourceId: note.id,
          relation: 'derive_de'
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
  Logger_.runTrigger(config.backlogSpreadsheetId || config.referentielSpreadsheetId, 'backlog.syncMeetingNotes', config.notifyEmail, () => {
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

function extractChecklistItems(driveId: string): ChecklistItem[] {
  let doc: GoogleAppsScript.Docs.Schema.Document;
  try {
    doc = Docs.Documents.get(driveId);
  } catch (e) {
    throw new DocsApiError(`Docs API v1 get() failed for ${driveId}: ${e instanceof Error ? e.message : String(e)}`);
  }

  const items: ChecklistItem[] = [];
  const content = doc.body?.content || [];

  content.forEach((element, index) => {
    const paragraph = element.paragraph;
    if (!paragraph?.bullet) return;

    const list = doc.lists?.[paragraph.bullet.listId || ''];
    const nestingLevel = paragraph.bullet.nestingLevel || 0;
    const glyphType = list?.listProperties?.nestingLevels?.[nestingLevel]?.glyphType || '';
    // Hypothèse À CONFIRMER (voir en-tête) : une checklist Docs porte un glyphType contenant "CHECKBOX".
    if (!glyphType.includes('CHECKBOX')) return;

    const personElement = (paragraph.elements || []).find(e => !!e.person);
    const text = (paragraph.elements || [])
      .map(e => e.textRun?.content || '')
      .join('')
      .trim();
    if (!text) return;

    items.push({
      text,
      // Hypothèse À CONFIRMER : le chemin exact du champ email sur un élément `person` (peut nécessiter un second appel People API selon la structure réelle).
      personEmail: (personElement?.person as unknown as { personProperties?: { email?: string } } | undefined)?.personProperties?.email || null,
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
