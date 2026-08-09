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
