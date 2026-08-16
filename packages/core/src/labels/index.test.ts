import { describe, expect, it } from 'vitest';
import { canOverwriteWithSuggestion, labelsToRetireByOrigin, computeEffectiveCodes, EntityLabel } from './index';

function label(overrides: Partial<EntityLabel> & Pick<EntityLabel, 'labelCode'>): EntityLabel {
  return {
    id: `LBL-${overrides.labelCode}`,
    entityId: 'DOC-000001',
    origin: 'rule',
    disposition: 'include',
    propagation: 'self_only',
    ruleIds: [],
    confidence: null,
    validationStatus: 'suggested',
    evidenceRevisionIds: [],
    validatedBy: '',
    validatedAt: '',
    createdAt: '2026-08-16T00:00:00.000Z',
    updatedAt: '2026-08-16T00:00:00.000Z',
    status: 'active',
    ...overrides
  };
}

describe('canOverwriteWithSuggestion', () => {
  it('allows writing when no label exists yet', () => {
    expect(canOverwriteWithSuggestion(undefined)).toBe(true);
  });

  it('allows re-writing a label that is still only suggested', () => {
    expect(canOverwriteWithSuggestion(label({ labelCode: 'MIGRATION', validationStatus: 'suggested' }))).toBe(true);
  });

  it('never overwrites a manually validated label', () => {
    expect(canOverwriteWithSuggestion(label({ labelCode: 'MIGRATION', validationStatus: 'validated' }))).toBe(false);
  });

  it('never recreates a rejected label — the same rule matching again stays a no-op', () => {
    expect(canOverwriteWithSuggestion(label({ labelCode: 'MIGRATION', validationStatus: 'rejected' }))).toBe(false);
  });
});

describe('labelsToRetireByOrigin', () => {
  it('retires a manual label whose code is no longer kept', () => {
    const rows = [label({ labelCode: 'MIGRATION', origin: 'manual' }), label({ labelCode: 'CUTOVER', origin: 'manual' })];
    expect(labelsToRetireByOrigin(rows, 'manual', ['CUTOVER'])).toEqual([rows[0]]);
  });

  it('never retires a classifier suggestion, even one absent from keepCodes', () => {
    const rows = [label({ labelCode: 'MIGRATION', origin: 'rule' })];
    expect(labelsToRetireByOrigin(rows, 'manual', [])).toEqual([]);
  });

  it('retires nothing when every manual code is still kept', () => {
    const rows = [label({ labelCode: 'MIGRATION', origin: 'manual' })];
    expect(labelsToRetireByOrigin(rows, 'manual', ['MIGRATION'])).toEqual([]);
  });

  it('a gmail-origin reconciliation never touches a manually-entered label, and vice versa', () => {
    const rows = [label({ labelCode: 'MIGRATION', origin: 'manual' }), label({ labelCode: 'CUTOVER', origin: 'gmail' })];
    expect(labelsToRetireByOrigin(rows, 'gmail', [])).toEqual([rows[1]]);
    expect(labelsToRetireByOrigin(rows, 'manual', [])).toEqual([rows[0]]);
  });
});

describe('computeEffectiveCodes', () => {
  it('returns suggested codes when nothing is validated yet — no regression vs. today\'s zero-friction classifier output', () => {
    const rows = [label({ labelCode: 'MIGRATION', validationStatus: 'suggested' }), label({ labelCode: 'CUTOVER', validationStatus: 'suggested' })];
    expect(computeEffectiveCodes(rows)).toEqual(['CUTOVER', 'MIGRATION']);
  });

  it('prefers validated codes over suggested ones', () => {
    const rows = [
      label({ labelCode: 'MIGRATION', validationStatus: 'validated', origin: 'manual' }),
      label({ labelCode: 'CUTOVER', validationStatus: 'suggested' })
    ];
    expect(computeEffectiveCodes(rows)).toEqual(['MIGRATION']);
  });

  it('excludes a validated label with disposition:exclude', () => {
    const rows = [label({ labelCode: 'MIGRATION', validationStatus: 'validated', disposition: 'exclude' })];
    expect(computeEffectiveCodes(rows)).toEqual([]);
  });

  it('ignores a rejected label entirely', () => {
    const rows = [label({ labelCode: 'MIGRATION', validationStatus: 'rejected' })];
    expect(computeEffectiveCodes(rows)).toEqual([]);
  });

  it('deduplicates and sorts codes', () => {
    const rows = [label({ labelCode: 'CUTOVER', validationStatus: 'suggested' }), label({ labelCode: 'CUTOVER', id: 'LBL-dup', validationStatus: 'suggested' })];
    expect(computeEffectiveCodes(rows)).toEqual(['CUTOVER']);
  });

  it('unions manual and gmail-origin validated labels rather than one overriding the other', () => {
    const rows = [
      label({ labelCode: 'MIGRATION', validationStatus: 'validated', origin: 'manual' }),
      label({ labelCode: 'GOUVERNANCE', validationStatus: 'validated', origin: 'gmail' })
    ];
    expect(computeEffectiveCodes(rows)).toEqual(['GOUVERNANCE', 'MIGRATION']);
  });
});
