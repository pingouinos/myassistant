import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  threads: [] as Array<Record<string, unknown>>,
  authorizationRows: [] as Array<Record<string, unknown>>
}));

vi.mock('@myassistant/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@myassistant/core')>();
  return {
    ...actual,
    getConfig: () => ({ indexSpreadsheetId: 'index-sheet' }),
    EntityLabels: { list: () => mocks.authorizationRows },
    Referentiel: {
      labels: () => [{ code: 'MIGRATION', label: 'Migration' }],
      projects: () => [
        { code: 'ALPHA', label: 'Projet Alpha' },
        { code: 'BETA', label: 'Projet Beta' }
      ],
      threads: () => mocks.threads
    }
  };
});

import { buildThreadSummaries } from '.';

function threadEntry(overrides: Partial<Record<string, unknown>> = {}): Record<string, unknown> {
  return {
    id: 'THR-000001',
    gmailThreadId: 'gmail-1',
    subject: 'Point migration',
    summary: '',
    projectCode: 'ALPHA',
    labels: [],
    participants: [],
    startDate: '2026-08-10T09:00:00.000Z',
    lastMessageDate: '2026-08-12T09:00:00.000Z',
    messageCount: 3,
    regime: 'window',
    confidentiality: 'restricted',
    ...overrides
  };
}

describe('buildThreadSummaries', () => {
  beforeEach(() => {
    mocks.threads = [];
    mocks.authorizationRows = [];
  });

  it('resolves project and label codes to display names', () => {
    mocks.threads = [threadEntry({ labels: ['MIGRATION'] })];
    mocks.authorizationRows = [
      authorization('THR-000001', 'BETA'),
      authorization('THR-000001', 'ALPHA')
    ];

    const summaries = buildThreadSummaries();

    expect(summaries).toHaveLength(1);
    expect(summaries[0]).toMatchObject({
      projectCode: 'ALPHA',
      projectLabel: 'Projet Alpha',
      projectCodes: ['ALPHA', 'BETA'],
      projectLabels: ['Projet Alpha', 'Projet Beta'],
      labels: ['MIGRATION'],
      labelLabels: ['Migration']
    });
  });

  it('falls back to the raw code when a label has no known display name', () => {
    mocks.threads = [threadEntry({ labels: ['UNKNOWN'] })];
    expect(buildThreadSummaries()[0].labelLabels).toEqual(['UNKNOWN']);
  });

  it('sorts by most recent last message first', () => {
    mocks.threads = [
      threadEntry({ id: 'THR-000001', lastMessageDate: '2026-08-10T09:00:00.000Z' }),
      threadEntry({ id: 'THR-000002', lastMessageDate: '2026-08-15T09:00:00.000Z' })
    ];
    expect(buildThreadSummaries().map(s => s.id)).toEqual(['THR-000002', 'THR-000001']);
  });
});

function authorization(entityId: string, labelCode: string): Record<string, unknown> {
  return {
    id: `LBL-${entityId}-${labelCode}`,
    entityId,
    labelCode,
    origin: 'source_authorization',
    disposition: 'include',
    propagation: 'to_chunks',
    ruleIds: [],
    confidence: null,
    validationStatus: 'validated',
    evidenceRevisionIds: [],
    validatedBy: '',
    validatedAt: '',
    createdAt: '',
    updatedAt: '',
    status: 'active'
  };
}
