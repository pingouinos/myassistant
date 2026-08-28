/**
 * Modèle de chunks persistants (ARCHITECTURE.md §4.3.9/§4.3.9bis) — un
 * document/fil reste l'unité source, ses chunks (CHUNKS/CHUNK_REVISIONS)
 * permettent de représenter plusieurs sujets sans recopier la source dans
 * chaque vue. Réconciliation par (sourceId, stableKey) : un changement de
 * texte conserve le CHK-id et crée une nouvelle révision immuable ; une
 * disparition passe le chunk à `superseded`, jamais de suppression physique.
 *
 * Phase courante : ingestion Drive seule (rag/discovery). La classification
 * par chunk, les niveaux d'injection et les fils Gmail ne sont pas encore
 * branchés ici — voir ARCHITECTURE.md §9 pour les étapes suivantes.
 */

import { ChunkEntry, ChunkRevisionEntry, ChunkStatus, Ids, DriveIndex, estimateTokens } from '@myassistant/core';
import { ExtractionChunk } from '../extractors';

/** Change à chaque évolution de la logique de réconciliation ci-dessous — même rôle qu'EXTRACTOR_VERSION (voir extractors/index.ts). */
export const CHUNKER_VERSION = '1';
/** Version du format du fichier JSONL lui-même — pas encore comparée par le scan (aucun changement de format depuis son introduction), posée maintenant pour ne pas retoucher le schéma le jour où il faudra le faire. */
export const CONTENT_FORMAT_VERSION = '1';

/** Une ligne du cache JSONL partagé par tous les chunks d'une même source — ARCHITECTURE.md §4.3.9, format exact du spec. */
export interface JsonlChunkLine {
  revisionId: string;
  chunkId: string;
  stableKey: string;
  anchor: string;
  contentHash: string;
  text: string;
}

export function serializeJsonlCache(lines: JsonlChunkLine[]): string {
  return lines.map(line => JSON.stringify(line)).join('\n');
}

/**
 * Lève si une ligne n'est pas un JSON valide ou n'a pas de `text` — c'est ce
 * qui permet à renderer/index.ts de distinguer un vrai cache JSONL d'un
 * ancien fichier Markdown à plat, encore présent le temps qu'un document
 * pré-existant soit rescanné sous ce nouveau format (fenêtre de migration).
 */
export function parseJsonlCache(content: string): JsonlChunkLine[] {
  return content
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const parsed = JSON.parse(line);
      if (typeof parsed.text !== 'string') throw new Error('JSONL line missing "text"');
      return parsed as JsonlChunkLine;
    });
}

/** Reconstitue le texte lisible d'une source à partir de ses lignes JSONL — anciennement `formatChunksAsMarkdown_` (discovery/index.ts), déplacé ici pour être partagé avec renderer/index.ts. Sortie identique, chunk par chunk, à l'ancienne fonction. */
export function renderChunkLinesAsText(lines: JsonlChunkLine[]): string {
  if (lines.length === 1 && !lines[0].anchor) return lines[0].text;
  return lines.map(line => (line.anchor ? `### ${line.anchor}\n\n${line.text}` : line.text)).join('\n\n');
}

export interface ReconcileResult {
  chunksToInsert: Array<Omit<ChunkEntry, 'createdAt' | 'updatedAt' | 'status' | 'contentFileId'>>;
  chunksToUpdate: Array<{ id: string } & Partial<ChunkEntry>>;
  revisionsToInsert: Array<Omit<ChunkRevisionEntry, 'createdAt' | 'updatedAt' | 'status' | 'contentFileId'>>;
  jsonlLines: JsonlChunkLine[];
}

/**
 * Rapproche les chunks fraîchement extraits des chunks déjà connus pour
 * cette source, par `stableKey` (ARCHITECTURE.md §4.3.9). Fonction pure —
 * l'appelant (discovery/index.ts) reste seul responsable des écritures
 * Sheets et de l'allocation d'IDs (`allocateChunkIds`, car `Ids.nextBatch` a
 * besoin de `LockService`/`PropertiesService`, non émulés hors GAS). Ni
 * cette fonction ni son appelant ne posent `contentFileId` sur les lignes
 * retournées : ce champ n'est connu qu'après l'écriture du JSONL sur Drive,
 * l'appelant le complète lui-même juste avant l'insertion.
 *
 * - Même `stableKey`, même hash : aucun changement, la ligne CHUNKS
 *   existante n'est ni retouchée ni retournée dans `chunksToUpdate` — c'est
 *   ce qui rend un re-scan sans changement littéralement un no-op sur ces
 *   lignes (sauf réactivation, voir plus bas, qui écrit de toute façon).
 * - Même `stableKey`, hash différent : même `CHK-id`, nouvelle révision
 *   immuable (`CRV` dérivé du nouveau hash), `currentRevisionId`/
 *   `contentKey` déplacés ensemble.
 * - `stableKey` inconnu : nouveau chunk (`CHK` alloué via
 *   `allocateChunkIds`), première révision.
 * - Chunk actif dont le `stableKey` n'apparaît plus dans l'extraction :
 *   `chunkStatus -> 'superseded'`, `currentRevisionId` inchangé (jamais de
 *   suppression physique — une révision reste potentiellement citable).
 * - Un `stableKey` qui réapparaît sur un chunk `superseded` le repasse à
 *   `'active'` (avec `ordinal`/`anchor` rafraîchis, puisqu'une écriture a
 *   de toute façon lieu) plutôt que d'en créer un doublon.
 *
 * `jsonlLines` ne contient que les révisions courantes des chunks actifs
 * après réconciliation (réécriture complète du cache à chaque scan) — tant
 * que rien ne peut citer une ancienne révision comme preuve (`DECISIONS`
 * n'existe pas encore), il n'y a rien d'historique à préserver. À réviser
 * quand l'évidence-citation arrivera : lire l'ancien JSONL et réinjecter
 * toute ligne encore référencée avant réécriture.
 */
export function reconcileChunks(
  sourceId: string,
  extractedChunks: ExtractionChunk[],
  existingChunks: ChunkEntry[],
  allocateChunkIds: (count: number) => string[]
): ReconcileResult {
  const existingByStableKey = new Map(existingChunks.map(chunk => [chunk.stableKey, chunk]));
  const seenStableKeys = new Set<string>();

  const chunksToInsert: ReconcileResult['chunksToInsert'] = [];
  const chunksToUpdate: ReconcileResult['chunksToUpdate'] = [];
  const revisionsToInsert: ReconcileResult['revisionsToInsert'] = [];
  const jsonlLines: JsonlChunkLine[] = [];

  const newStableKeys = extractedChunks.map(chunk => chunk.stableKey).filter(stableKey => !existingByStableKey.has(stableKey));
  const newChunkIds = allocateChunkIds(newStableKeys.length);
  const newChunkIdByStableKey = new Map(newStableKeys.map((stableKey, i) => [stableKey, newChunkIds[i]]));

  extractedChunks.forEach((extracted, index) => {
    const { stableKey, anchor, text } = extracted;
    seenStableKeys.add(stableKey);
    const ordinal = index + 1;
    const contentHash = DriveIndex.contentHash(text);
    const tokens = estimateTokens(text);
    const existing = existingByStableKey.get(stableKey);

    if (existing && existing.contentHash === contentHash) {
      jsonlLines.push({ revisionId: existing.currentRevisionId, chunkId: existing.id, stableKey, anchor, contentHash, text });
      if (existing.chunkStatus === 'superseded') {
        chunksToUpdate.push({ id: existing.id, chunkStatus: 'active' as ChunkStatus, ordinal, anchor, tokensIntegral: tokens });
      } else if (existing.tokensIntegral !== tokens) {
        // Rattrapage : les lignes écrites avant que la mesure existe portent
        // 0. Conditionné à la différence, donc un re-scan reste un vrai no-op
        // une fois la valeur posée.
        chunksToUpdate.push({ id: existing.id, tokensIntegral: tokens });
      }
      return;
    }

    if (existing) {
      // Même chunk, contenu différent : nouvelle révision immuable.
      const revisionId = Ids.chunkRevisionId(existing.id, contentHash);
      chunksToUpdate.push({
        id: existing.id,
        currentRevisionId: revisionId,
        contentKey: revisionId,
        contentHash,
        ordinal,
        anchor,
        chunkStatus: 'active' as ChunkStatus,
        tokensIntegral: tokens
      });
      revisionsToInsert.push({ id: revisionId, chunkId: existing.id, sourceId, contentHash, contentKey: revisionId, anchor });
      jsonlLines.push({ revisionId, chunkId: existing.id, stableKey, anchor, contentHash, text });
      return;
    }

    // Nouveau chunk.
    const chunkId = newChunkIdByStableKey.get(stableKey)!;
    const revisionId = Ids.chunkRevisionId(chunkId, contentHash);
    chunksToInsert.push({
      id: chunkId,
      sourceId,
      stableKey,
      ordinal,
      anchor,
      currentRevisionId: revisionId,
      contentKey: revisionId,
      contentHash,
      classificationRulesHash: '',
      summary: '',
      synthese: '',
      injectionLevelOverride: '',
      // Mesuré ici, où le texte est déjà en main : c'est ce qui permet de
      // connaître le volume du corpus sans relancer une génération (§6.4).
      tokensIntegral: tokens,
      // La synthèse n'existe pas encore à la création du chunk ; elle est
      // mesurée le jour où elle est écrite.
      tokensSynthese: 0,
      chunkStatus: 'active'
    });
    revisionsToInsert.push({ id: revisionId, chunkId, sourceId, contentHash, contentKey: revisionId, anchor });
    jsonlLines.push({ revisionId, chunkId, stableKey, anchor, contentHash, text });
  });

  existingChunks.forEach(chunk => {
    if (chunk.chunkStatus === 'active' && !seenStableKeys.has(chunk.stableKey)) {
      chunksToUpdate.push({ id: chunk.id, chunkStatus: 'superseded' as ChunkStatus });
    }
  });

  return { chunksToInsert, chunksToUpdate, revisionsToInsert, jsonlLines };
}
