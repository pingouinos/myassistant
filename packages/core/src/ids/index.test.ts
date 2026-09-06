import { describe, expect, it } from 'vitest';
import { Ids } from './index';

describe('Ids.linkId', () => {
  it('is deterministic — the same edge always produces the same id', () => {
    const first = Ids.linkId('ACT-000001', 'derived_from', 'THR-000042');
    const second = Ids.linkId('ACT-000001', 'derived_from', 'THR-000042');
    expect(first).toBe(second);
  });

  it('is prefixed with LNK- followed by 12 hex characters', () => {
    const id = Ids.linkId('DOC-000001', 'documents', 'MTG-000001');
    expect(id).toMatch(/^LNK-[0-9a-f]{12}$/);
  });

  it('produces a different id when any part of the triplet changes', () => {
    const base = Ids.linkId('ACT-000001', 'derived_from', 'THR-000042');
    expect(Ids.linkId('ACT-000002', 'derived_from', 'THR-000042')).not.toBe(base);
    expect(Ids.linkId('ACT-000001', 'blocks', 'THR-000042')).not.toBe(base);
    expect(Ids.linkId('ACT-000001', 'derived_from', 'THR-000043')).not.toBe(base);
  });
});

describe('Ids.chunkRevisionId', () => {
  it('is deterministic — the same chunk + content hash always produces the same id', () => {
    const first = Ids.chunkRevisionId('CHK-000001', 'abc123');
    const second = Ids.chunkRevisionId('CHK-000001', 'abc123');
    expect(first).toBe(second);
  });

  it('is prefixed with CRV- followed by 12 hex characters', () => {
    const id = Ids.chunkRevisionId('CHK-000001', 'abc123');
    expect(id).toMatch(/^CRV-[0-9a-f]{12}$/);
  });

  it('produces a different id when either the chunk id or the content hash changes', () => {
    const base = Ids.chunkRevisionId('CHK-000001', 'abc123');
    expect(Ids.chunkRevisionId('CHK-000002', 'abc123')).not.toBe(base);
    expect(Ids.chunkRevisionId('CHK-000001', 'def456')).not.toBe(base);
  });
});

describe('Ids.labelId', () => {
  it('is deterministic — the same entity/code always produces the same id', () => {
    const first = Ids.labelId('DOC-000001', 'MIGRATION');
    const second = Ids.labelId('DOC-000001', 'MIGRATION');
    expect(first).toBe(second);
  });

  it('is prefixed with LBL- followed by 12 hex characters', () => {
    const id = Ids.labelId('DOC-000001', 'MIGRATION');
    expect(id).toMatch(/^LBL-[0-9a-f]{12}$/);
  });

  it('produces a different id when either part of the pair changes', () => {
    const base = Ids.labelId('DOC-000001', 'MIGRATION');
    expect(Ids.labelId('DOC-000002', 'MIGRATION')).not.toBe(base);
    expect(Ids.labelId('DOC-000001', 'CUTOVER')).not.toBe(base);
  });

  it('separates a typed project facet from a homonymous legacy content label', () => {
    const legacy = Ids.labelId('THR-000001', 'A');
    const project = Ids.labelId('THR-000001', 'A', 'project');
    expect(project).toMatch(/^LBL-[0-9a-f]{12}$/);
    expect(project).not.toBe(legacy);
    expect(Ids.labelId('THR-000001', 'A', 'project')).toBe(project);
  });
});

describe('Ids.next for governed Drive sources', () => {
  it('allocates sequential SRC identifiers', () => {
    const globals = globalThis as unknown as {
      LockService?: unknown;
      PropertiesService?: unknown;
    };
    const previousLockService = globals.LockService;
    const previousPropertiesService = globals.PropertiesService;
    let storedSequence = '0';

    globals.LockService = {
      getScriptLock: () => ({
        waitLock: () => undefined,
        releaseLock: () => undefined
      })
    };
    globals.PropertiesService = {
      getScriptProperties: () => ({
        getProperty: (key: string) => (key === 'SEQ_SRC' ? storedSequence : null),
        setProperty: (key: string, value: string) => {
          if (key === 'SEQ_SRC') storedSequence = value;
        }
      })
    };

    try {
      expect(Ids.next('SRC')).toBe('SRC-000001');
      expect(Ids.nextBatch('SRC', 2)).toEqual(['SRC-000002', 'SRC-000003']);
    } finally {
      if (previousLockService === undefined) delete globals.LockService;
      else globals.LockService = previousLockService;
      if (previousPropertiesService === undefined) delete globals.PropertiesService;
      else globals.PropertiesService = previousPropertiesService;
    }
  });
});
