import { describe, expect, it } from 'vitest';
import { DriveIndex, Ids, ChunkEntry, ChunkStatus, estimateTokens } from '@myassistant/core';
import { ExtractionChunk } from '../extractors';
import { serializeJsonlCache, parseJsonlCache, renderChunkLinesAsText, reconcileChunks, JsonlChunkLine } from './index';

function line(overrides: Partial<JsonlChunkLine> = {}): JsonlChunkLine {
  return { revisionId: 'CRV-000001', chunkId: 'CHK-000001', stableKey: 'body', anchor: '', contentHash: 'hash1', text: 'Hello', ...overrides };
}

function chunk(overrides: Partial<ChunkEntry> = {}): ChunkEntry {
  return {
    id: 'CHK-000001',
    sourceId: 'DOC-000001',
    stableKey: 'body',
    ordinal: 1,
    anchor: '',
    currentRevisionId: 'CRV-000001',
    contentFileId: 'file-1',
    contentKey: 'CRV-000001',
    contentHash: DriveIndex.contentHash('Hello'),
    classificationRulesHash: '',
    summary: '',
    synthese: '',
    injectionLevelOverride: '',
    // Cohérent avec le contentHash de 'Hello' ci-dessus : un fixture qui
    // porterait 0 déclencherait le rattrapage de tokensIntegral et le test
    // de no-op ne prouverait plus rien.
    tokensIntegral: estimateTokens('Hello'),
    tokensSynthese: 0,
    chunkStatus: 'active' as ChunkStatus,
    createdAt: '2026-08-16T00:00:00.000Z',
    updatedAt: '2026-08-16T00:00:00.000Z',
    status: 'active',
    ...overrides
  };
}

function extracted(stableKey: string, text: string, anchor = ''): ExtractionChunk {
  return { stableKey, anchor, text };
}

describe('serializeJsonlCache / parseJsonlCache', () => {
  it('round-trips a set of lines', () => {
    const lines = [line(), line({ chunkId: 'CHK-000002', revisionId: 'CRV-000002', stableKey: 'sheet-1', anchor: 'Sheet1' })];
    expect(parseJsonlCache(serializeJsonlCache(lines))).toEqual(lines);
  });

  it('returns an empty array for an empty cache', () => {
    expect(parseJsonlCache('')).toEqual([]);
  });

  it('throws on a line missing "text" — distinguishes a real cache from a legacy flat-Markdown file', () => {
    expect(() => parseJsonlCache('not json at all, this is legacy Markdown content')).toThrow();
    expect(() => parseJsonlCache(JSON.stringify({ revisionId: 'CRV-1' }))).toThrow();
  });
});

describe('renderChunkLinesAsText', () => {
  it('returns the raw text for a single anchorless chunk (Docs/PDF case), no heading added', () => {
    expect(renderChunkLinesAsText([line({ anchor: '', text: 'Just the body.' })])).toBe('Just the body.');
  });

  it('joins multiple anchored chunks with ### headings, matching the old formatChunksAsMarkdown_ output', () => {
    const lines = [line({ anchor: 'Sheet1', text: 'row a' }), line({ anchor: 'Sheet2', text: 'row b' })];
    expect(renderChunkLinesAsText(lines)).toBe('### Sheet1\n\nrow a\n\n### Sheet2\n\nrow b');
  });
});

describe('reconcileChunks', () => {
  it('inserts one chunk + one revision per extracted chunk on a brand-new source, in extraction order', () => {
    const plan = reconcileChunks(
      'DOC-000001',
      [extracted('sheet-1', 'row a', 'Sheet1'), extracted('sheet-2', 'row b', 'Sheet2')],
      [],
      count => Array.from({ length: count }, (_, i) => `CHK-${String(i + 1).padStart(6, '0')}`)
    );

    expect(plan.chunksToInsert).toHaveLength(2);
    expect(plan.chunksToInsert.map(c => c.id)).toEqual(['CHK-000001', 'CHK-000002']);
    expect(plan.chunksToInsert.map(c => c.stableKey)).toEqual(['sheet-1', 'sheet-2']);
    expect(plan.chunksToInsert.map(c => c.ordinal)).toEqual([1, 2]);
    expect(plan.chunksToInsert.every(c => c.chunkStatus === 'active')).toBe(true);
    expect(plan.revisionsToInsert).toHaveLength(2);
    expect(plan.revisionsToInsert.map(r => r.id)).toEqual(plan.chunksToInsert.map(c => c.currentRevisionId));
    expect(plan.chunksToUpdate).toEqual([]);
    expect(plan.jsonlLines).toHaveLength(2);
  });

  it('is a true no-op when re-scanning identical extraction against identical existing chunks', () => {
    const existing = chunk({ contentHash: DriveIndex.contentHash('Hello') });
    const plan = reconcileChunks('DOC-000001', [extracted('body', 'Hello')], [existing], () => []);

    expect(plan.chunksToInsert).toEqual([]);
    expect(plan.chunksToUpdate).toEqual([]);
    expect(plan.revisionsToInsert).toEqual([]);
    expect(plan.jsonlLines).toEqual([
      { revisionId: existing.currentRevisionId, chunkId: existing.id, stableKey: 'body', anchor: '', contentHash: existing.contentHash, text: 'Hello' }
    ]);
  });

  it('creates a new revision and moves currentRevisionId when a matched stableKey has different content, preserving the CHK id', () => {
    const existing = chunk({ contentHash: DriveIndex.contentHash('Old text') });
    const newHash = DriveIndex.contentHash('New text');
    const plan = reconcileChunks('DOC-000001', [extracted('body', 'New text')], [existing], () => []);

    expect(plan.chunksToInsert).toEqual([]);
    expect(plan.chunksToUpdate).toHaveLength(1);
    expect(plan.chunksToUpdate[0].id).toBe(existing.id);
    expect(plan.chunksToUpdate[0].contentHash).toBe(newHash);
    const newRevisionId = Ids.chunkRevisionId(existing.id, newHash);
    expect(plan.chunksToUpdate[0].currentRevisionId).toBe(newRevisionId);
    expect(plan.chunksToUpdate[0].contentKey).toBe(newRevisionId);
    expect(plan.revisionsToInsert).toHaveLength(1);
    expect(plan.revisionsToInsert[0].id).toBe(newRevisionId);
    expect(plan.revisionsToInsert[0].chunkId).toBe(existing.id);
  });

  it('marks a disappeared active chunk as superseded without touching currentRevisionId, never deleting it', () => {
    const existing = chunk({ stableKey: 'sheet-gone' });
    const plan = reconcileChunks('DOC-000001', [], [existing], () => []);

    expect(plan.chunksToUpdate).toEqual([{ id: existing.id, chunkStatus: 'superseded' }]);
    expect(plan.chunksToInsert).toEqual([]);
    expect(plan.revisionsToInsert).toEqual([]);
  });

  it('reactivates a previously superseded chunk whose stableKey reappears, instead of creating a duplicate', () => {
    const hash = DriveIndex.contentHash('Hello again');
    const existing = chunk({ chunkStatus: 'superseded', contentHash: hash });
    const plan = reconcileChunks('DOC-000001', [extracted('body', 'Hello again', 'Anchor')], [existing], () => []);

    expect(plan.chunksToInsert).toEqual([]);
    expect(plan.chunksToUpdate).toEqual([
      { id: existing.id, chunkStatus: 'active', ordinal: 1, anchor: 'Anchor', tokensIntegral: estimateTokens('Hello again') }
    ]);
  });

  it('allocates ids only for genuinely new stableKeys, leaving matched ones untouched', () => {
    const existing = chunk({ stableKey: 'sheet-1', contentHash: DriveIndex.contentHash('row a') });
    let requestedCount = -1;
    reconcileChunks(
      'DOC-000001',
      [extracted('sheet-1', 'row a'), extracted('sheet-2', 'row b')],
      [existing],
      count => {
        requestedCount = count;
        return ['CHK-000099'];
      }
    );
    expect(requestedCount).toBe(1);
  });
});

describe('reconcileChunks — mesure du volume (§6.4)', () => {
  it('measures every new chunk, so the corpus volume is known without rendering', () => {
    const plan = reconcileChunks('DOC-000001', [extracted('body', 'Hello world')], [], () => ['CHK-000001']);
    expect(plan.chunksToInsert[0].tokensIntegral).toBe(estimateTokens('Hello world'));
  });

  it('backfills a chunk written before the measurement existed', () => {
    // Les lignes déjà en base portent 0 : un re-scan sans changement de
    // contenu doit poser la valeur, sinon la jauge sous-estime le corpus
    // tant que la source n'a pas bougé.
    const existing = chunk({ contentHash: DriveIndex.contentHash('Hello'), tokensIntegral: 0 });
    const plan = reconcileChunks('DOC-000001', [extracted('body', 'Hello')], [existing], () => []);
    expect(plan.chunksToUpdate).toEqual([{ id: 'CHK-000001', tokensIntegral: estimateTokens('Hello') }]);
  });

  it('stays a no-op once the value is in place', () => {
    const existing = chunk({ contentHash: DriveIndex.contentHash('Hello') });
    const plan = reconcileChunks('DOC-000001', [extracted('body', 'Hello')], [existing], () => []);
    expect(plan.chunksToUpdate).toEqual([]);
  });

  it('re-measures when the content changes', () => {
    const existing = chunk({ contentHash: DriveIndex.contentHash('Old text'), tokensIntegral: estimateTokens('Old text') });
    const plan = reconcileChunks('DOC-000001', [extracted('body', 'A much longer replacement text')], [existing], () => []);
    expect(plan.chunksToUpdate[0].tokensIntegral).toBe(estimateTokens('A much longer replacement text'));
  });
});
