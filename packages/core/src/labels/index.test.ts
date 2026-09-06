import { describe, expect, it } from 'vitest';
import { Ids } from '../ids';
import {
  canOverwriteWithSuggestion,
  labelsToRetireByOrigin,
  computeEffectiveCodes,
  planEntityLabelWrites,
  entityLabelsSheetName,
  entityLabelsPartitionSheets,
  ENTITY_LABELS_RAG_SHEET_NAME,
  ENTITY_LABELS_SCHEMA,
  matchesEntityLabelFilter,
  validatedProjectAuthorizationCodes,
  EntityLabel
} from './index';

const NOW = '2026-08-16T12:00:00.000Z';

/** `id` par défaut = le vrai hash Ids.labelId(entityId, labelCode) — planEntityLabelWrites s'en sert pour retrouver une ligne existante, un id factice le manquerait silencieusement. */
function label(overrides: Partial<EntityLabel> & Pick<EntityLabel, 'labelCode'>): EntityLabel {
  const entityId = overrides.entityId || 'DOC-000001';
  const origin = overrides.origin || 'rule';
  return {
    id: Ids.labelId(entityId, overrides.labelCode, origin === 'source_authorization' ? 'project' : undefined),
    entityId,
    origin,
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
  it('does not return a deleted label on a reconciliation no-op', () => {
    expect(computeEffectiveCodes([
      label({ labelCode: 'OLD', origin: 'gmail', validationStatus: 'validated', status: 'deleted' })
    ])).toEqual([]);
  });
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

  it('keeps project authorizations out of the flat content-label projection', () => {
    const rows = [
      label({ labelCode: 'PROJECT_A', origin: 'source_authorization', validationStatus: 'validated' }),
      label({ labelCode: 'MIGRATION', origin: 'gmail', validationStatus: 'validated' })
    ];
    expect(computeEffectiveCodes(rows)).toEqual(['MIGRATION']);
  });
});

describe('validatedProjectAuthorizationCodes', () => {
  it('returns only active, validated source authorizations, sorted and deduplicated', () => {
    const rows = [
      label({ labelCode: 'B', origin: 'source_authorization', validationStatus: 'validated' }),
      label({ labelCode: 'A', origin: 'source_authorization', validationStatus: 'validated' }),
      label({ labelCode: 'A', id: 'LBL-duplicate', origin: 'source_authorization', validationStatus: 'validated' }),
      label({ labelCode: 'CONTENT', origin: 'gmail', validationStatus: 'validated' })
    ];
    expect(validatedProjectAuthorizationCodes(rows, ['A', 'B'])).toEqual(['A', 'B']);
  });

  it('fails closed when any governed project code is unknown', () => {
    const rows = [
      label({ labelCode: 'A', origin: 'source_authorization', validationStatus: 'validated' }),
      label({ labelCode: 'UNKNOWN', origin: 'source_authorization', validationStatus: 'validated' })
    ];
    expect(validatedProjectAuthorizationCodes(rows, ['A'])).toEqual([]);
  });

  it('ignores deleted, rejected and excluded rows', () => {
    const rows = [
      label({ labelCode: 'DELETED', origin: 'source_authorization', validationStatus: 'validated', status: 'deleted' }),
      label({ labelCode: 'REJECTED', origin: 'source_authorization', validationStatus: 'rejected' }),
      label({ labelCode: 'EXCLUDED', origin: 'source_authorization', validationStatus: 'validated', disposition: 'exclude' })
    ];
    expect(validatedProjectAuthorizationCodes(rows, ['DELETED', 'REJECTED', 'EXCLUDED'])).toEqual([]);
  });
});

describe('planEntityLabelWrites', () => {
  it('does a true no-op on an unchanged re-scan — no insert, no update', () => {
    const rows = [label({ labelCode: 'MIGRATION', origin: 'rule', validationStatus: 'suggested' })];
    const plan = planEntityLabelWrites('DOC-000001', rows, { suggested: [{ labelCode: 'MIGRATION' }] }, NOW);
    expect(plan).toEqual({ toInsert: [], toUpdate: [] });
  });

  it('inserts a brand-new suggestion', () => {
    const plan = planEntityLabelWrites('DOC-000001', [], { suggested: [{ labelCode: 'MIGRATION', ruleIds: ['CLS-1'] }] }, NOW);
    expect(plan.toInsert).toHaveLength(1);
    expect(plan.toInsert[0]).toMatchObject({ labelCode: 'MIGRATION', origin: 'rule', validationStatus: 'suggested', ruleIds: ['CLS-1'] });
    expect(plan.toUpdate).toEqual([]);
  });

  it('never overwrites a validated label with a conflicting suggestion', () => {
    const rows = [label({ labelCode: 'MIGRATION', origin: 'manual', validationStatus: 'validated' })];
    const plan = planEntityLabelWrites('DOC-000001', rows, { suggested: [{ labelCode: 'MIGRATION' }] }, NOW);
    expect(plan).toEqual({ toInsert: [], toUpdate: [] });
  });

  it('inserts a new validated (manual) label and reconciles away a stale one of the same origin', () => {
    const rows = [label({ labelCode: 'OLD', origin: 'manual', validationStatus: 'validated' })];
    const plan = planEntityLabelWrites(
      'DOC-000001',
      rows,
      { validated: [{ labelCode: 'NEW', origin: 'manual' }], reconcileOrigins: ['manual'] },
      NOW
    );
    expect(plan.toInsert).toHaveLength(1);
    expect(plan.toInsert[0]).toMatchObject({ labelCode: 'NEW', origin: 'manual', validationStatus: 'validated' });
    expect(plan.toUpdate).toEqual([{ id: rows[0].id, status: 'deleted' }]);
  });

  it('reconciling one origin never retires a label of a different origin', () => {
    const rows = [
      label({ entityId: 'THR-000001', labelCode: 'FROM_GMAIL', origin: 'gmail', validationStatus: 'validated' }),
      label({ entityId: 'THR-000001', labelCode: 'FROM_APP', origin: 'manual', validationStatus: 'validated' })
    ];
    const plan = planEntityLabelWrites('THR-000001', rows, { validated: [], reconcileOrigins: ['gmail'] }, NOW);
    expect(plan.toUpdate).toEqual([{ id: rows[0].id, status: 'deleted' }]);
  });

  it('reactivates a previously retired label instead of duplicating it', () => {
    const rows = [label({ entityId: 'THR-000001', labelCode: 'MIGRATION', origin: 'gmail', validationStatus: 'validated', status: 'deleted' })];
    const plan = planEntityLabelWrites('THR-000001', rows, { validated: [{ labelCode: 'MIGRATION', origin: 'gmail' }] }, NOW);
    expect(plan.toInsert).toEqual([]);
    expect(plan.toUpdate).toHaveLength(1);
    expect(plan.toUpdate[0]).toMatchObject({ id: rows[0].id, status: 'active', validationStatus: 'validated' });
  });

  it('stores a project authorization beside a homonymous content label', () => {
    const content = label({ entityId: 'THR-000001', labelCode: 'A', origin: 'gmail', validationStatus: 'validated' });
    const plan = planEntityLabelWrites(
      'THR-000001',
      [content],
      { validated: [{ labelCode: 'A', origin: 'source_authorization' }] },
      NOW
    );

    expect(plan.toInsert).toHaveLength(1);
    expect(plan.toInsert[0]).toMatchObject({
      id: Ids.labelId('THR-000001', 'A', 'project'),
      labelCode: 'A',
      origin: 'source_authorization',
      validationStatus: 'validated'
    });
    expect(plan.toInsert[0].id).not.toBe(content.id);
  });
});

describe('partitioning (D-015)', () => {
  it('gives each Apps Script project its own physical sheet', () => {
    expect(entityLabelsSheetName('rag')).toBe('ENTITY_LABELS_RAG');
    expect(entityLabelsSheetName('backlog')).toBe('ENTITY_LABELS_BACKLOG');
    expect(entityLabelsSheetName('planner')).toBe('ENTITY_LABELS_PLANNER');
  });

  it('keeps ENTITY_LABELS_RAG on its historical name, so existing rows stay put', () => {
    // Cette partition existait avant les deux autres : la renommer aurait
    // rendu invisibles les labels déjà posés par tous les scans passés.
    expect(ENTITY_LABELS_RAG_SHEET_NAME).toBe('ENTITY_LABELS_RAG');
  });

  it('lays out the three partitions for the installer, all on the same schema', () => {
    const sheets = entityLabelsPartitionSheets();
    expect(sheets.map(([name]) => name)).toEqual(['ENTITY_LABELS_RAG', 'ENTITY_LABELS_BACKLOG', 'ENTITY_LABELS_PLANNER']);
    sheets.forEach(([, schema]) => expect(schema).toBe(ENTITY_LABELS_SCHEMA));
  });
});

describe('matchesEntityLabelFilter', () => {
  const row = (entityId: string, labelCode: string): EntityLabel => label({ entityId, labelCode });

  it('matches everything without a filter', () => {
    expect(matchesEntityLabelFilter(row('DEC-000001', 'MIGRATION'))).toBe(true);
    expect(matchesEntityLabelFilter(row('DEC-000001', 'MIGRATION'), {})).toBe(true);
  });

  it('finds every entity carrying a code — the "by subject" axis of the search', () => {
    expect(matchesEntityLabelFilter(row('DEC-000001', 'MIGRATION'), { labelCode: 'MIGRATION' })).toBe(true);
    expect(matchesEntityLabelFilter(row('DEC-000001', 'INTEROP'), { labelCode: 'MIGRATION' })).toBe(false);
  });

  it('narrows to one entity type by id prefix', () => {
    // Sans le préfixe, chercher les décisions d'un label ramènerait aussi
    // les documents et les fils qui le portent : un entityId ne dit pas sa
    // table.
    expect(matchesEntityLabelFilter(row('DEC-000001', 'MIGRATION'), { entityIdPrefix: 'DEC-' })).toBe(true);
    expect(matchesEntityLabelFilter(row('THR-000073', 'MIGRATION'), { entityIdPrefix: 'DEC-' })).toBe(false);
    expect(matchesEntityLabelFilter(row('DOC-000412', 'MIGRATION'), { entityIdPrefix: 'DEC-' })).toBe(false);
  });

  it('anchors the prefix at the start, never mid-id', () => {
    expect(matchesEntityLabelFilter(row('CRV-00DEC-99', 'MIGRATION'), { entityIdPrefix: 'DEC-' })).toBe(false);
  });

  it('combines criteria as a conjunction', () => {
    const target = row('DEC-000001', 'MIGRATION');
    expect(matchesEntityLabelFilter(target, { entityIdPrefix: 'DEC-', labelCode: 'MIGRATION' })).toBe(true);
    expect(matchesEntityLabelFilter(target, { entityIdPrefix: 'DEC-', labelCode: 'AUTRE' })).toBe(false);
    expect(matchesEntityLabelFilter(target, { entityId: 'DEC-000002', labelCode: 'MIGRATION' })).toBe(false);
  });

  it('filters project authorizations by origin', () => {
    const project = label({ entityId: 'THR-000001', labelCode: 'A', origin: 'source_authorization', validationStatus: 'validated' });
    const content = label({ entityId: 'THR-000001', labelCode: 'A', origin: 'gmail', validationStatus: 'validated' });
    expect(matchesEntityLabelFilter(project, { origin: 'source_authorization' })).toBe(true);
    expect(matchesEntityLabelFilter(content, { origin: 'source_authorization' })).toBe(false);
  });
});
