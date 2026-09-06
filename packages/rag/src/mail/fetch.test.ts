import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Project } from '@myassistant/core';

const mocks = vi.hoisted(() => ({
  projects: [] as Project[],
  existingThreads: [] as Array<Record<string, unknown>>,
  authorizationRows: [] as Array<Record<string, unknown>>,
  threadList: vi.fn(),
  threadGet: vi.fn(),
  resolvePermanentLabelId: vi.fn(() => 'permanent'),
  listUserGmailLabels: vi.fn(() => [
    { id: 'project-a', name: 'Projects/A' },
    { id: 'project-b', name: 'Projects/B' },
    { id: 'content', name: 'Architecture' }
  ]),
  reconcile: vi.fn((_spreadsheetId: string, _writer: string, _threadId: string, plan: {
    validated?: Array<{ labelCode: string; origin: string }>;
    reconcileOrigins?: string[];
  }) => (plan.validated || []).filter(label => label.origin === 'gmail').map(label => label.labelCode).sort()),
  threadInsert: vi.fn((entry: Record<string, unknown>) => ({
    ...entry,
    createdAt: '2026-09-06T00:00:00.000Z',
    updatedAt: '2026-09-06T00:00:00.000Z',
    status: 'active'
  })),
  threadUpdate: vi.fn(),
  mailInsertMany: vi.fn(),
  writeContent: vi.fn(() => 'content-file-1'),
  nextId: vi.fn(() => 'THR-000001')
}));

vi.mock('./labels', async importOriginal => {
  const actual = await importOriginal<typeof import('./labels')>();
  return {
    ...actual,
    resolvePermanentLabelId: mocks.resolvePermanentLabelId,
    listUserGmailLabels: mocks.listUserGmailLabels
  };
});

vi.mock('@myassistant/core', async importOriginal => {
  const actual = await importOriginal<typeof import('@myassistant/core')>();
  return {
    ...actual,
    getConfig: () => ({
      mailPermanentLabel: 'PLM/Permanent',
      mailWindowDays: 30,
      mailMessagesPerThread: 3,
      contentFolderId: 'content-folder',
      indexSpreadsheetId: 'index-sheet'
    }),
    Referentiel: {
      projects: () => mocks.projects,
      cleaningRules: () => [],
      personByEmail: () => null
    },
    threadsRepo: () => ({
      findAll: () => mocks.existingThreads,
      insertWithId: mocks.threadInsert,
      update: mocks.threadUpdate
    }),
    emailsRepo: () => ({
      findAll: () => [],
      insertMany: mocks.mailInsertMany
    }),
    DriveIndex: { writeContent: mocks.writeContent },
    EntityLabels: {
      list: () => mocks.authorizationRows,
      reconcile: mocks.reconcile
    },
    Ids: { ...actual.Ids, next: mocks.nextId }
  };
});

import { fetchAndIngestMailThreads } from './fetch';

function project(code: string, status: Project['projectStatus'], gmailLabelId: string): Project {
  return {
    code,
    projectStatus: status,
    gmailLabelIds: [gmailLabelId],
    gmailLabelNames: [],
    label: code,
    scope: '',
    startDate: '',
    endDate: '',
    spreadsheetId: '',
    parentCode: '',
    milestonesSpreadsheetId: ''
  };
}

function gmailThread(labelIds: string[] = ['project-a', 'project-b', 'content']) {
  const internalDate = String(Date.now());
  return {
    id: 'gmail-thread-1',
    historyId: 'history-1',
    messages: [{
      id: 'gmail-message-1',
      internalDate,
      labelIds,
      payload: {
        mimeType: 'text/plain',
        body: { data: Buffer.from('Compte rendu utile', 'utf8').toString('base64url') },
        headers: [
          { name: 'Subject', value: 'Point partagé' },
          { name: 'From', value: 'Alice <alice@example.com>' },
          { name: 'To', value: 'Bob <bob@example.com>' }
        ]
      }
    }]
  };
}

describe('fetchAndIngestMailThreads multi-project routing', () => {
  beforeEach(() => {
    mocks.projects = [];
    mocks.existingThreads = [];
    mocks.authorizationRows = [];
    vi.clearAllMocks();
    mocks.threadGet.mockReturnValue(gmailThread());
    (globalThis as unknown as { Gmail: unknown }).Gmail = {
      Users: { Threads: { list: mocks.threadList, get: mocks.threadGet } }
    };
  });

  it('returns before every Gmail call when no project is in progress', () => {
    mocks.projects = [project('A', 'paused', 'project-a')];

    expect(fetchAndIngestMailThreads()).toEqual({
      threadsUpdated: 0,
      messagesIngested: 0,
      promoted: 0,
      windowExits: []
    });
    expect(mocks.resolvePermanentLabelId).not.toHaveBeenCalled();
    expect(mocks.listUserGmailLabels).not.toHaveBeenCalled();
    expect(mocks.threadList).not.toHaveBeenCalled();
    expect(mocks.threadGet).not.toHaveBeenCalled();
  });

  it('deduplicates duplicate query results before downloading and stores every recognized project', () => {
    // Ordre inverse volontaire : la projection principale doit rester A.
    mocks.projects = [
      project('B', 'in_progress', 'project-b'),
      project('A', 'in_progress', 'project-a')
    ];
    mocks.threadList.mockReturnValue({ threads: [{ id: 'gmail-thread-1' }, { id: 'gmail-thread-1' }] });

    const result = fetchAndIngestMailThreads();

    expect(mocks.threadList).toHaveBeenCalledTimes(2);
    expect(mocks.threadGet).toHaveBeenCalledTimes(1);
    expect(mocks.writeContent).toHaveBeenCalledTimes(1);
    expect(mocks.threadInsert).toHaveBeenCalledTimes(1);
    expect(mocks.threadInsert.mock.calls[0][0]).toMatchObject({
      gmailThreadId: 'gmail-thread-1',
      projectCode: 'A',
      labels: ['ARCHITECTURE'],
      confidentiality: 'normal'
    });
    const plan = mocks.reconcile.mock.calls[0][3];
    expect(plan.validated).toEqual(expect.arrayContaining([
      { labelCode: 'A', origin: 'source_authorization' },
      { labelCode: 'B', origin: 'source_authorization' },
      { labelCode: 'ARCHITECTURE', origin: 'gmail' }
    ]));
    expect(plan.reconcileOrigins).toEqual(['gmail', 'source_authorization']);
    expect(result).toMatchObject({ threadsUpdated: 1, messagesIngested: 1 });
  });

  it('queries only the active project while retaining a paused project carried by the same thread', () => {
    mocks.projects = [
      project('A', 'in_progress', 'project-a'),
      project('B', 'paused', 'project-b')
    ];
    mocks.threadList.mockReturnValue({ threads: [{ id: 'gmail-thread-1' }] });

    fetchAndIngestMailThreads();

    expect(mocks.threadList).toHaveBeenCalledTimes(1);
    expect(mocks.threadList).toHaveBeenCalledWith('me', expect.objectContaining({ labelIds: ['project-a'] }));
    expect(mocks.threadGet).toHaveBeenCalledTimes(1);
    expect(mocks.reconcile.mock.calls[0][3].validated).toEqual(expect.arrayContaining([
      { labelCode: 'A', origin: 'source_authorization' },
      { labelCode: 'B', origin: 'source_authorization' }
    ]));
  });

  it('reconciles project labels on an unchanged thread without rewriting its cache or messages', () => {
    mocks.projects = [
      project('A', 'in_progress', 'project-a'),
      project('B', 'paused', 'project-b')
    ];
    mocks.existingThreads = [{
      id: 'THR-000001',
      gmailThreadId: 'gmail-thread-1',
      projectCode: 'A',
      labels: ['ARCHITECTURE'],
      regime: 'window',
      messageCount: 1,
      lastHistoryId: 'history-1',
      lastMessageDate: new Date().toISOString()
    }];
    mocks.threadList.mockReturnValue({ threads: [{ id: 'gmail-thread-1' }] });

    const result = fetchAndIngestMailThreads();

    expect(mocks.reconcile).toHaveBeenCalledTimes(1);
    expect(mocks.reconcile.mock.calls[0][3].validated).toEqual(expect.arrayContaining([
      { labelCode: 'A', origin: 'source_authorization' },
      { labelCode: 'B', origin: 'source_authorization' }
    ]));
    expect(mocks.writeContent).not.toHaveBeenCalled();
    expect(mocks.mailInsertMany).not.toHaveBeenCalled();
    expect(result.messagesIngested).toBe(0);
  });
});
