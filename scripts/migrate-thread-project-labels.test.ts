import { describe, expect, it } from 'vitest';
// @ts-expect-error — script Node en JS pur, sans déclarations TypeScript.
import { planThreadProjectLabels, projectLabelId } from './migrate-thread-project-labels.mjs';

const NOW = '2026-09-06T12:00:00.000Z';

function existing(overrides: Record<string, unknown> = {}) {
  return {
    id: projectLabelId('THR-000001', 'A'),
    entityId: 'THR-000001',
    labelCode: 'A',
    origin: 'source_authorization',
    disposition: 'include',
    propagation: 'to_chunks',
    validationStatus: 'validated',
    validatedAt: '2026-08-01T00:00:00.000Z',
    createdAt: '2026-08-01T00:00:00.000Z',
    updatedAt: '2026-08-01T00:00:00.000Z',
    status: 'active',
    rowNumber: 4,
    ...overrides
  };
}

describe('projectLabelId', () => {
  it('matches the typed LBL identity shape and is deterministic', () => {
    expect(projectLabelId('THR-000001', 'A')).toMatch(/^LBL-[0-9a-f]{12}$/);
    expect(projectLabelId('THR-000001', 'A')).toBe(projectLabelId('THR-000001', 'A'));
    expect(projectLabelId('THR-000001', 'A')).not.toBe(projectLabelId('THR-000001', 'B'));
  });
});

describe('planThreadProjectLabels', () => {
  it('backfills a known legacy projection as a governed authorization', () => {
    const plan = planThreadProjectLabels([
      { id: 'THR-000001', projectCode: 'A', createdAt: '2026-08-01T00:00:00.000Z', status: 'active' }
    ], ['A'], [], NOW);

    expect(plan.toInsert).toHaveLength(1);
    expect(plan.toInsert[0]).toMatchObject({
      id: projectLabelId('THR-000001', 'A'),
      entityId: 'THR-000001',
      labelCode: 'A',
      origin: 'source_authorization',
      propagation: 'to_chunks',
      validationStatus: 'validated',
      status: 'active'
    });
  });

  it('is idempotent when the canonical association already exists', () => {
    const plan = planThreadProjectLabels([
      { id: 'THR-000001', projectCode: 'A', status: 'active' }
    ], ['A'], [existing()], NOW);
    expect(plan.toInsert).toEqual([]);
  });

  it('never resurrects a retired authorization from a stale legacy projection', () => {
    const plan = planThreadProjectLabels([
      { id: 'THR-000001', projectCode: 'A', status: 'active' }
    ], ['A'], [existing({ status: 'deleted' })], NOW);
    expect(plan.toInsert).toEqual([]);
  });

  it('never widens an already governed scope using the legacy projection', () => {
    const plan = planThreadProjectLabels([
      { id: 'THR-000001', projectCode: 'A', status: 'active' }
    ], ['A', 'B'], [existing({ labelCode: 'B', id: projectLabelId('THR-000001', 'B') })], NOW);
    expect(plan.toInsert).toEqual([]);
  });

  it('fails closed for unknown and blank project codes', () => {
    const plan = planThreadProjectLabels([
      { id: 'THR-000001', projectCode: 'UNKNOWN', status: 'active' },
      { id: 'THR-000002', projectCode: '', status: 'active' }
    ], ['A'], [], NOW);
    expect(plan.toInsert).toEqual([]);
    expect(plan.unknown).toEqual([{ threadId: 'THR-000001', projectCode: 'UNKNOWN' }]);
    expect(plan.unassigned).toBe(1);
  });
});
